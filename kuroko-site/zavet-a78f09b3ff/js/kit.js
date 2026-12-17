// ===== Личный кабинет: баннеры и медиа =====
const BANNERS={
 court:'linear-gradient(135deg,#0f172a,#1e3a8a 55%,#38bdf8)',
 seirin:'linear-gradient(135deg,#7f1d1d,#dc2626 55%,#fca5a5)',
 kaijo:'linear-gradient(135deg,#0c4a6e,#0284c7 55%,#7dd3fc)',
 too:'linear-gradient(135deg,#111827,#4b5563 55%,#d1d5db)',
 shutoku:'linear-gradient(135deg,#14532d,#f97316 60%,#fde68a)',
 yosen:'linear-gradient(135deg,#3b0764,#7c3aed 55%,#c4b5fd)',
 rakuzan:'linear-gradient(135deg,#450a0a,#b91c1c 50%,#fbbf24)',
 zone:'linear-gradient(135deg,#020617,#0891b2 45%,#a855f7 75%,#f43f5e)',
 sunset:'linear-gradient(135deg,#f97316,#ec4899 55%,#6366f1)',
 mint:'linear-gradient(135deg,#064e3b,#10b981 55%,#a7f3d0)'};
function bannerCss(v){if(typeof v==='string'&&v.startsWith('grad:')&&BANNERS[v.slice(5)])return'background:'+BANNERS[v.slice(5)];if(v&&!v.startsWith('grad:')&&/^https:\/\//i.test(v))return`background-image:url('${String(v).replace(/['"\\]/g,'')}')`;return''}
function safeLink(u){const s=String(u||'').trim();return /^https?:\/\//i.test(s)||s.startsWith('#/')?s:''}

