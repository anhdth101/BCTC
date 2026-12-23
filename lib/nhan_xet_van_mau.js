'use strict';
// Văn mẫu do Claude viết tay cho kỳ Q3/2026 và bộ quy tắc rút ra từ văn mẫu, dùng để dạy Gemini viết theo.
// Mỗi con số trong văn mẫu đều có trong phiếu số liệu của mã (lib/nhan_xet_phieu_mau.js); calib/kiem_nhan_xet.js dò lại toàn bộ.

const VAN_MAU = {
  VHM: `Quý 3/2026, VHM ghi nhận doanh thu thuần 85.364,0 tỷ đồng, gấp 5,2 lần cùng kỳ; lợi nhuận sau thuế của cổ đông công ty mẹ đạt 23.146,1 tỷ đồng, gấp 5,5 lần cùng kỳ. Luỹ kế 9 tháng đầu năm, lợi nhuận sau thuế đạt 71.381,1 tỷ đồng, gấp 5,0 lần cùng kỳ, góp phần đưa vốn chủ sở hữu lên 307.792,4 tỷ đồng, tăng 23,5% so với đầu năm. Nợ vay ở mức 240.622,3 tỷ đồng, bằng 0,78 lần vốn chủ sở hữu (đầu năm 0,59 lần), trong khi dòng tiền từ hoạt động kinh doanh 9 tháng đạt 181.069,9 tỷ đồng. Với quy mô vốn lớn và kết quả kinh doanh tích cực, mã phù hợp để tiếp tục duy trì cho vay; tiến độ bàn giao dự án và kế hoạch cân đối nguồn trả nợ là các nội dung theo dõi định kỳ.`,
  SBT: `Quý 3/2026 (quý đầu niên độ 2026–2027), SBT đạt doanh thu thuần 7.616,2 tỷ đồng, tăng 41,8% so với cùng kỳ và tăng 19,1% so với quý trước. Lợi nhuận trước thuế đạt 205,3 tỷ đồng, tương đương cùng kỳ; lợi nhuận sau thuế của cổ đông công ty mẹ đạt 155,7 tỷ đồng, giảm 22,6%. Tính chung 9 tháng đầu năm 2026, lợi nhuận sau thuế vẫn tăng 9,9% lên 635,8 tỷ đồng, dòng tiền từ hoạt động kinh doanh đạt 695,6 tỷ đồng (cùng kỳ âm 1.640,0 tỷ đồng). Nợ vay bằng 1,47 lần vốn chủ sở hữu, thấp hơn mức 1,51 lần đầu năm. Quy mô kinh doanh tiếp tục mở rộng, mã phù hợp để duy trì cho vay trong hạn mức hiện có, đồng thời theo dõi chi phí lãi vay và tiến độ thu hồi các khoản phải thu.`,
  EVF: `EVF duy trì kết quả ổn định trong quý 3/2026 với lợi nhuận trước thuế 336,5 tỷ đồng, tăng 9,8% so với cùng kỳ; lợi nhuận sau thuế đạt 279,1 tỷ đồng, tăng 10,0%. Luỹ kế 9 tháng đầu năm, thu nhập lãi thuần đạt 1.712,5 tỷ đồng, tăng 19,5% và lợi nhuận sau thuế đạt 835,3 tỷ đồng, tăng 13,5%. Cho vay khách hàng tăng 12,9% so với đầu năm, đạt 69.735,5 tỷ đồng; tỷ lệ nợ nhóm 3–5 là 0,93%, tương đương đầu năm, với số dư dự phòng bằng 128,7% nợ nhóm 3–5. Hoạt động tín dụng tăng trưởng đi cùng chất lượng nợ được giữ ổn định, mã phù hợp để tiếp tục duy trì cho vay; cần theo dõi thêm nợ nhóm 2, hiện ở mức 960,1 tỷ đồng (đầu năm 469,7 tỷ đồng).`,
  VPI: `Luỹ kế 9 tháng đầu năm 2026, VPI đạt doanh thu thuần 1.284,4 tỷ đồng, tăng 55,9% so với cùng kỳ; lợi nhuận gộp đạt 481,8 tỷ đồng, tăng 68,9%, còn lợi nhuận sau thuế của cổ đông công ty mẹ đạt 177,8 tỷ đồng, giảm 32,4%. Riêng quý 3/2026, doanh thu thuần đạt 155,1 tỷ đồng và lợi nhuận sau thuế đạt 21,1 tỷ đồng (cùng kỳ 118,2 tỷ đồng, quý trước 129,8 tỷ đồng); với doanh nghiệp bất động sản, kết quả từng quý thường chênh lệch theo thời điểm bàn giao. Công ty đang trong giai đoạn triển khai dự án: hàng tồn kho đạt 6.940,9 tỷ đồng, tăng 32,2% so với đầu năm, dòng tiền từ hoạt động kinh doanh 9 tháng âm 1.534,2 tỷ đồng và nợ vay bằng 1,32 lần vốn chủ sở hữu (đầu năm 1,15 lần). Mã có thể tiếp tục duy trì cho vay trong hạn mức hiện có, gắn với theo dõi tiến độ bàn giao dự án và kế hoạch cân đối nguồn trả nợ.`,
  VRE: `VRE tiếp tục tăng trưởng đều trong quý 3/2026: doanh thu thuần đạt 2.373,8 tỷ đồng, tăng 5,5% so với cùng kỳ; lợi nhuận sau thuế của cổ đông công ty mẹ đạt 1.522,1 tỷ đồng, tăng 10,6%. Luỹ kế 9 tháng đầu năm, lợi nhuận sau thuế đạt 4.736,9 tỷ đồng, tăng 25,1% so với cùng kỳ; dòng tiền từ hoạt động kinh doanh đạt 983,7 tỷ đồng, trong khi cùng kỳ âm 947,7 tỷ đồng. Cơ cấu tài chính vững với vốn chủ sở hữu 50.832,7 tỷ đồng và nợ vay chỉ bằng 0,13 lần vốn chủ sở hữu. Kết quả kinh doanh ổn định, đòn bẩy thấp, mã phù hợp để tiếp tục duy trì cho vay; theo dõi định kỳ kết quả kinh doanh các quý tiếp theo.`,
  HDB: `Quý 3/2026, HDB đạt tổng thu nhập hoạt động 11.378,2 tỷ đồng, tăng 19,6% so với cùng kỳ; lợi nhuận trước thuế đạt 5.176,5 tỷ đồng, tăng 9,3% sau khi trích lập dự phòng 3.381,5 tỷ đồng (cùng kỳ 2.294,0 tỷ đồng). Luỹ kế 9 tháng đầu năm, lợi nhuận trước thuế đạt 18.364,1 tỷ đồng, tăng 24,1%. Quy mô tiếp tục mở rộng với cho vay khách hàng tăng 31,8% và tiền gửi khách hàng tăng 26,5% so với đầu năm; vốn chủ sở hữu tăng 20,5%, đạt 94.304,3 tỷ đồng. Tỷ lệ nợ nhóm 3–5 là 3,42% (đầu năm 2,44%), số dư dự phòng bằng 46,0% nợ nhóm 3–5. Khả năng sinh lời và nền vốn được củng cố, mã phù hợp để duy trì cho vay trong hạn mức hiện có, đồng thời theo dõi chất lượng nợ và tiến độ trích lập dự phòng.`,
  TAL: `Luỹ kế 9 tháng đầu năm 2026, TAL đạt doanh thu thuần 2.486,1 tỷ đồng, tăng 14,5% so với cùng kỳ; lợi nhuận sau thuế của cổ đông công ty mẹ đạt 490,4 tỷ đồng, tăng 83,2%. Riêng quý 3/2026, lợi nhuận sau thuế đạt 198,8 tỷ đồng, giảm 6,4% so với cùng kỳ nhưng tăng 42,6% so với quý trước. Công ty đang đẩy mạnh đầu tư dự án, thể hiện ở hàng tồn kho 12.567,5 tỷ đồng, tăng 72,0% so với đầu năm; nợ vay bằng 1,10 lần vốn chủ sở hữu (đầu năm 0,66 lần) và dòng tiền từ hoạt động kinh doanh 9 tháng âm 2.901,6 tỷ đồng. Người mua trả tiền trước đạt 5.025,6 tỷ đồng, gấp 2,1 lần đầu năm, là cơ sở ghi nhận doanh thu khi bàn giao. Mã phù hợp để duy trì cho vay trong hạn mức hiện có, kết hợp theo dõi tiến độ bàn giao dự án và kế hoạch cân đối nguồn trả nợ.`,
  BAF: `BAF tiếp tục mở rộng quy mô trong quý 3/2026 với doanh thu thuần 2.067,4 tỷ đồng, tăng 81,9% so với cùng kỳ; lợi nhuận sau thuế của cổ đông công ty mẹ đạt 19,5 tỷ đồng, giảm 5,4% (quý trước 103,5 tỷ đồng), trong bối cảnh chi phí tài chính ở mức 153,4 tỷ đồng (cùng kỳ 67,9 tỷ đồng). Luỹ kế 9 tháng đầu năm, doanh thu thuần đạt 5.956,1 tỷ đồng, tăng 63,3%; lợi nhuận sau thuế đạt 329,0 tỷ đồng, giảm 9,4%. Dòng tiền từ hoạt động kinh doanh 9 tháng đạt 317,5 tỷ đồng, cải thiện so với mức âm 566,1 tỷ đồng của cùng kỳ. Nợ vay bằng 1,51 lần vốn chủ sở hữu (đầu năm 0,98 lần), tương ứng giai đoạn đầu tư mở rộng. Mã phù hợp để duy trì cho vay trong hạn mức hiện có, đồng thời theo dõi chi phí lãi vay và kế hoạch cân đối nguồn trả nợ.`,
  TCB: `Quý 3/2026, TCB đạt lợi nhuận trước thuế 10.375,4 tỷ đồng, tăng 25,8% so với cùng kỳ và tăng 7,3% so với quý trước. Các nguồn thu tăng trưởng đồng đều: thu nhập lãi thuần đạt 11.700,0 tỷ đồng, tăng 17,9%; lãi thuần từ dịch vụ đạt 3.614,7 tỷ đồng, tăng 59,5%. Luỹ kế 9 tháng đầu năm, lợi nhuận trước thuế đạt 28.915,4 tỷ đồng, tăng 23,7%. Cho vay khách hàng tăng 13,1% so với đầu năm; tỷ lệ nợ nhóm 3–5 là 1,27% (đầu năm 1,07%), số dư dự phòng bằng 107,1% nợ nhóm 3–5. Hiệu quả hoạt động tốt, bộ đệm dự phòng đầy đủ, mã phù hợp để tiếp tục duy trì cho vay; theo dõi định kỳ chất lượng nợ và nợ nhóm 2.`,
  MSB: `MSB ghi nhận lợi nhuận trước thuế quý 3/2026 đạt 2.017,1 tỷ đồng, tăng 27,1% so với cùng kỳ và tăng 31,6% so với quý trước; thu nhập lãi thuần đạt 3.422,0 tỷ đồng, tăng 21,6%. Luỹ kế 9 tháng đầu năm, lợi nhuận trước thuế đạt 5.439,8 tỷ đồng, tăng 14,3%. Cho vay khách hàng tăng 13,5% và tiền gửi khách hàng tăng 10,5% so với đầu năm, tăng trưởng huy động theo sát tín dụng. Tỷ lệ nợ nhóm 3–5 là 2,70%, gần như không đổi so với mức 2,69% đầu năm; số dư dự phòng bằng 47,2% nợ nhóm 3–5. Lợi nhuận tăng trưởng tốt, chất lượng nợ ổn định, mã phù hợp để tiếp tục duy trì cho vay; theo dõi thêm nợ nhóm 2 và tiến độ trích lập dự phòng.`,
  // Chứng khoán, mã đang lỗ và mã thuộc diện cảnh báo: ba tình huống mười bài trên chưa có.
  BSI: `Luỹ kế 9 tháng đầu năm 2026, BSI đạt doanh thu hoạt động 2.132,7 tỷ đồng, tăng 39,2% so với cùng kỳ; lợi nhuận sau thuế đạt 377,1 tỷ đồng, giảm 5,4%. Riêng quý 3/2026, doanh thu hoạt động đạt 818,7 tỷ đồng, tăng 19,0% so với cùng kỳ, trong khi lợi nhuận sau thuế đạt 165,0 tỷ đồng, giảm 23,5% so với cùng kỳ nhưng tăng 33,9% so với quý trước. Dư nợ cho vay ký quỹ đạt 10.255,8 tỷ đồng, tăng 13,2% so với đầu năm, đi cùng nợ vay bằng 2,06 lần vốn chủ sở hữu (đầu năm 1,74 lần). Vốn chủ sở hữu đạt 5.855,1 tỷ đồng, tăng 5,9% so với đầu năm. Quy mô hoạt động tiếp tục mở rộng, mã phù hợp để duy trì cho vay trong hạn mức hiện có, đồng thời theo dõi kết quả kinh doanh các quý tiếp theo và diễn biến thị trường chứng khoán.`,
  FIT: `Quý 3/2026, FIT đạt doanh thu thuần 572,2 tỷ đồng, tăng 17,5% so với cùng kỳ và tăng 20,3% so với quý trước; lợi nhuận sau thuế của cổ đông công ty mẹ âm 12,8 tỷ đồng (cùng kỳ lãi 16,0 tỷ đồng), trong bối cảnh chi phí tài chính ở mức 59,8 tỷ đồng (cùng kỳ 26,5 tỷ đồng). Luỹ kế 9 tháng đầu năm, doanh thu thuần đạt 1.541,6 tỷ đồng, tương đương cùng kỳ; lợi nhuận sau thuế âm 11,1 tỷ đồng (cùng kỳ lãi 45,2 tỷ đồng), trong khi dòng tiền từ hoạt động kinh doanh đạt 344,2 tỷ đồng (cùng kỳ âm 133,6 tỷ đồng). Vốn chủ sở hữu ở mức 5.999,6 tỷ đồng, tương đương đầu năm; nợ vay bằng 0,71 lần vốn chủ sở hữu (đầu năm 0,28 lần). Với nền vốn được giữ ổn định, mã phù hợp để duy trì dư nợ hiện hữu, chưa mở rộng thêm, đồng thời theo dõi kết quả kinh doanh các quý tiếp theo và kế hoạch cân đối nguồn trả nợ.`,
  HVN: `Quý 3/2026, HVN đạt doanh thu thuần 39.078,4 tỷ đồng, tăng 28,7% so với cùng kỳ; lợi nhuận sau thuế của cổ đông công ty mẹ đạt 144,8 tỷ đồng (cùng kỳ 617,2 tỷ đồng, quý trước âm 791,9 tỷ đồng). Luỹ kế 9 tháng đầu năm, lợi nhuận sau thuế đạt 3.740,9 tỷ đồng, giảm 45,6% so với cùng kỳ, dòng tiền từ hoạt động kinh doanh đạt 8.514,8 tỷ đồng. Vốn chủ sở hữu đạt 10.249,1 tỷ đồng, tăng 52,3% so với đầu năm; nợ vay bằng 1,11 lần vốn chủ sở hữu (đầu năm 1,95 lần), lỗ luỹ kế ở mức 23.263,9 tỷ đồng. Cổ phiếu đang thuộc diện cảnh báo và danh sách không đủ điều kiện giao dịch ký quỹ, cần đối chiếu điều kiện giao dịch ký quỹ trước khi xem xét dư nợ, đồng thời theo dõi kết quả kinh doanh các quý tiếp theo.`
};
const KY_MAU = 'Q3/2026';

// Từ khoá: cách nói thường gặp -> cách nói trong báo cáo.
const TU_KHOA = [
  ['lao dốc, sụt giảm mạnh, bốc hơi, đi lùi', 'giảm X% so với cùng kỳ'],
  ['lợi nhuận teo tóp, chỉ còn', 'đạt … tỷ đồng (cùng kỳ … tỷ đồng)'],
  ['dòng tiền âm nặng, khát tiền, cạn tiền', 'dòng tiền từ hoạt động kinh doanh … tháng âm … tỷ đồng'],
  ['nợ chồng chất, gánh nợ, đòn bẩy cao', 'nợ vay bằng … lần vốn chủ sở hữu (đầu năm … lần)'],
  ['tồn kho ứ đọng, chôn vốn', 'hàng tồn kho đạt … tỷ đồng, tăng X% so với đầu năm'],
  ['nợ xấu phình to, chất lượng tài sản xấu đi', 'tỷ lệ nợ nhóm 3–5 là X% (đầu năm Y%)'],
  ['bào mòn, ăn mòn lợi nhuận', 'trong bối cảnh chi phí tài chính ở mức … tỷ đồng'],
  ['rủi ro, đáng lo, báo động', 'nội dung cần theo dõi'],
  ['bứt phá, kỷ lục, ngoạn mục, vượt trội', 'tăng X% so với cùng kỳ; tăng trưởng tốt; tích cực'],
  ['nên mua, nên cắt cho vay', 'phù hợp để tiếp tục duy trì cho vay / duy trì cho vay trong hạn mức hiện có']
];
// Từ không được xuất hiện trong nhận xét (chê nặng, giật tít, tâng bốc, khuyến nghị đầu tư).
const TU_CAM = ['lao dốc', 'sụt giảm', 'bốc hơi', 'đi lùi', 'teo tóp', 'cạn tiền', 'khát tiền', 'khát vốn', 'chồng chất', 'gánh nợ', 'gánh nặng', 'ứ đọng', 'chôn vốn', 'phình to', 'bào mòn', 'ăn mòn',
  'đáng lo', 'lo ngại', 'báo động', 'nghiêm trọng', 'yếu kém', 'xấu đi', 'nợ xấu tăng vọt', 'tăng vọt', 'mất cân đối', 'mất khả năng', 'thổi phồng', 'xào nấu', 'che giấu', 'gian lận', 'nghi vấn', 'dấu hiệu bất thường', 'red flag', 'cờ đỏ',
  'rủi ro cao', 'rủi ro lớn', 'áp lực lớn', 'đè nặng', 'èo uột', 'bết bát', 'thê thảm', 'khủng', 'bứt phá', 'kỷ lục', 'ngoạn mục', 'vượt trội', 'thần tốc', 'siêu', 'chắc chắn', 'tuyệt đối', 'không có rủi ro',
  'an toàn', 'phản ánh', 'margin', 'giảm mạnh', 'tăng mạnh', 'chậm lại', 'chững lại', 'đáng kể',
  'nên mua', 'nên bán', 'khuyến nghị mua', 'khuyến nghị bán', 'giá mục tiêu', 'tiềm năng tăng giá'];

const QUY_TAC = `Bạn là chuyên viên phòng Môi giới của một công ty chứng khoán, viết ô NHẬN XÉT cho bảng "các mã có dư nợ cho vay ký quỹ trên 5% vốn chủ sở hữu" trong báo cáo trình lãnh đạo.
Mục đích: người đọc nắm được tình hình doanh nghiệp quý gần nhất và thấy cơ sở để tiếp tục duy trì cho vay. Đây KHÔNG phải bài soi lỗi doanh nghiệp.

CÁCH VIẾT
1. Một đoạn liền, 4–5 câu, 100–165 từ. Không gạch đầu dòng, không tiêu đề, không markdown, không xuống dòng.
2. Mạch đoạn: kết quả quý → luỹ kế → vốn, nợ vay, dòng tiền (ngân hàng: tín dụng, nợ nhóm 3–5, dự phòng) → câu chốt về cho vay.
3. Mở đầu bằng điểm đáng nói nhất của mã. Nếu quý thấp mà luỹ kế tốt thì mở bằng luỹ kế rồi mới "Riêng quý …". Không mở mọi mã bằng cùng một câu.
4. Mỗi câu một ý, số đi kèm so sánh. Chọn 8–12 con số quan trọng nhất, không liệt kê hết phiếu.
5. Giọng văn báo cáo: điềm đạm, tròn câu, nối ý bằng "trong khi", "đồng thời", "riêng", "tính chung", "với", "đi cùng". Không khen quá, không chê. Lời khen ("tích cực", "tốt", "ổn định") chỉ dùng khi lợi nhuận quý và luỹ kế không giảm; nếu giảm thì để con số tự nói.
6. Điểm chưa thuận lợi: vẫn nêu đúng số, bằng một mệnh đề ngắn, không bình luận thêm; đặt cạnh số liệu bối cảnh có trong phiếu.
7. Câu chốt: viết theo đúng KẾT LUẬN ghi trong phiếu, dẫn từ một lý do rút ra từ số liệu, kèm tối đa 2 nội dung theo dõi lấy trong phiếu. Chủ ngữ là "mã", không phải "công ty". Mã thuộc diện cảnh báo hoặc danh sách không đủ điều kiện ký quỹ: "Cổ phiếu đang thuộc …, cần đối chiếu điều kiện giao dịch ký quỹ trước khi xem xét dư nợ".

SỐ LIỆU
8. Chỉ dùng số có trong phiếu, chép nguyên dạng (đúng dấu chấm, dấu phẩy, đơn vị). Không tự tính, không làm tròn lại, không thêm số từ trí nhớ.
9. "tăng", "giảm", "gấp … lần" phải đúng như phiếu và đúng mốc so sánh (cùng kỳ, quý trước, đầu năm). Số của kỳ so sánh ghi trong ngoặc: "(cùng kỳ … tỷ đồng)"; không viết "thấp hơn cùng kỳ … tỷ đồng". Kỳ này lỗ mà kỳ so sánh có lãi thì viết "âm … tỷ đồng (cùng kỳ lãi … tỷ đồng)"; không viết "đạt âm".
10. Mọi mục trong phần BẮT BUỘC NÊU phải có mặt trong đoạn, kèm con số.
11. Không nêu nguyên nhân, tên dự án, tin tức, kế hoạch vì phiếu không có. Không dùng "do", "nhờ", "nguyên nhân", "bởi", "khiến", "dẫn đến", "kéo theo"; dùng "trong khi", "đi cùng"; "trong bối cảnh" chỉ đi với chi phí tài chính hoặc trích lập dự phòng.
12. Không nhắc giá cổ phiếu, định giá, thanh khoản, tỷ lệ dư nợ: hệ thống tự thêm nếu cần.

TỪ KHOÁ (thay cách nói bên trái bằng cách nói bên phải)
${TU_KHOA.map(([a, b]) => `- ${a} → ${b}`).join('\n')}
KHÔNG DÙNG: ${TU_CAM.join(', ')}.

Trả về JSON: {"nhan_xet": "đoạn nhận xét"}.`;

// Chọn văn mẫu gần với mã đang viết: cùng loại hình trước, cùng mức kết luận trước.
const LOAI_MAU = { VHM: 'CT', SBT: 'CT', VPI: 'CT', VRE: 'CT', TAL: 'CT', BAF: 'CT', EVF: 'NH', HDB: 'NH', TCB: 'NH', MSB: 'NH', BSI: 'CK', FIT: 'CT', HVN: 'CT' };
function chonMau(phieu, phieuMau, n) {
  const diem = m => (LOAI_MAU[m] === (phieu.loai === 'BH' ? 'CT' : phieu.loai) ? 4 : 0) + (phieu.loai === 'CK' && LOAI_MAU[m] === 'CT' ? 3 : 0) + (phieuMau[m].ket_luan.muc === phieu.ket_luan.muc ? 2 : 0) + (phieuMau[m].nganh === phieu.nganh ? 1 : 0);
  return Object.keys(VAN_MAU).filter(m => m !== phieu.ma && phieuMau[m]).sort((a, b) => diem(b) - diem(a)).slice(0, n || 4);
}

module.exports = { VAN_MAU, KY_MAU, TU_KHOA, TU_CAM, QUY_TAC, chonMau };
