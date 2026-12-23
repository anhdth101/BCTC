'use strict';
// Chạy thử nhận xét trên nhiều mã: AI viết, code soát. Văn mẫu của chính mã đang thử không được đưa cho AI.
// Chạy: node --env-file=.env.local calib/backtest_nhan_xet.js <file_ra.json> [--song=3] MÃ MÃ …
const fs = require('fs');
// Các khoá cùng một project dùng chung hạn mức 15 lượt/phút: chỉ dùng một khoá và giãn nhịp để không tự làm nghẽn.
if (process.env.GEMINI_API_KEYS) process.env.GEMINI_API_KEYS = process.env.GEMINI_API_KEYS.replace(/["']/g, '').split(/[,;\s]+/).filter(Boolean)[0];
let luotKe = 0;
const nhip = async () => { const t = Math.max(Date.now(), luotKe); luotKe = t + 5500; await new Promise(r => setTimeout(r, t - Date.now())); };
const { layPhieu, vietNhanXet } = require('../api/analyze')._internal, NX = require('../lib/nhan_xet_ngan'), VM = require('../lib/nhan_xet_van_mau');
const [ra, ...con] = process.argv.slice(2), song = +(con.find(x => x.startsWith('--song=')) || '=3').split('=')[1], ds = con.filter(x => !x.startsWith('--'));
const kq = fs.existsSync(ra) ? JSON.parse(fs.readFileSync(ra, 'utf8')) : {};
(async () => {
  let i = 0;
  const lam = async () => {
    while (i < ds.length) {
      const ma = ds[i++], t = Date.now();
      try {
        const p = await layPhieu({ ma });
        // Bài AI đã có và vẫn đạt theo quy tắc hiện tại thì giữ, không gọi lại.
        if (kq[ma] && kq[ma].nguon === 'ai' && !NX.soat(kq[ma].van, p, VM.TU_CAM).length) continue;
        await nhip();
        const v = await vietNhanXet(p, Date.now() + 200000, { bo_mau: true });
        kq[ma] = { ma, ky: p.ky, loai: p.loai, muc: p.ket_luan.muc, nguon: v.nguon, van: v.van, them: p.cau_them, giay: Math.round((Date.now() - t) / 1000), nhat_ky: v.nhat_ky, loi_dung_san: NX.soat(NX.vietSan(p), p, VM.TU_CAM), canh_bao: p.canh_bao, doi_chieu: p.doi_chieu, phieu: NX.phieuChu(p) };
      } catch (e) { kq[ma] = { ma, loi: `${e.status || ''} ${e.message}` }; }
      fs.writeFileSync(ra, JSON.stringify(kq, null, 1));
      const k = kq[ma]; console.log(ma, k.loi || `${k.ky} ${k.loai} ${k.muc} ${k.nguon} ${k.giay}s lần=${k.nhat_ky.length}${k.loi_dung_san.length ? ' DỰNG SẴN LỖI' : ''}`);
    }
  };
  await Promise.all(Array.from({ length: song }, lam));
})();
