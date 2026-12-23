'use strict';
// Chụp phiếu số liệu của các mã có văn mẫu vào lib/nhan_xet_phieu_mau.js và soát văn mẫu theo phiếu.
// Chạy: node calib/tao_phieu_mau.js
const fs = require('fs'), path = require('path');
const { layPhieu } = require('../api/analyze')._internal, NX = require('../lib/nhan_xet_ngan'), VM = require('../lib/nhan_xet_van_mau');
(async () => {
  const [, q, y] = /Q(\d)\/(\d+)/.exec(VM.KY_MAU).map(Number), out = {};
  let hong = 0;
  for (const ma of Object.keys(VM.VAN_MAU)) {
    const p = await layPhieu({ ma, nam: y, quy: q });
    const loi = NX.soat(VM.VAN_MAU[ma], p, VM.TU_CAM), l2 = NX.soat(NX.vietSan(p), p, VM.TU_CAM);
    if (loi.length) hong++;
    console.log(ma, p.ket_luan.muc, p.theo_doi.join(' | '), loi.length ? '\n  ' + loi.join('\n  ') : 'ĐẠT', l2.length ? '\n  [dựng sẵn] ' + l2.join('\n  ') : '');
    out[ma] = { ma, ten: p.ten, nganh: p.nganh, loai: p.loai, quy: p.quy, nam: p.nam, t_quy: p.t_quy, t_lk: p.t_lk, ghi_chu: p.ghi_chu, dong: p.dong, bat_buoc: p.bat_buoc.map(x => ({ mo_ta: x.mo_ta })), theo_doi: p.theo_doi, ket_luan: p.ket_luan };
  }
  if (hong) { console.log(`${hong} văn mẫu chưa khớp phiếu, không ghi file.`); process.exitCode = 1; return; }
  fs.writeFileSync(path.join(__dirname, '../lib/nhan_xet_phieu_mau.js'), `'use strict';\n// Tạo bởi calib/tao_phieu_mau.js – không sửa tay.\nmodule.exports = ${JSON.stringify(out, null, 1)};\n`);
  console.log('Đã ghi lib/nhan_xet_phieu_mau.js');
})();
