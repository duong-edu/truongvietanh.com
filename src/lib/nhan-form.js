/**
 * Dấu nhận biết "lead này đến từ đâu" (20/12/2026). Đổi tên dấu thì đổi Ở ĐÂY.
 * Dùng chung cho form (LeadFormTwoStepEmailFirst.astro) và máy chủ (staging-worker.js).
 * Đây là dấu RIÊNG, không đụng tới utm_* và pke_mkter của người chạy quảng cáo.
 */
export const NHAN_FORM = 'form-hung';   // form đặt trong các trang đã làm lại (bật bằng prop nhanForm)
export const NHAN_POPUP = 'popup-hung'; // popup: trùng với funnelCode của popup
export const NHAN_SO = 'so-hung';       // bấm ảnh tư vấn viên rồi để lại số
export const NHAN_LEO = 'leo-hung';     // bấm chú sư tử LEO rồi để lại thông tin
export const THE_POPUP_CU = 'tour-truong'; // thẻ funnel của popup cũ, luồng tự động bên CRM có thể còn dựa vào
