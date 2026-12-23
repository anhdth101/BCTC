// Điền nhận xét vào form Word/Excel ngay trên trình duyệt: chỉ thay nội dung ô nhận xét, mọi phần khác của file giữ nguyên từng byte.
// File không rời khỏi máy; chỉ mã chứng khoán được gửi lên máy chủ.
(function (root, tao) { if (typeof module === 'object' && module.exports) module.exports = tao(); else root.DienForm = tao(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const td = new TextDecoder('utf-8'), te = new TextEncoder();
  class LoiForm extends Error {}

  // ===== ZIP =====
  let bangCrc = null;
  function crc32(u8) {
    if (!bangCrc) { bangCrc = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; bangCrc[n] = c >>> 0; } }
    let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = bangCrc[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const chay = async (u8, s) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(s)).arrayBuffer());
  const giaiNen = u8 => chay(u8, new DecompressionStream('deflate-raw')), nen = u8 => chay(u8, new CompressionStream('deflate-raw'));
  function moZip(buf) {
    const u = new Uint8Array(buf), v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new LoiForm('File không đọc được. Hãy lưu lại dưới dạng .docx hoặc .xlsx.');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const ds = [];
    for (let i = 0; i < n; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new LoiForm('File bị hỏng cấu trúc.');
      const ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), cs = v.getUint32(p + 20, true);
      const d = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true);
      ds.push({ ten: td.decode(u.subarray(p + 46, p + 46 + ln)), dau: u.slice(p, p + 46), tenB: u.slice(p + 46, p + 46 + ln), them: u.slice(p + 46 + ln, p + 46 + ln + lx + lc), cach: v.getUint16(p + 10, true), nen: u.subarray(d, d + cs) });
      p += 46 + ln + lx + lc;
    }
    return ds;
  }
  const docMuc = async m => (m.cach === 0 ? m.nen.slice() : giaiNen(m.nen));
  async function thayMuc(m, u8) { const c = await nen(u8); m.moi = { crc: crc32(u8), nen: c, goc: u8.length }; m.nen = c; m.cach = 8; }
  function dongZip(ds) {
    const ph = []; let vt = 0; const tt = [];
    ds.forEach(m => {
      const h = new Uint8Array(30 + m.tenB.length), v = new DataView(h.buffer), g = new DataView(m.dau.buffer, m.dau.byteOffset);
      if (m.moi) { g.setUint32(16, m.moi.crc, true); g.setUint32(20, m.moi.nen.length, true); g.setUint32(24, m.moi.goc, true); g.setUint16(10, 8, true); }
      g.setUint16(8, g.getUint16(8, true) & ~8, true); g.setUint32(42, vt, true);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, g.getUint16(6, true), true); v.setUint16(6, g.getUint16(8, true), true); v.setUint16(8, m.cach, true); v.setUint32(10, g.getUint32(12, true), true);
      v.setUint32(14, g.getUint32(16, true), true); v.setUint32(18, m.nen.length, true); v.setUint32(22, g.getUint32(24, true), true); v.setUint16(26, m.tenB.length, true); v.setUint16(28, 0, true); h.set(m.tenB, 30);
      ph.push(h, m.nen); vt += h.length + m.nen.length; tt.push(m.dau, m.tenB, m.them);
    });
    const dt = tt.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, ds.length, true); v.setUint16(10, ds.length, true); v.setUint32(12, dt, true); v.setUint32(16, vt, true);
    const all = [...ph, ...tt, e], out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let o = 0; all.forEach(x => { out.set(x, o); o += x.length; });
    return out;
  }

  // ===== Nhận dạng cột =====
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const boEsc = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const gon = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  const RE_MA = /^[A-Z][A-Z0-9]{2}$/;
  const laMa = s => { const t = gon(s).replace(/\s*\(.*\)$/, ''); return RE_MA.test(t) ? t : ''; };
  // Đọc tỷ lệ %: "9,66%", "9.66", 0,0966 → 9.66
  function docPt(s) {
    const m = /(\d+(?:[.,]\d+)?)\s*(%?)/.exec(gon(s)); if (!m) return null;
    const v = parseFloat(m[1].replace(',', '.')); return Number.isFinite(v) ? (m[2] || v > 0.5 ? v : v * 100) : null;
  }
  // bang: mảng dòng, mỗi dòng là mảng [{ cot, text, ... }]
  function timCot(bang) {
    for (let i = 0; i < Math.min(bang.length, 12); i++) {
      const tim = re => { const c = bang[i].find(o => re.test(gon(o.text))); return c ? c.cot : -1; };
      const ma = tim(/^(?:mã|mã (?:ck|cp|chứng khoán|cổ phiếu)|chứng khoán|cổ phiếu|ticker)(?:\s|$|\()/i);
      if (ma < 0) continue;
      const gop = c => gon([i, i + 1].map(k => (bang[k] || []).filter(o => o.cot === c).map(o => o.text).join(' ')).join(' '));
      let nx = tim(/nhận xét/i); if (nx < 0) nx = tim(/đánh giá|phân tích|tình hình/i); if (nx < 0) nx = tim(/ghi chú/i);
      let pt = -1; bang[i].forEach(o => { if (pt < 0 && /(?:%|tỷ lệ|tỉ lệ|tỷ trọng).*(?:vcsh|vốn chủ|vốn csh)|(?:vcsh|vốn chủ).*%/i.test(gop(o.cot))) pt = o.cot; });
      const dong = [];
      for (let k = i + 1; k < bang.length; k++) { const c = bang[k].find(o => o.cot === ma), t = c && laMa(c.text); if (t) { const p = pt >= 0 && bang[k].find(o => o.cot === pt); dong.push({ k, ma: t, pt: p ? docPt(p.text) : null }); } }
      if (dong.length) return { hang: i, ma, nx, pt, dong };
    }
    return null;
  }

  // ===== Word =====
  function docBangWord(x) {
    const re = /<(\/?)w:(tbl|tr|tc)(?=[\s>\/])[^>]*?(\/?)>/g, ng = [], ra = []; let m;
    while ((m = re.exec(x))) {
      if (m[3]) continue;
      if (!m[1]) { const o = { loai: m[2], a: m.index, trong: re.lastIndex, con: [] }; const cha = ng[ng.length - 1]; if (cha) cha.con.push(o); else if (o.loai === 'tbl') ra.push(o); if (o.loai === 'tbl' && cha) ra.push(o); ng.push(o); }
      else { const o = ng.pop(); if (!o || o.loai !== m[2]) throw new LoiForm('File Word có cấu trúc bảng lạ, không điền được.'); o.trongB = m.index; o.b = re.lastIndex; }
    }
    return ra.map(t => t.con.filter(r => r.loai === 'tr').map(r => {
      const dau = x.slice(r.trong, r.con.length ? r.con[0].a : r.trongB); let cot = +((/<w:gridBefore w:val="(\d+)"/.exec(dau) || [])[1] || 0);
      return r.con.filter(c => c.loai === 'tc').map(c => {
        const nd = x.slice(c.trong, c.trongB), span = +((/<w:gridSpan w:val="(\d+)"/.exec(nd) || [])[1] || 1), o = { cot, a: c.trong, b: c.trongB, text: chuWord(nd) }; cot += span; return o;
      });
    }));
  }
  const chuWord = s => boEsc(s.replace(/<\/w:p>|<w:br[^>]*>|<w:tab\/>/g, ' ').replace(/<w:(?:instrText|delText)[^>]*>[^<]*<\/w:(?:instrText|delText)>/g, '').replace(/<[^>]+>/g, ''));
  const the = (s, t) => { const m = new RegExp(`<w:${t}(?:\\s[^>]*)?>[\\s\\S]*?</w:${t}>`).exec(s); return m ? m[0] : ''; };
  function oWordMoi(nd, van, muon) {
    const tcPr = the(nd, 'tcPr') || (/<w:tcPr\/>/.exec(nd) || [''])[0], than = nd.slice(tcPr ? nd.indexOf(tcPr) + tcPr.length : 0);
    const pPr = the(than, 'pPr'), sauP = pPr ? than.slice(than.indexOf(pPr) + pPr.length) : than;
    let rPr = the(sauP, 'rPr') || the(pPr, 'rPr') || muon;
    rPr = rPr.replace(/<w:(?:ins|del|rPrChange)\b[\s\S]*?(?:\/>|<\/w:(?:ins|del|rPrChange)>)/g, '');
    return `${tcPr}<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${esc(van)}</w:t></w:r></w:p>`;
  }

  // ===== Excel =====
  const cotSo = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0), soCot = n => { let s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  function docBangExcel(x, chuoi) {
    const dong = [], re = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g; let m;
    while ((m = re.exec(x))) {
      const r = +((/\br="(\d+)"/.exec(m[1]) || [])[1] || 0), nd = m[2] || '', goc = m.index + m[0].indexOf('>') + 1, o = [], rc = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g; let c;
      while ((c = rc.exec(nd))) {
        const ref = (/\br="([A-Z]+)\d+"/.exec(c[1]) || [])[1]; if (!ref) continue;
        const t = (/\bt="(\w+)"/.exec(c[1]) || [])[1], v = (/<v>([\s\S]*?)<\/v>/.exec(c[2] || '') || [])[1];
        const text = t === 's' ? chuoi[+v] || '' : t === 'inlineStr' ? boEsc((c[2] || '').replace(/<[^>]+>/g, '')) : v === undefined ? '' : boEsc(v);
        o.push({ cot: cotSo(ref), text, a: goc + c.index, b: goc + c.index + c[0].length, s: (/\bs="(\d+)"/.exec(c[1]) || [])[1], ct: /<f\b/.test(c[2] || '') });
      }
      o.r = r; o.cuoi = goc + nd.length; o.rong = !m[2] && /\/>$/.test(m[0]); dong.push(o);
    }
    return dong;
  }

  // Tìm các chỗ trong form còn ghi kỳ cũ hơn kỳ của số liệu (chỉ báo, không sửa).
  function kyCu(chu, nam, quy) {
    const ra = [], re = /(?:quý|q)\s?(IV|I{1,3}|[1-4])\s?[\/\-.]?\s?(?:năm )?(20\d\d)?|(3[01]\/0?(?:3|6|9)|3[01]\/12)\/(20\d\d)/gi; let m;
    const LM = { I: 1, II: 2, III: 3, IV: 4 }, NQ = { 3: 1, 6: 2, 9: 3, 12: 4 };
    while ((m = re.exec(chu))) { const q = m[1] ? LM[m[1].toUpperCase()] || +m[1] : NQ[+m[3].split('/')[1]], y = +(m[2] || m[4] || nam); if (y * 4 + q < nam * 4 + quy) { const s = gon(m[0]); if (!ra.includes(s)) ra.push(s); } }
    return ra;
  }

  // Mở file: trả { loai, bang: [{ dong: [{ma, pt}], co_cot }], chu, dien(vanTheoMa) }
  async function moForm(buf, ten) {
    if (/\.(doc|xls)$/i.test(ten)) throw new LoiForm('File đời cũ (.doc/.xls). Hãy mở bằng Word/Excel, chọn Lưu thành .docx/.xlsx rồi tải lại.');
    const zip = moZip(buf), lay = t => zip.find(m => m.ten === t), chuMuc = async m => td.decode(await docMuc(m));
    const wd = lay('word/document.xml');
    if (wd) {
      const x = await chuMuc(wd), ds = docBangWord(x).map(b => ({ b, k: timCot(b) })).filter(o => o.k);
      return {
        loai: 'docx', chu: gon(chuWord(x)), ma: ds.flatMap(o => o.k.dong.map(d => ({ ma: d.ma, pt: d.pt }))), co_cot: ds.length > 0 && ds.every(o => o.k.nx >= 0),
        async dien(van) {
          const sua = [];
          ds.forEach(({ b, k }) => { if (k.nx < 0) return; k.dong.forEach(d => {
            const o = b[d.k].find(c => c.cot === k.nx); if (!o || !van[d.ma]) return;
            const oMa = b[d.k].find(c => c.cot === k.ma), muon = the(x.slice(oMa.a, oMa.b).replace(the(x.slice(oMa.a, oMa.b), 'pPr') || '\u0000', ''), 'rPr').replace(/<w:b(?:Cs)?(?:\s[^>]*)?\/>/g, '');
            sua.push([o.a, o.b, oWordMoi(x.slice(o.a, o.b), van[d.ma], muon)]);
          }); });
          return ghi(zip, wd, x, sua);
        }
      };
    }
    if (lay('xl/workbook.xml')) {
      const ss = lay('xl/sharedStrings.xml'), chuoi = ss ? [...(await chuMuc(ss)).matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map(m => boEsc((m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').replace(/<[^>]+>/g, ''))) : [];
      const ds = []; let chu = '';
      for (const m of zip.filter(z => /^xl\/worksheets\/sheet\d+\.xml$/.test(z.ten))) { const x = await chuMuc(m), b = docBangExcel(x, chuoi), k = timCot(b); if (k) { ds.push({ m, x, b, k }); chu += ' ' + b.map(r => r.map(c => c.text).join(' ')).join(' '); } }
      return {
        loai: 'xlsx', chu: gon(chu), ma: ds.flatMap(o => o.k.dong.map(d => ({ ma: d.ma, pt: d.pt }))), co_cot: ds.length > 0 && ds.every(o => o.k.nx >= 0),
        async dien(van) {
          const z2 = zip.map(m => Object.assign({}, m, { dau: m.dau.slice() }));
          for (const { m, x, b, k } of ds) {
            if (k.nx < 0) continue;
            const sua = [];
            k.dong.forEach(d => {
              if (!van[d.ma]) return;
              const r = b[d.k], o = r.find(c => c.cot === k.nx); if (o && o.ct) return;
              const s = o ? o.s : "", c = `<c r="${soCot(k.nx)}${r.r}"${s ? ` s="${s}"` : ''} t="inlineStr"><is><t xml:space="preserve">${esc(van[d.ma])}</t></is></c>`;
              if (o) sua.push([o.a, o.b, c]); else { const sau = r.find(q => q.cot > k.nx), p = sau ? sau.a : r.cuoi; sua.push([p, p, c]); }
            });
            await thayMuc(z2.find(q => q.ten === m.ten), te.encode(thay(x, sua)));
          }
          return dongZip(z2);
        }
      };
    }
    throw new LoiForm('Chỉ nhận file .docx hoặc .xlsx.');
  }
  const thay = (x, sua) => { sua.sort((a, b) => b[0] - a[0]).forEach(([a, b, s]) => { x = x.slice(0, a) + s + x.slice(b); }); return x; };
  async function ghi(zip, muc, x, sua) { const z2 = zip.map(m => Object.assign({}, m, { dau: m.dau.slice() })); await thayMuc(z2.find(m => m.ten === muc.ten), te.encode(thay(x, sua))); return dongZip(z2); }

  // Danh sách mã dán bằng chữ: "VHM 9,66%" mỗi dòng, hoặc cách nhau bởi dấu phẩy/khoảng trắng.
  function docChu(s) {
    const ra = [], co = new Set();
    String(s).toUpperCase().split(/\n/).forEach(l => { const ds = l.match(/(?<![\p{L}\d])[A-Z][A-Z0-9]{2}(?![\p{L}\d])/gu) || [], pt = ds.length === 1 ? /(\d+(?:[.,]\d+)?)\s*%/.exec(l) : null; ds.forEach(m => { if (!co.has(m) && !['STT', 'TKB', 'VND', 'CTY'].includes(m) || (m === 'VND' && ds.length === 1 && !co.has(m))) { co.add(m); ra.push({ ma: m, pt: pt ? docPt(pt[0]) : null }); } }); });
    return ra;
  }

  // Câu về tỷ lệ dư nợ: chỉ thêm khi gần hoặc vượt giới hạn 10% vốn chủ sở hữu cho một mã.
  function cauHanMuc(pt) {
    if (!(pt >= 9)) return '';
    const s = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(pt);
    return pt > 10 ? `Dư nợ hiện chiếm ${s}% vốn chủ sở hữu Công ty, cần đưa về trong giới hạn 10% theo quy định.` : `Dư nợ hiện chiếm ${s}% vốn chủ sở hữu Công ty, trong giới hạn 10% theo quy định nhưng dư địa tăng thêm không còn nhiều.`;
  }

  // Bảng nhận xét riêng khi file tải lên không có cột nhận xét. cot: [{ ten, rong (twips), giua }], dong: mảng mảng chữ.
  async function taoWord(tieuDe, ghiChu, cot, dong) {
    const F = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>';
    const p = (t, o) => `<w:p><w:pPr>${o.lap ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.tr || 40}" w:after="${o.sa || 40}"/><w:jc w:val="${o.jc || 'left'}"/></w:pPr><w:r><w:rPr>${F}${o.dam ? '<w:b/>' : ''}${o.ng ? '<w:i/>' : ''}<w:sz w:val="${o.co || 24}"/><w:szCs w:val="${o.co || 24}"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p>`;
    const o = (c, t, dau) => `<w:tc><w:tcPr><w:tcW w:w="${c.rong}" w:type="dxa"/>${dau ? '<w:shd w:val="clear" w:color="auto" w:fill="D9E2F3"/>' : ''}<w:vAlign w:val="center"/></w:tcPr>${p(t, { jc: dau || c.giua ? 'center' : 'both', dam: dau || c.dam, co: 24 })}</w:tc>`;
    const vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(v => `<w:${v} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('');
    const x = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${p(tieuDe, { jc: 'center', dam: 1, co: 26, sa: 120 })}<w:tbl><w:tblPr><w:tblW w:w="${cot.reduce((s, c) => s + c.rong, 0)}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${vien}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="85" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cot.map(c => `<w:gridCol w:w="${c.rong}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${cot.map(c => o(c, c.ten, true)).join('')}</w:tr>${dong.map(d => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cot.map((c, i) => o(c, d[i] === undefined || d[i] === null ? '' : d[i])).join('')}</w:tr>`).join('')}</w:tbl>${ghiChu ? p(ghiChu, { ng: 1, co: 22, tr: 120, jc: 'both' }) : ''}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="851" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const muc = [['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'], ['word/document.xml', x]];
    const ds = [];
    for (const [t, s] of muc) { const m = { ten: t, tenB: te.encode(t), dau: new Uint8Array(46), them: new Uint8Array(0) }, v = new DataView(m.dau.buffer); v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint32(12, 0x5c210000, true); v.setUint16(28, m.tenB.length, true); await thayMuc(m, te.encode(s)); ds.push(m); }
    return dongZip(ds);
  }
  return { moForm, docChu, cauHanMuc, kyCu, taoWord, LoiForm };
});
