'use strict';
// Thử bộ soát: cố ý làm sai từng con số, từng chữ tăng/giảm trong văn mẫu, đếm số lỗi bị bắt.
// Chạy: node calib/kiem_soat_loi.js
const { layPhieu } = require('../api/analyze')._internal, NX = require('../lib/nhan_xet_ngan'), VM = require('../lib/nhan_xet_van_mau');
(async () => {
  const kq = {}; const ghi = (loai, bat, vd) => { const k = kq[loai] || (kq[loai] = { thu: 0, bat: 0, lot: [] }); k.thu++; if (bat) k.bat++; else k.lot.push(vd); };
  const [, q, y] = /Q(\d)\/(\d+)/.exec(VM.KY_MAU).map(Number);
  await Promise.all(Object.keys(VM.VAN_MAU).map(async ma => {
    const p = await layPhieu({ ma, nam: y, quy: q }), v = VM.VAN_MAU[ma], sai = s => NX.soat(s, p, VM.TU_CAM).length > 0;
    if (sai(v)) throw new Error('văn mẫu không đạt: ' + ma);
    let m; const so = /\d{1,3}(?:\.\d{3})*,\d+/g, ds = [];
    while ((m = so.exec(v))) ds.push([m.index, m[0]]);
    ds.forEach(([i, s]) => { const c = s[s.length - 1], s2 = s.slice(0, -1) + ((+c + 3) % 10); ghi('sửa chữ số cuối', sai(v.slice(0, i) + s2 + v.slice(i + s.length)), `${ma} ${s}→${s2}`); });
    ds.forEach(([i, s], k) => { const n = ds[k + 1]; if (!n || n[1] === s) return; ghi('đổi chỗ hai số liền nhau', sai(v.slice(0, i) + n[1] + v.slice(i + s.length, n[0]) + s + v.slice(n[0] + n[1].length)), `${ma} ${s}↔${n[1]}`); });
    const re = /(tăng|giảm)(?= \d)/g; while ((m = re.exec(v))) ghi('đảo tăng/giảm', sai(v.slice(0, m.index) + (m[0] === 'tăng' ? 'giảm' : 'tăng') + v.slice(m.index + 4)), `${ma} ${v.slice(m.index, m.index + 14)}`);
    const am = / âm (?=\d)/g; while ((m = am.exec(v))) ghi('bỏ chữ âm', sai(v.slice(0, m.index) + ' đạt ' + v.slice(m.index + 4)), `${ma} ${v.slice(m.index, m.index + 14)}`);
    const nam = /quý 3\/2026/i; ghi('sai kỳ', sai(v.replace(nam, 'Quý 2/2026')), ma);
  }));
  Object.entries(kq).forEach(([k, x]) => console.log(`${k}: bắt ${x.bat}/${x.thu}${x.lot.length ? ' – lọt: ' + x.lot.join('; ') : ''}`));
})();
