'use strict';
// Nhận xét ngắn cho bảng các mã có dư nợ cho vay ký quỹ trên 5% vốn chủ sở hữu.
// Code lập PHIẾU SỐ LIỆU (mọi con số, mọi tỷ lệ tính sẵn) → AI viết văn theo văn mẫu của Claude → code soát lại từng con số.
// Bài không qua được bước soát thì thay bằng câu dựng sẵn từ chính phiếu, không bao giờ trả văn có số sai.

const so = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmtSo = (v, d) => new Intl.NumberFormat('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v).replace(/^-(?=[0.,]+$)/, '');
const tienTach = v => { const a = Math.abs(v); return a >= 999.95e6 ? [fmtSo(a / 1e9, 1), 'tỷ'] : [fmtSo(a / 1e6, 1), 'triệu']; };
const tien = v => { const [s, d] = tienTach(v); return `${v < 0 ? 'âm ' : ''}${s} ${d} đồng`; };
const CUOI_QUY = { 1: '31/03', 2: '30/06', 3: '30/09', 4: '31/12' };
const hoaDau = s => s.charAt(0).toUpperCase() + s.slice(1);
// Tháng bắt đầu niên độ của các doanh nghiệp không theo năm dương lịch.
const NIEN_DO = { SBT: 7, SLS: 7, KTS: 7, HSG: 10 };

// VNDirect ghi chi phí là số dương, Vietcap ghi âm: đưa về cùng dấu của Vietcap.
const CHI_PHI = ['isa2', 'isa4', 'isa7', 'isa8', 'isa9', 'isa10', 'isa13', 'isb39', 'isb41', 'isi65', 'isi77'];
function dauVndVeVci(d) {
  const f = r => { const o = Object.assign({}, r); CHI_PHI.forEach(k => { if (so(o[k]) !== null) o[k] = -o[k]; }); return o; };
  const is = d.INCOME_STATEMENT || {};
  return Object.assign({}, d, { INCOME_STATEMENT: { years: (is.years || []).map(f), quarters: (is.quarters || []).map(f) } });
}

function doc(d) {
  const sec = f => (/^bs/.test(f) ? 'BALANCE_SHEET' : /^is/.test(f) ? 'INCOME_STATEMENT' : /^cf/.test(f) ? 'CASH_FLOW' : 'NOTE');
  const nam = (s, y) => ((d[s] || {}).years || []).find(r => r.yearReport === y);
  const quy = (s, y, q) => ((d[s] || {}).quarters || []).find(r => r.yearReport === y && r.lengthReport === q);
  // Hàng tồn kho trên BCTC (mã số 140) là số sau dự phòng; nguồn nào chỉ có số trước dự phòng thì cộng dự phòng (số âm) vào.
  const bs = d.BALANCE_SHEET || {};
  [...(bs.years || []), ...(bs.quarters || [])].forEach(r => { if (so(r.bsa15) === null && so(r.bsa16) !== null) r.bsa15 = r.bsa16 + (so(r.bsa17) || 0); });
  const diem = (f, y, q) => {
    if (q === 4) { const n = nam(sec(f), y); if (n && so(n[f]) !== null) return n[f]; }
    return so((quy(sec(f), y, q) || {})[f]);
  };
  // Số riêng một quý. Quý 4 = cả năm − 3 quý đầu, vì bản ghi quý 4 của nguồn đôi khi lặp số cả năm.
  const rieng = (f, y, q) => {
    if (q === 4) {
      const n = so((nam(sec(f), y) || {})[f]), ba = [1, 2, 3].map(i => so((quy(sec(f), y, i) || {})[f]));
      if (n !== null && ba.every(v => v !== null)) return n - ba[0] - ba[1] - ba[2];
    }
    return so((quy(sec(f), y, q) || {})[f]);
  };
  const luyKe = (f, y, q) => {
    if (q === 4) { const n = so((nam(sec(f), y) || {})[f]); if (n !== null) return n; }
    let t = 0;
    for (let i = 1; i <= q; i++) { const v = so((quy(sec(f), y, i) || {})[f]); if (v === null) return null; t += v; }
    return t;
  };
  return { nam, quy, diem, rieng, luyKe };
}

function kyMoiNhat(d) {
  const q = ((d.INCOME_STATEMENT || {}).quarters || []).filter(r => r.lengthReport >= 1 && r.lengthReport <= 4
    && ((d.BALANCE_SHEET || {}).quarters || []).some(b => b.yearReport === r.yearReport && b.lengthReport === r.lengthReport))
    .sort((a, b) => b.yearReport - a.yearReport || b.lengthReport - a.lengthReport)[0];
  return q ? [q.yearReport, q.lengthReport] : null;
}
// Quý gần nhất đã hết hạn công bố (30 ngày sau ngày cuối quý).
function quyPhaiCo(homNay) {
  const t = new Date(homNay.getTime() - 30 * 86400000), q = Math.floor(t.getMonth() / 3);
  return q === 0 ? [t.getFullYear() - 1, 4] : [t.getFullYear(), q];
}

// Nhãn chỉ tiêu: tên trong phiếu và cách nhận ra trong lời văn.
const NHAN = {
  dt: ['Doanh thu thuần', /doanh thu(?! tài chính)/i], dthd: ['Doanh thu hoạt động', /doanh thu(?! tài chính)/i], phi: ['Doanh thu phí bảo hiểm gốc', /doanh thu(?! tài chính)/i],
  phit: ['Doanh thu phí bảo hiểm thuần', /doanh thu(?! tài chính)/i], lg: ['Lợi nhuận gộp', /lợi nhuận gộp/i], lntt: ['Lợi nhuận trước thuế', /(?:lợi nhuận|lãi|lỗ) trước thuế/i], lnst: ['Lợi nhuận sau thuế', /(?:lợi nhuận|lãi|lỗ) sau thuế/i],
  cptc: ['Chi phí tài chính', /chi phí tài chính/i], cfo: ['Dòng tiền từ hoạt động kinh doanh', /dòng tiền(?: thuần)? từ hoạt động kinh doanh/i],
  ts: ['Tổng tài sản', /(?:tổng|quy mô) tài sản/i], vc: ['Vốn chủ sở hữu', /vốn chủ sở hữu/i], vay: ['Nợ vay', /nợ vay/i], htk: ['Hàng tồn kho', /hàng tồn kho/i], pt: ['Các khoản phải thu', /phải thu/i],
  nmtt: ['Người mua trả tiền trước', /người mua trả tiền trước/i], tnlt: ['Thu nhập lãi thuần', /thu nhập lãi thuần/i], dv: ['Lãi thuần từ dịch vụ', /(?:lãi|thu nhập) thuần từ (?:hoạt động )?dịch vụ/i],
  toi: ['Tổng thu nhập hoạt động', /tổng thu nhập hoạt động/i], dp: ['Chi phí dự phòng', /chi phí dự phòng|trích lập dự phòng/i], cv: ['Cho vay khách hàng', /cho vay khách hàng/i], tg: ['Tiền gửi khách hàng', /tiền gửi(?: của)? khách hàng/i],
  npl: ['Tỷ lệ nợ nhóm 3–5', /nợ nhóm 3–5/i], bp: ['Số dư dự phòng', /số dư dự phòng/i], n2: ['Nợ nhóm 2', /nợ nhóm 2/i], mg: ['Dư nợ cho vay ký quỹ', /cho vay ký quỹ/i], fv: ['Tài sản tài chính FVTPL', /FVTPL/i],
  llk: ['Lỗ luỹ kế', /lỗ luỹ kế/i]
};
const LOAI = {
  CT: { dt: ['isa3', 'dt'], tl: [['isa3', 'Doanh thu thuần'], ['isa5', 'Lợi nhuận gộp']], bs: [['bsa15', 'Hàng tồn kho']] },
  NH: { dt: ['isb27', 'tnlt'], tl: [['isb27', 'Thu nhập lãi thuần'], ['isb38', 'Tổng thu nhập hoạt động'], ['isb41', 'Chi phí dự phòng rủi ro tín dụng']], bs: [['bsb104', 'Cho vay khách hàng'], ['bsb113', 'Tiền gửi khách hàng']] },
  CK: { dt: ['isa1', 'dthd'], tl: [['isa1', 'Doanh thu hoạt động']], bs: [['bsa6', 'Tài sản FVTPL'], ['bsa56', 'Vay ngắn hạn']] },
  BH: { dt: ['isi51', 'phi'], tl: [['isi51', 'Doanh thu phí bảo hiểm gốc'], ['isi105', 'Doanh thu phí bảo hiểm thuần']], bs: [['bsa5', 'Đầu tư tài chính ngắn hạn']] }
};
const LN_CHUNG = [['isa16', 'Lợi nhuận trước thuế'], ['isa22', 'LNST công ty mẹ']];
const BS_CHUNG = [['bsa53', 'Tổng tài sản'], ['bsa54', 'Nợ phải trả'], ['bsa78', 'Vốn chủ sở hữu']];
const TEN_MUC = { A: 'tiếp tục duy trì cho vay', B: 'duy trì cho vay trong hạn mức hiện có', C: 'duy trì dư nợ hiện hữu, chưa mở rộng thêm', D: 'đối chiếu điều kiện giao dịch ký quỹ trước khi xem xét dư nợ' };

// ===== Phiếu số liệu =====
function lapPhieu(d, tc) {
  tc = tc || {};
  const cty = d.cty || {}, ma = String(cty.ticker || tc.ma || '').toUpperCase();
  const loai = LOAI[String(cty.comTypeCode || '').toUpperCase()] ? String(cty.comTypeCode).toUpperCase() : 'CT';
  const L = LOAI[loai], S = doc(d), moi = kyMoiNhat(d);
  if (!moi) throw Object.assign(new Error('vci_empty'), { status: 404 });
  const [Y, Q] = tc.nam && tc.quy ? [tc.nam, tc.quy] : moi;
  if (!S.quy('INCOME_STATEMENT', Y, Q) || !S.quy('BALANCE_SHEET', Y, Q)) {
    throw Object.assign(new Error('chua_co_ky'), { status: 404, ky_moi_nhat: `Q${moi[1]}/${moi[0]}` });
  }
  const [Yt, Qt] = Q === 1 ? [Y - 1, 4] : [Y, Q - 1];
  const nganh = cty.sectorVn || '', bds = /bất động sản/i.test(nganh);
  const tQuy = `quý ${Q}/${Y}`, tLk = Q === 4 ? `cả năm ${Y}` : `${Q * 3} tháng đầu năm ${Y}`;
  const r3 = f => ({ nay: S.rieng(f, Y, Q), truoc: S.rieng(f, Yt, Qt), ck: S.rieng(f, Y - 1, Q) });
  const lk = f => ({ nay: S.luyKe(f, Y, Q), ck: S.luyKe(f, Y - 1, Q) });
  const b = f => ({ nay: S.diem(f, Y, Q), dau: S.diem(f, Y - 1, 4) });
  const dao = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === null ? null : Math.abs(v)]));

  const dong = { quy: [], luy_ke: [], tai_chinh: [] }, tk = [], batBuoc = [], theoDoi = [], canhBao = [], gt = {};
  const TEN_KY = { ck: 'cùng kỳ', truoc: 'quý trước', dau: 'đầu năm' };
  const ghiTien = (nhan, pham, ky, v) => { const [s, dv] = tienTach(v); tk.push({ s, dv, nhan, pham, ky, am: v < 0 }); return tien(v); };
  // So sánh hai kỳ cùng dương; trả { chu, tk } đã đăng ký vào danh sách số được phép dùng.
  const ssanh = (nhan, pham, ky, nay, goc) => {
    if (nay === null || goc === null || !(nay > 0) || !(goc > 0)) return '';
    const r = nay / goc - 1;
    if (r >= 1) { const s = fmtSo(nay / goc, 1); tk.push({ s, dv: 'lần', nhan, pham, ky, dau: 'gấp' }); return `gấp ${s} lần`; }
    const s = fmtSo(Math.abs(r) * 100, 1), dau = r < 0 ? 'giảm' : 'tăng';
    tk.push({ s, dv: '%', nhan, pham, ky, dau });
    if (Math.abs(r) < 0.0005) return 'bằng';
    return Math.abs(r) < 0.01 ? `tương đương, ${dau} ${s}%` : `${dau} ${s}%`;
  };
  const muc = (nhom, nhan, pham, v, kys, ghiChu) => {
    if (v.nay === null || (v.nay === 0 && nhan !== 'dt')) return;
    const p = kys.filter(k => v[k]).map(k => { const ss = ssanh(nhan, pham, k, v.nay, v[k]); return `${TEN_KY[k]} ${v.nay < 0 && v[k] > 0 && /^ln/.test(nhan) ? 'lãi ' : ''}${ghiTien(nhan, pham, k, v[k])}${ss ? ` (${ss})` : ''}`; });
    gt[`${pham}_${nhan}`] = v;
    dong[nhom].push(`${NHAN[nhan][0]}${ghiChu || ''}: ${ghiTien(nhan, pham, 'nay', v.nay)}${p.length ? '; ' + p.join('; ') : ''}`);
  };
  const thieuCo = (S.diem('bsa210', Y, Q) || S.diem('bsa95', Y, Q) || 0) > 0;
  const cdm = thieuCo ? ' của cổ đông công ty mẹ' : '';

  // Kết quả quý và luỹ kế
  const kq = loai === 'CT' ? [['isa3', 'dt'], ['isa5', 'lg'], ['isa7', 'cptc', 1], ['isa16', 'lntt'], ['isa22', 'lnst']]
    : loai === 'NH' ? [['isb27', 'tnlt'], ['isb30', 'dv'], ['isb38', 'toi'], ['isb41', 'dp', 1], ['isa16', 'lntt'], ['isa22', 'lnst']]
      : [loai === 'BH' && !S.rieng('isi51', Y, Q) ? ['isi105', 'phit'] : [L.dt[0], L.dt[1]], ['isa16', 'lntt'], ['isa22', 'lnst']];
  kq.forEach(([f, n, chiPhi]) => {
    const a = r3(f), c = lk(f), gc = n === 'lnst' ? cdm : '';
    // Chi phí ghi âm ở nguồn; dòng hoàn nhập (dương) thì không đưa vào phiếu để tránh hiểu ngược.
    if (chiPhi && [a.nay, a.ck, a.truoc].some(v => v > 0)) return;
    if (chiPhi && !a.nay) return;
    muc('quy', n, 'quy', chiPhi ? dao(a) : a, ['ck', 'truoc'], gc);
    if (Q > 1 && !(chiPhi && [c.nay, c.ck].some(v => v > 0))) muc('luy_ke', n, 'lk', chiPhi ? dao(c) : c, ['ck'], gc);
  });
  if (loai === 'CT') {
    const cf = lk('cfa18');
    if (cf.nay !== null) muc('luy_ke', 'cfo', 'lk', cf, ['ck'], ` ${Q === 1 ? tQuy : Q === 4 ? 'cả năm' : `${Q * 3} tháng`}`);
    else canhBao.push('Nguồn chưa có đủ lưu chuyển tiền tệ của các quý trong năm; cần bổ sung từ BCTC gốc.');
  }

  // Tài sản, nguồn vốn
  const ts = b('bsa53'), vc = b('bsa78'), vay = { nay: null, dau: null };
  ['nay', 'dau'].forEach(k => { const n = b('bsa56')[k], h = b('bsa71')[k]; if (n !== null || h !== null) vay[k] = (n || 0) + (h || 0); });
  muc('tai_chinh', 'ts', 'diem', ts, ['dau']);
  muc('tai_chinh', 'vc', 'diem', vc, ['dau']);
  const heSo = k => (vay[k] !== null && vc[k] > 0 ? vay[k] / vc[k] : null);
  let hs = null, hs0 = null;
  if (loai === 'CT' || loai === 'CK') {
    if (vay.nay > 0) {
      muc('tai_chinh', 'vay', 'diem', vay, vay.dau > 0 ? ['dau'] : []);
      hs = heSo('nay'); hs0 = heSo('dau'); if (hs0 < 0.005) hs0 = null;
      if (hs !== null) {
        tk.push({ s: fmtSo(hs, 2), dv: 'lần', nhan: 'vay', pham: 'diem', ky: 'nay' });
        if (hs0 !== null) tk.push({ s: fmtSo(hs0, 2), dv: 'lần', nhan: 'vay', pham: 'diem', ky: 'dau' });
        dong.tai_chinh.push(`Nợ vay bằng ${fmtSo(hs, 2)} lần vốn chủ sở hữu${hs0 !== null ? ` (đầu năm ${fmtSo(hs0, 2)} lần)` : ''}`);
      }
    } else dong.tai_chinh.push('Nợ vay: không ghi nhận dư nợ vay');
  }
  const htk = b('bsa15'), pt = { nay: null, dau: null }, nmtt = b('bsa58');
  ['nay', 'dau'].forEach(k => { const n = b('bsa8')[k], h = b('bsa24')[k]; pt[k] = n === null ? null : n + (h || 0); });
  if (loai === 'CT' && ts.nay > 0) {
    if (htk.nay / ts.nay >= 0.1) muc('tai_chinh', 'htk', 'diem', htk, ['dau']);
    if (pt.nay / ts.nay >= 0.1) muc('tai_chinh', 'pt', 'diem', pt, ['dau']);
    if (nmtt.nay / ts.nay >= 0.05) muc('tai_chinh', 'nmtt', 'diem', nmtt, ['dau']);
  }
  let npl = null, npl0 = null, bp = null, n2 = null;
  if (loai === 'NH') {
    const cv = b('bsb104'), dpx = b('bsb105');
    muc('tai_chinh', 'cv', 'diem', cv, ['dau']);
    muc('tai_chinh', 'tg', 'diem', b('bsb113'), ['dau']);
    const nx = k => { const [y, q] = k === 'nay' ? [Y, Q] : [Y - 1, 4], v = ['nob42', 'nob43', 'nob44'].map(f => S.diem(f, y, q)); return v.every(x => x !== null) && cv[k] > 0 ? v[0] + v[1] + v[2] : null; };
    const n = nx('nay'), n0 = nx('dau');
    if (n > 0) {
      npl = n / cv.nay; npl0 = n0 !== null ? n0 / cv.dau : null;
      tk.push({ s: fmtSo(npl * 100, 2), dv: '%', nhan: 'npl', pham: 'diem', ky: 'nay' });
      if (npl0 !== null) tk.push({ s: fmtSo(npl0 * 100, 2), dv: '%', nhan: 'npl', pham: 'diem', ky: 'dau' });
      dong.tai_chinh.push(`Tỷ lệ nợ nhóm 3–5: ${fmtSo(npl * 100, 2)}%${npl0 !== null ? ` (đầu năm ${fmtSo(npl0 * 100, 2)}%)` : ''}`);
      if (dpx.nay) { bp = Math.abs(dpx.nay) / n; tk.push({ s: fmtSo(bp * 100, 1), dv: '%', nhan: 'bp', pham: 'diem', ky: 'nay' }); dong.tai_chinh.push(`Số dư dự phòng bằng ${fmtSo(bp * 100, 1)}% nợ nhóm 3–5`); }
      n2 = b('nob41');
      if (n2.nay > 0) muc('tai_chinh', 'n2', 'diem', n2, ['dau']);
    } else canhBao.push('Nguồn chưa có thuyết minh phân loại nợ của kỳ này; cần bổ sung tỷ lệ nợ xấu từ BCTC gốc.');
  }
  if (loai === 'CK') { const mg = b('nos446'), fv = b('bsa6'); if (mg.nay > 0) muc('tai_chinh', 'mg', 'diem', mg, ['dau']); if (fv.nay > 0) muc('tai_chinh', 'fv', 'diem', fv, ['dau']); }

  // Mục bắt buộc nêu: mô tả + các con số chấp nhận được (có một trong số đó là đạt).
  const can = (nhan, pham, moTa, them) => batBuoc.push(Object.assign({ mo_ta: moTa, nhan, pham }, them));
  const q3 = r3('isa22'), l2 = Q > 1 ? lk('isa22') : { nay: q3.nay, ck: q3.ck };
  const giam = (a, c, m = 0.1) => a !== null && c > 0 && a / c - 1 <= -m;
  if (q3.nay !== null) can('lnst|lntt', 'quy', q3.nay < 0 ? `kết quả ${tQuy} lỗ ${tien(-q3.nay)}` : giam(q3.nay, q3.ck, 0.01) ? `lợi nhuận sau thuế ${tQuy} thấp hơn cùng kỳ` : `lợi nhuận ${tQuy}`, q3.nay < 0 || giam(q3.nay, q3.ck, 0.01) ? { nhan: 'lnst', so_sanh: q3.nay >= 0 } : null);
  if (q3.nay > 0 && q3.truoc > 0 && q3.nay / q3.truoc <= 0.5) can('lnst', 'quy', `lợi nhuận sau thuế quý trước ${tien(q3.truoc)}`, { ky: 'truoc' });
  if (Q > 1 && l2.nay !== null) can('lnst|lntt', 'lk', l2.nay < 0 ? `kết quả luỹ kế lỗ ${tien(-l2.nay)}` : giam(l2.nay, l2.ck, 0.01) ? 'lợi nhuận sau thuế luỹ kế thấp hơn cùng kỳ' : 'lợi nhuận luỹ kế', l2.nay < 0 || giam(l2.nay, l2.ck, 0.01) ? { nhan: 'lnst', so_sanh: l2.nay >= 0 } : null);
  // Lợi nhuận quý không giảm nhưng doanh thu quý giảm từ 10%: vẫn phải nêu để bài không lệch một phía.
  const dtq = gt.quy_dt; if (dtq && q3.nay > 0 && !giam(q3.nay, q3.ck, 0.01) && giam(dtq.nay, dtq.ck)) can('dt', 'quy', `doanh thu thuần ${tQuy} thấp hơn cùng kỳ`, { so_sanh: true });
  const cfo = loai === 'CT' ? lk('cfa18').nay : null;
  if (cfo < 0) can('cfo', 'lk', `dòng tiền từ hoạt động kinh doanh ${tien(cfo)}`);
  if (hs !== null && loai === 'CT' && (hs >= 1 || hs - (hs0 || 0) >= 0.3)) can('vay', 'diem', `nợ vay bằng ${fmtSo(hs, 2)} lần vốn chủ sở hữu`);
  // Phải thu tăng từ 2 lần và lớn hơn vốn chủ sở hữu: phải nêu, và chỉ duy trì trong hạn mức.
  const ptg = gt.diem_pt, ptLon = !!(ptg && ptg.dau > 0 && ptg.nay / ptg.dau >= 2 && b('bsa78').nay > 0 && ptg.nay > b('bsa78').nay);
  if (ptLon) can('pt', 'diem', `các khoản phải thu ${tien(ptg.nay)}`);
  if (npl !== null) can('npl', 'diem', `tỷ lệ nợ nhóm 3–5 là ${fmtSo(npl * 100, 2)}%`);
  const lkLo = b('bsa90').nay, vg = b('bsa80').nay;
  if (lkLo < 0) {
    dong.tai_chinh.push(`Lỗ luỹ kế: ${ghiTien('llk', 'diem', 'nay', -lkLo)}${vg > 0 ? `, tương đương ${fmtSo(-lkLo / vg * 100, 1)}% vốn góp của chủ sở hữu` : ''}`);
    if (vg > 0) tk.push({ s: fmtSo(-lkLo / vg * 100, 1), dv: '%', nhan: 'llk', pham: 'diem', ky: 'nay' });
    can('llk', 'diem', `lỗ luỹ kế ${tien(-lkLo)}`);
  }
  if (vc.nay !== null && vc.nay <= 0) can('vc', 'diem', `vốn chủ sở hữu ${tien(vc.nay)}`);

  // Diện xử lý của Sở còn hiệu lực
  const TEN_SK = { alert: 'diện cảnh báo', control: 'diện kiểm soát', halt: 'diện hạn chế giao dịch', suspend: 'diện tạm ngừng giao dịch', nomargin: 'danh sách không đủ điều kiện giao dịch ký quỹ' };
  const homNay = (tc.hom_nay || new Date()).toISOString().slice(0, 10);
  const hieuLuc = [...new Set((tc.su_kien || []).filter(x => TEN_SK[x.loai] && x.ngay <= homNay && !(x.het && x.het <= homNay)).map(x => x.loai))];
  if (tc.su_kien === null) canhBao.push('Không tra được thông tin cảnh báo, kiểm soát, cắt ký quỹ của Sở giao dịch; cần tự kiểm tra.');
  if (hieuLuc.length) {
    const ds = hieuLuc.map(x => TEN_SK[x]).join(', ');
    batBuoc.push({ mo_ta: `cổ phiếu đang thuộc ${ds}`, re: /cảnh báo|kiểm soát|hạn chế giao dịch|tạm ngừng|không đủ điều kiện/i });
    canhBao.push(`Theo dữ liệu sự kiện, cổ phiếu đang thuộc ${ds}: kiểm tra lại với danh sách của Sở giao dịch.`);
  }
  (tc.su_kien || []).filter(x => x.loai === 'noticed' && x.ngay >= new Date(Date.parse(homNay) - 365 * 864e5).toISOString().slice(0, 10)).slice(0, 2)
    .forEach(x => canhBao.push(`Sở giao dịch nhắc nhở ngày ${x.ngay.split('-').reverse().join('/')}: ${x.ghi_chu || x.ten}.`));

  // Kết luận do code quyết định, AI chỉ diễn đạt
  const sau = v => v.nay !== null && v.ck > 0 && v.nay / v.ck - 1 <= -0.2;
  let mk = 'A';
  if (sau(q3) || sau(l2) || cfo < 0 || ptLon || (loai === 'CT' && hs >= 1) || npl >= 0.03 || (npl !== null && npl0 !== null && npl - npl0 >= 0.005)) mk = 'B';
  if (q3.nay < 0 || l2.nay < 0 || lkLo < 0) mk = 'C';
  if (hieuLuc.length || (vc.nay !== null && vc.nay <= 0)) mk = 'D';

  const td = s => { if (!theoDoi.includes(s)) theoDoi.push(s); };
  if (q3.nay < 0 || l2.nay < 0 || sau(q3) || sau(l2)) td('kết quả kinh doanh các quý tiếp theo');
  if (loai === 'CT') {
    if (htk.nay / ts.nay >= (bds ? 0.15 : 0.25)) td(bds ? 'tiến độ bàn giao dự án' : 'tiến độ luân chuyển hàng tồn kho');
    if (pt.nay / ts.nay >= 0.25 && pt.nay > pt.dau * 1.2) td('tiến độ thu hồi các khoản phải thu');
    if (cfo < 0) td('dòng tiền từ hoạt động kinh doanh');
    if (hs >= 1 || (hs !== null && hs0 !== null && hs - hs0 >= 0.15)) td('kế hoạch cân đối nguồn trả nợ');
    const ct = gt.quy_cptc; if (ct && ct.ck > 0 && ct.nay / ct.ck >= 1.4 && hs >= 0.3) td('chi phí lãi vay');
  }
  if (loai === 'NH') {
    td('chất lượng nợ');
    if (bp !== null && bp < 0.8) td('tiến độ trích lập dự phòng');
    if (n2 && n2.dau > 0 && n2.nay / n2.dau >= 1.5) td('nợ nhóm 2');
  }
  if (loai === 'CK') td('diễn biến thị trường chứng khoán');
  if (!theoDoi.length) td('kết quả kinh doanh các quý tiếp theo');

  // Kiểm số nguồn
  const tn = b('bsa54').nay;
  if (ts.nay && tn !== null && vc.nay !== null && Math.abs(ts.nay - tn - vc.nay) > 0.001 * ts.nay) canhBao.push('Tổng tài sản không bằng nợ phải trả cộng vốn chủ sở hữu theo số của nguồn; cần đối chiếu BCTC gốc.');
  // Tiền đầu năm trên LCTT quý 1 khác tiền cuối năm trước trên bảng cân đối => doanh nghiệp đã trình bày lại số so sánh.
  const dauQ1 = so((S.quy('CASH_FLOW', Y, 1) || {}).cfa36), cuoiNam = S.diem('bsa2', Y - 1, 4);
  if (loai !== 'NH' && dauQ1 !== null && cuoiNam > 0 && Math.abs(dauQ1 - cuoiNam) > 0.005 * cuoiNam) {
    canhBao.push(`Số dư tiền đầu năm ${Y} (${tien(dauQ1)}) khác số cuối năm ${Y - 1} (${tien(cuoiNam)}): có thể đã trình bày lại số so sánh. Dò lại cột cùng kỳ và đầu năm trong BCTC gốc.`);
  }
  const doiChieu = soSanhNguon(S, tc.nguon2 ? doc(tc.nguon2) : null, L, [[Y, Q], [Yt, Qt], [Y - 1, Q]]);
  if (!doiChieu.so_o) canhBao.push('Chỉ có một nguồn dữ liệu cho mã này; cần đối chiếu BCTC gốc.');
  canhBao.push(...(tc.canh_bao_kbs || []));
  doiChieu.lech.forEach(x => canhBao.push(`Hai nguồn lệch nhau: ${x.ten} ${x.ky} – ${tien(x.a)} và ${tien(x.b)}.`));
  const canQ = quyPhaiCo(tc.hom_nay || new Date());
  if (!tc.nam && (Y < canQ[0] || (Y === canQ[0] && Q < canQ[1]))) canhBao.push(`Kỳ mới nhất của nguồn là Q${Q}/${Y}, chưa có Q${canQ[1]}/${canQ[0]}.`);

  const g = tc.gia, kl = g && g.kl20 > 0 && g.kl20 < 500000 ? `Khối lượng khớp lệnh bình quân 20 phiên khoảng ${fmtSo(Math.round(g.kl20 / 100) * 100, 0)} cổ phiếu/phiên, cần lưu ý khi xác định quy mô cho vay.` : '';
  const dongL = f => [S.rieng(f, Y, Q), S.rieng(f, Yt, Qt), S.rieng(f, Y - 1, Q), S.luyKe(f, Y, Q), S.luyKe(f, Y - 1, Q)];
  const dongB = f => [S.diem(f, Y, Q), S.diem(f, Yt, Qt), S.diem(f, Y - 1, Q), null, null];
  const bang = {
    cot: [`Q${Q}/${Y}`, `Q${Qt}/${Yt}`, `Q${Q}/${Y - 1}`, Q === 4 ? `Năm ${Y}` : `${Q * 3}T/${Y}`, Q === 4 ? `Năm ${Y - 1}` : `${Q * 3}T/${Y - 1}`],
    dong: [...L.tl, ...LN_CHUNG].map(([f, t]) => ({ ten: t, gt: dongL(f) }))
      .concat(loai === 'CT' ? [{ ten: 'Dòng tiền từ HĐKD', gt: dongL('cfa18') }] : [])
      .concat([...BS_CHUNG, ...L.bs, ...(loai === 'CT' ? [['bsa56', 'Vay ngắn hạn'], ['bsa71', 'Vay dài hạn']] : [])].map(([f, t]) => ({ ten: t, gt: dongB(f) })))
      .filter(x => x.gt.some(v => v))
  };
  const nd = NIEN_DO[ma];
  return {
    ma, ten: cty.viOrganName || ma, nganh, loai, bds, ky: `Q${Q}/${Y}`, nam: Y, quy: Q, t_quy: tQuy, t_lk: tLk, cdm,
    ghi_chu: nd ? `Niên độ của doanh nghiệp bắt đầu từ tháng ${nd}; "luỹ kế" ở đây tính theo năm dương lịch, viết là "tính chung ${tLk}".` : '',
    dong, so_lieu: tk, gt, he_so: { hs, hs0, npl, npl0, bp }, bat_buoc: batBuoc, theo_doi: theoDoi, dien: hieuLuc.map(x => TEN_SK[x]), loi_nhuan_giam: q3.nay < 0 || l2.nay < 0 || giam(q3.nay, q3.ck) || giam(l2.nay, l2.ck), ket_luan: { muc: mk, ten: TEN_MUC[mk] },
    cau_them: kl, bang, canh_bao: canhBao, doi_chieu: { so_o: doiChieu.so_o, so_lech: doiChieu.lech.length }
  };
}

// Đối chiếu từng ô giữa hai nguồn; lệch trên 0,5% thì báo.
function soSanhNguon(S, S2, L, ky) {
  const kq = { so_o: 0, lech: [] };
  if (!S2) return kq;
  const xet = (ds, lay) => ds.forEach(([f, ten]) => ky.forEach(([y, q]) => {
    const a = S[lay](f, y, q), b = S2[lay](f, y, q);
    if (a === null || b === null) return;
    kq.so_o++;
    if (Math.abs(a - b) > Math.max(1e6, 0.005 * Math.abs(a))) kq.lech.push({ ten, ky: `Q${q}/${y}`, a, b });
  }));
  xet([...L.tl, ...LN_CHUNG, ['cfa18', 'Dòng tiền từ HĐKD']], 'rieng');
  xet([...BS_CHUNG, ...L.bs], 'diem');
  return kq;
}

// Đối chiếu kết quả kinh doanh với KBS. Vietcap và VNDirect dùng chung một gốc số liệu nên so hai nguồn đó không bắt được lỗi của gốc.
// kbs: bảng KQKD theo quý lấy với pageSize=8; ở bảng này Value1 là quý mới nhất, Value5 là quý liền trước (nhãn cột của nguồn không khớp thứ tự).
// Sửa thẳng vào các bộ số trong ds khi quý mới nhất bị cộng dồn cả quý trước; các chỗ lệch khác chỉ báo để người dùng mở BCTC gốc.
const HANG_KBS = [['Doanh thu thuần', ['isa3'], /^3\. Doanh thu thuần/i], ['Doanh thu hoạt động', ['isa1'], /^Cộng doanh thu hoạt động/i], ['Lợi nhuận trước thuế', ['isa16'], /trước thuế(?: \(IX-X\))?$/i], ['LNST công ty mẹ', ['isa22'], /sau thuế.*(?:công ty|ngân hàng) mẹ/i]];
function soatKbs(ds, kbs) {
  const d = ds[0], ky = d && kyMoiNhat(d), h = kbs && (kbs.Head || [])[0];
  if (!ky || !h) return ['Chưa đối chiếu được với nguồn KBS, cần dò số quý này với BCTC gốc.'];
  const [Y, Q] = ky;
  const chuaCo = [`KBS chưa có báo cáo cùng loại của Q${Q}/${Y} để đối chiếu, cần dò số quý này với BCTC gốc.`];
  const dungKy = h.YearPeriod === Y && h.TermCode === `Q${Q}` && h.United !== 'CTM';
  const loai = LOAI[String((d.cty || {}).comTypeCode || '').toUpperCase()] ? String(d.cty.comTypeCode).toUpperCase() : 'CT';
  const [Yt, Qt] = Q === 1 ? [Y - 1, 4] : [Y, Q - 1], quy = (x, y, q) => ((x.INCOME_STATEMENT || {}).quarters || []).find(r => r.yearReport === y && r.lengthReport === q);
  const nay = quy(d, Y, Q), truoc = quy(d, Yt, Qt), hang = Object.values(kbs.Content || {}).flat(), gan = (a, b, p) => Math.abs(a - b) <= Math.max(2e8, p * Math.abs(b));
  const o = HANG_KBS.filter(x => (x[1][0] === 'isa3' ? loai === 'CT' : x[1][0] === 'isa1' ? loai === 'CK' : true)).map(([ten, [f], re]) => {
    const r = hang.find(x => re.test(String(x.Name || '').trim()) && so(x.Value1) !== null);
    return r && so(nay[f]) !== null ? { ten, f, a: nay[f], k: r.Value1 * 1000, kt: so(r.Value5) === null ? null : r.Value5 * 1000, bang: Object.keys(r).filter(c => /^Value\d$/.test(c) && so(r[c]) !== null).map(c => r[c] * 1000) } : null;
  }).filter(Boolean);
  if (!o.length) return ['Chưa đối chiếu được với nguồn KBS, cần dò số quý này với BCTC gốc.'];
  // Thứ tự cột của KBS khác nhau ở một số mã: số có mặt trong bảng là khớp.
  const co = (v, x, p) => x.bang.some(k => gan(v, k, p));
  if (!dungKy) return o.every(x => co(x.a, x, 0.01)) ? [] : chuaCo;
  const don = o.filter(x => x.kt !== null && !co(x.a, x, 0.01) && gan(x.a, x.k + x.kt, 0.01) && !gan(x.a, x.k, 0.05));
  if (Q > 1 && truoc && don.length >= 2) {
    ds.filter(Boolean).forEach(x => { const n = quy(x, Y, Q), t = quy(x, Yt, Qt); if (!n || !t || !gan(n[don[0].f], don[0].a, 0.01)) return; Object.keys(n).forEach(f => { if (/^is[a-z]\d+$/.test(f) && so(n[f]) !== null && so(t[f]) !== null) n[f] -= t[f]; }); });
    return [`Nguồn chính cộng cả quý ${Qt} vào quý ${Q}/${Y}; đã tách lại theo KBS (${don.map(x => `${x.ten} ${tien(x.k)}`).join(', ')}). Nên dò lại với BCTC gốc.`];
  }
  const cb = o.filter(x => !co(x.a, x, 0.01)).map(x => `${x.ten} Q${Q}/${Y} lệch với KBS: ${tien(x.a)} và ${tien(x.k)}. Cần dò BCTC gốc trước khi dùng.`);
  // Quý trước khác bản công bố lần đầu (thường do soát xét) làm số luỹ kế đổi theo.
  if (Q > 1 && truoc) o.filter(x => x.f === 'isa22' && x.kt !== null && so(truoc.isa22) !== null && !co(truoc.isa22, x, 0.01)).forEach(x => {
    let lk = 0; for (let i = 1; i <= Q; i++) lk += so((quy(d, Y, i) || {}).isa22) || 0;
    if (Math.abs(truoc.isa22 - x.kt) > Math.max(1e9, 0.05 * Math.abs(lk))) cb.push(`LNST quý ${Qt} có hai số: ${tien(truoc.isa22)} (đang dùng) và ${tien(x.kt)} (KBS); nên dò lại số luỹ kế với BCTC gốc.`);
  });
  return cb;
}

// Phiếu dạng chữ đưa cho AI.
function phieuChu(p) {
  return [`MÃ ${p.ma} – ${p.ten}${p.nganh ? ` – ngành ${p.nganh}` : ''}`, p.ghi_chu,
    `KẾT QUẢ ${p.t_quy.toUpperCase()}:`, ...p.dong.quy.map(x => '- ' + x),
    ...(p.dong.luy_ke.length ? [`LUỸ KẾ ${p.t_lk.toUpperCase()}:`, ...p.dong.luy_ke.map(x => '- ' + x)] : []),
    `TÀI CHÍNH TẠI ${CUOI_QUY[p.quy]}/${p.nam}:`, ...p.dong.tai_chinh.map(x => '- ' + x),
    'BẮT BUỘC NÊU: ' + (p.bat_buoc.map(x => x.mo_ta).join('; ') || 'không có') + '.',
    'NỘI DUNG THEO DÕI (chọn tối đa 2): ' + p.theo_doi.join('; ') + '.',
    `KẾT LUẬN: ${p.ket_luan.ten}.`].filter(Boolean).join('\n');
}

// ===== Soát lời văn theo phiếu =====
const chuanHoa = s => tronCau(String(s || '').normalize('NFC').replace(/\s+/g, ' ').replace(/lũy kế/g, 'luỹ kế').replace(/Lũy kế/g, 'Luỹ kế').replace(/\bQ([1-4])\/(\d{4})/g, 'quý $1/$2').replace(/Quý III\b/g, 'Quý 3').replace(/nhóm 3\s*[-–—]\s*(?:nhóm )?5/g, 'nhóm 3–5').trim());
// Sửa các chỗ đọc chưa trôi mà không đụng tới số liệu.
function tronCau(s) {
  return s.replace(/đạt (?:mức )?âm(?= \d)/g, 'âm')
    // Kỳ này lỗ mà kỳ so sánh có lãi thì ghi rõ "lãi".
    .replace(/((?:lợi nhuận|lỗ)(?:(?!dòng tiền)[^.;\d(]){0,80}(?:\d{1,2} tháng[^.;\d(]{0,40})?(?:âm|lỗ)[^.;\d(]{0,45} [\d.,]+ (?:tỷ|triệu) đồng \()([^)]*)\)/gi, (m, a, b) => `${a}${b.replace(/(cùng kỳ|quý trước) (?:đạt )?(?=\d)/g, '$1 lãi ')})`)
    .replace(/trong bối cảnh(?! (?:chi phí|trích lập))(?=[^.;]{0,70}\d)/g, 'đi cùng')
    .replace(/(Riêng (quý \d\/\d{4}), kết quả) \2/g, '$1')
    .replace(/(?:mã|công ty|doanh nghiệp|nội dung) cần đối chiếu/g, 'cần đối chiếu').replace(/(?:Mã|Công ty|Doanh nghiệp) cần đối chiếu/g, 'Cần đối chiếu')
    .replace(/đòi hỏi đối chiếu/g, 'cần đối chiếu').replace(/Kết luận đối chiếu/g, 'Cần đối chiếu')
    .replace(/Doanh nghiệp phù hợp để/g, 'Mã phù hợp để');
}
const RE_THOI_GIAN = /\d{1,2}\/\d{1,2}\/\d{4}|quý \d(?:\/\d{4})?|\d{1,2} tháng|tháng \d{1,2}(?:\/\d{4})?|năm \d{4}|niên độ \d{4}[–-]\d{4}|nhóm \d(?:–\d)?|\d{2}\/\d{2}(?![\d/])/gi;
const RE_SO = /(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(?:\s*(tỷ|triệu|%|lần))?/g;
function soat(vanGoc, p, tuCam) {
  const van = chuanHoa(vanGoc), loi = [];
  if (!van) return ['Không có nội dung.'];
  const che = van.split(p.ma).join(p.ma.replace(/\d/g, '#')).replace(RE_THOI_GIAN, m => m.replace(/\d/g, '#'));
  // Vị trí nhãn chỉ tiêu và mốc phạm vi (quý / luỹ kế) trong bài
  const nhanO = [];
  Object.keys(NHAN).forEach(k => { const re = new RegExp(NHAN[k][1].source, 'gi'); let m; while ((m = re.exec(van))) nhanO.push([m.index, k, m[0].length]); });
  nhanO.sort((a, b) => a[0] - b[0]);
  const phamO = []; { const re = /quý \d(?:\/\d{4})?|luỹ kế|tính chung|\d{1,2} tháng|cả năm/gi; let m; while ((m = re.exec(van))) phamO.push([m.index, /^quý/i.test(m[0]) ? 'quy' : 'lk']); }
  const dung = [];
  let m; RE_SO.lastIndex = 0;
  while ((m = RE_SO.exec(che))) {
    const [tok, s, dv] = m, i = m.index, viTri = `"${van.slice(Math.max(0, i - 45), i + tok.length + 6)}"`;
    let uv = p.so_lieu.filter(x => x.s === s && x.dv === dv);
    if (!uv.length) { loi.push(`Số ${tok.trim()} không có trong phiếu: ${viTri}`); continue; }
    // Nhãn gần nhất đứng trước; "bằng … lần vốn chủ sở hữu" thuộc về nợ vay.
    const truoc = nhanO.filter(x => x[0] < i && x[1] !== 'n2' || (x[0] < i && x[1] === 'n2'));
    const gan = truoc.length ? truoc[truoc.length - 1][0] : -1, nhans = truoc.filter(x => x[0] === gan).map(x => x[1]);
    let u2 = uv.filter(x => nhans.includes(x.nhan));
    if (!u2.length && dv === 'lần') u2 = uv.filter(x => x.nhan === 'vay' && truoc.slice(-3).some(y => y[1] === 'vay'));
    if (!u2.length && dv === '%') u2 = uv.filter(x => ['npl', 'bp', 'llk'].includes(x.nhan) && truoc.slice(-3).some(y => y[1] === x.nhan));
    if (!u2.length) { loi.push(`Số ${tok.trim()} gắn sai chỉ tiêu (theo phiếu là ${NHAN[uv[0].nhan][0].toLowerCase()}): ${viTri}`); continue; }
    uv = u2;
    // Phạm vi quý / luỹ kế
    const ph = phamO.filter(x => x[0] < i).pop(), sau = /^[^.,;()\d]{0,12}(?:trong )?(quý \d|\d{1,2} tháng)/i.exec(van.slice(i + tok.length));
    if (ph && !sau) { const u = uv.filter(x => x.pham === 'diem' || x.pham === ph[1]); if (!u.length) { loi.push(`Số ${tok.trim()} thuộc ${uv[0].pham === 'quy' ? p.t_quy : 'luỹ kế'} nhưng câu đang nói về ${ph[1] === 'quy' ? 'quý' : 'luỹ kế'}: ${viTri}`); continue; } uv = u; }
    // Chiều tăng/giảm và mốc so sánh
    const tr = van.slice(Math.max(0, i - 45), i), sauDoan = (/^[^.;()\d]{0,45}/.exec(van.slice(i + tok.length)) || [''])[0].split(',')[0];
    if (uv.some(x => x.dau)) {
      const cs = [...tr.matchAll(/tăng|giảm|gấp|thấp hơn|cao hơn/gi)].pop(), c = cs && !/\d/.test(tr.slice(cs.index)) ? cs[0].toLowerCase().replace('thấp hơn', 'giảm').replace('cao hơn', 'tăng') : '';
      const u = uv.filter(x => !x.dau || x.dau === c);
      if (!u.length) { loi.push(`Số ${tok.trim()} sai chiều (theo phiếu là ${uv[0].dau}): ${viTri}`); continue; }
      uv = u;
      const moc = /quý trước|quý liền trước/i.test(sauDoan) ? 'truoc' : /cùng kỳ/i.test(sauDoan) ? 'ck' : /đầu năm(?! \d)/i.test(sauDoan) ? 'dau' : '';
      if (moc) { const v = uv.filter(x => x.ky === moc); if (!v.length) { loi.push(`Số ${tok.trim()} sai mốc so sánh (theo phiếu là so với ${{ ck: 'cùng kỳ', truoc: 'quý trước', dau: 'đầu năm' }[uv[0].ky]}): ${viTri}`); continue; } uv = v; }
    } else {
      // Giá trị kỳ so sánh phải đi kèm tên kỳ
      if (!uv.some(x => x.ky === 'nay')) {
        const can = { ck: /cùng kỳ|năm trước/i, truoc: /quý trước|quý liền trước|quý \d/i, dau: /đầu năm|cuối năm/i };
        if (!uv.some(x => can[x.ky].test(van.slice(Math.max(0, i - 60), i).replace(/(cùng kỳ|quý trước|đầu năm) \((?=(?:âm |lỗ |lãi )?$)/i, '$1 ').split(/[;()]|[.,] /).pop() + ' ' + sauDoan))) { loi.push(`Số ${tok.trim()} là số ${{ ck: 'cùng kỳ', truoc: 'quý trước', dau: 'đầu năm' }[uv[0].ky]} nhưng câu không ghi rõ: ${viTri}`); continue; }
      } else if (/(?:cùng kỳ|quý trước|đầu năm)(?: năm trước)?(?: là| đạt| ở mức| ghi nhận)?(?: âm| lỗ)?\s*\(?$/i.test(tr) && !uv.some(x => x.ky !== 'nay')) { loi.push(`Số ${tok.trim()} là số kỳ này, không phải kỳ so sánh: ${viTri}`); continue; }
      if (['tỷ', 'triệu'].includes(dv)) {
        const am = /(?:âm|lỗ|[-−])[^.,;()\d]{0,45}$/i.test(tr), laLlk = uv.some(x => x.nhan === 'llk');
        if (!laLlk && uv.every(x => x.am) && !am) { loi.push(`Số ${tok.trim()} là số âm/lỗ nhưng câu không ghi rõ: ${viTri}`); continue; }
        if (!laLlk && uv.every(x => !x.am) && am && /(?:âm|lỗ)\s*$/i.test(tr)) { loi.push(`Số ${tok.trim()} là số dương nhưng câu ghi âm/lỗ: ${viTri}`); continue; }
      }
    }
    uv.forEach(x => dung.push(x));
  }
  p.bat_buoc.forEach(x => {
    if (x.re) { if (!x.re.test(van)) loi.push(`Thiếu mục bắt buộc: ${x.mo_ta}.`); return; }
    const co = dung.filter(y => x.nhan.split('|').includes(y.nhan) && y.pham === x.pham);
    if (!co.length) loi.push(`Thiếu mục bắt buộc: ${x.mo_ta}.`);
    else if (x.ky && !co.some(y => y.ky === x.ky)) loi.push(`Thiếu mục bắt buộc: ${x.mo_ta}.`);
    else if (x.so_sanh && !co.some(y => y.ky === 'ck')) loi.push(`Thiếu so sánh với cùng kỳ: ${x.mo_ta}.`);
  });
  const thuong = van.toLowerCase();
  (tuCam || []).forEach(t => { if (new RegExp(`(^|[^\\p{L}])${t}(?![\\p{L}])`, 'iu').test(thuong)) loi.push(`Dùng từ không phù hợp: "${t}".`); });
  // "thấp hơn cùng kỳ 444,7 tỷ" đọc thành mức chênh lệch, trong khi 444,7 là số của cùng kỳ.
  const mh = /(?:thấp|cao) hơn (?:so với )?(?:cùng kỳ|quý trước|đầu năm)(?: năm trước)? \d[\d.,]*/i.exec(van); if (mh) loi.push(`"${mh[0]}" dễ hiểu nhầm là mức chênh lệch, viết "(cùng kỳ … tỷ đồng)".`);
  const bc = /trong bối cảnh(?![^.;]{0,70}\d)/i.exec(van); if (bc) loi.push(`"${van.slice(bc.index, bc.index + 50)}…" nêu bối cảnh không có trong phiếu.`);
  // Lời khen phải khớp số liệu.
  if (p.loi_nhuan_giam) { const k = /(?:kết quả|lợi nhuận|sinh lời|hiệu quả|kinh doanh|tăng trưởng)[^.,;\d]{0,40}(?:tích cực|khả quan|ổn định|tốt)(?![\p{L}])/iu.exec(van); if (k) loi.push(`Nhận định "${k[0]}" không khớp vì lợi nhuận đang giảm; viết trung tính theo số.`); }
  if (p.ket_luan.muc !== 'A') { const k = /(?<!\p{L})(?:lành mạnh|vững(?: chắc| vàng)?|vững mạnh)(?!\p{L})/iu.exec(van); if (k) loi.push(`Nhận định "${k[0]}" không khớp với mức kết luận.`); }
  // "nhờ", "do", "bởi": phiếu không có nguyên nhân nên không được khẳng định.
  const nn = /(?:^|[\s,(])(nhờ|do|bởi|nguyên nhân|xuất phát từ|vì|khiến|dẫn đến|kéo theo)(?=\s)/i.exec(van); if (nn) loi.push(`Nêu nguyên nhân không có trong phiếu ("${nn[1]}").`);
  const tu = van.split(' ').length; if (tu < 70 || tu > 200) loi.push(`Độ dài ${tu} từ, cần 100–165 từ.`);
  if (/[*#•]|\n|^\s*-/.test(vanGoc.trim())) loi.push('Có ký hiệu định dạng, cần một đoạn văn liền.');
  if (!new RegExp(`quý ${p.quy}/${p.nam}`, 'i').test(van)) loi.push(`Chưa ghi kỳ báo cáo (${p.t_quy}).`);
  // Câu chốt đúng mức kết luận
  const chot = van.split(/(?<=[.!?])\s+(?=\p{Lu})/u).slice(-2).join(' '), k = p.ket_luan.muc;
  const dat = k === 'A' ? /duy trì/i.test(chot) : k === 'B' ? /duy trì/i.test(chot) && /hạn mức/i.test(chot) : k === 'C' ? /duy trì dư nợ hiện hữu/i.test(chot) && /chưa (?:mở rộng|tăng)/i.test(chot) : /điều kiện/i.test(chot) && !/(?:tiếp tục )?duy trì cho vay/i.test(chot);
  const cn = /(?:công ty|doanh nghiệp)[^.;]{0,120}(?<!mã )phù hợp để (?:tiếp tục )?duy trì/iu.exec(chot); if (cn && !/mã phù hợp/i.test(cn[0])) loi.push('Câu chốt sai chủ ngữ: viết "mã phù hợp để …", không viết "công ty/doanh nghiệp phù hợp".');
  if (!dat) loi.push(`Câu chốt chưa đúng kết luận: "${p.ket_luan.ten}".`);
  return loi;
}

// ===== Câu dựng sẵn từ phiếu (dùng khi AI không sẵn sàng hoặc bài không qua bước soát) =====
function vietSan(p) {
  const g = p.gt, c = [];
  const bd = (v, ky, ten) => { if (!v || !v[ky]) return ''; if (!(v.nay > 0 && v[ky] > 0)) return `${ten} ${tien(v[ky])}`; const r = v.nay / v[ky] - 1; if (r >= 1) return `gấp ${fmtSo(v.nay / v[ky], 1)} lần ${ten}`; if (Math.abs(r) < 0.0005) return `tương đương ${ten}`; return `${r < 0 ? 'giảm' : 'tăng'} ${fmtSo(Math.abs(r) * 100, 1)}% so với ${ten}`; };
  const cau = (ten, v, them, gon) => { let s = bd(v, 'ck', 'cùng kỳ'); if (gon) s = s.replace(' so với cùng kỳ', ''); return `${ten}${them || ''} ${v.nay < 0 ? 'ghi nhận ' : 'đạt '}${tien(v.nay)}${s ? (/^cùng kỳ/.test(s) ? ` (${s})` : `, ${s}`) : ''}`; };
  const dt = ['dt', 'toi', 'tnlt', 'dthd', 'phi', 'phit'].find(k => g['quy_' + k]);
  const a = [dt && cau(NHAN[dt][0].toLowerCase(), g['quy_' + dt]), g.quy_lnst && cau('lợi nhuận sau thuế', g.quy_lnst, p.cdm, dt) + (g.quy_lnst.nay > 0 && g.quy_lnst.truoc > 0 && g.quy_lnst.nay / g.quy_lnst.truoc <= 0.5 ? ` (quý trước đạt ${tien(g.quy_lnst.truoc)})` : '')].filter(Boolean);
  if (a.length) c.push(`${hoaDau(p.t_quy)}, ${a.join('; ').replace(/ (đạt|ghi nhận) /, ` của ${p.ma} $1 `)}.`);
  const dl = dt && g['lk_' + dt], b2 = [dl && cau(NHAN[dt][0].toLowerCase(), dl), g.lk_lnst && cau('lợi nhuận sau thuế', g.lk_lnst, '', dl)].filter(Boolean);
  if (b2.length) c.push(`${p.ghi_chu ? 'Tính chung' : 'Luỹ kế'} ${p.t_lk}, ${b2.join('; ')}.`);
  const vc = g.diem_vc, h = p.he_so, v = [];
  if (vc) v.push(vc.nay > 0 ? `vốn chủ sở hữu đạt ${tien(vc.nay)}${bd(vc, 'dau', 'đầu năm') && vc.dau > 0 ? `, ${bd(vc, 'dau', 'đầu năm')}` : ''}` : `vốn chủ sở hữu ${tien(vc.nay)}`);
  if (h.hs !== null && h.hs !== undefined) v.push(`nợ vay bằng ${fmtSo(h.hs, 2)} lần vốn chủ sở hữu${h.hs0 !== null ? ` (đầu năm ${fmtSo(h.hs0, 2)} lần)` : ''}`);
  if (g.lk_cfo) v.push(`dòng tiền từ hoạt động kinh doanh ${p.quy === 1 ? 'trong quý' : p.quy === 4 ? 'cả năm' : `${p.quy * 3} tháng`} ${g.lk_cfo.nay < 0 ? '' : 'đạt '}${tien(g.lk_cfo.nay)}`);
  if (g.diem_cv) v.push(`cho vay khách hàng đạt ${tien(g.diem_cv.nay)}, ${bd(g.diem_cv, 'dau', 'đầu năm')}`);
  if (h.npl) v.push(`tỷ lệ nợ nhóm 3–5 là ${fmtSo(h.npl * 100, 2)}%${h.npl0 !== null ? ` (đầu năm ${fmtSo(h.npl0 * 100, 2)}%)` : ''}`);
  if (v.length) c.push(`Tại ${CUOI_QUY[p.quy]}/${p.nam}, ${v.join('; ')}.`);
  if (p.bat_buoc.some(x => x.nhan === 'pt')) c.push(`Các khoản phải thu đạt ${tien(g.diem_pt.nay)}, ${bd(g.diem_pt, 'dau', 'đầu năm')}.`);
  const llk = p.so_lieu.find(x => x.nhan === 'llk'); if (llk) c.push(`Lỗ luỹ kế ở mức ${llk.s} ${llk.dv} đồng.`);
  const t = p.theo_doi.slice(0, 2).join(' và '), k = p.ket_luan.muc;
  c.push(k === 'A' ? `Mã phù hợp để tiếp tục duy trì cho vay; nội dung theo dõi định kỳ là ${t}.`
    : k === 'B' ? `Mã phù hợp để duy trì cho vay trong hạn mức hiện có, đồng thời theo dõi ${t}.`
      : k === 'C' ? `Đề xuất duy trì dư nợ hiện hữu, chưa mở rộng thêm, đồng thời theo dõi ${t}.`
        : `${p.dien.length ? `Cổ phiếu đang thuộc ${p.dien.join(', ')}; cần` : 'Cần'} đối chiếu điều kiện giao dịch ký quỹ theo quy định trước khi xem xét dư nợ.`);
  return c.join(' ');
}

module.exports = { lapPhieu, soatKbs, phieuChu, soat, vietSan, chuanHoa, dauVndVeVci, quyPhaiCo };
