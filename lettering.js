// Chữ vẽ nhiều lớp: hàng dưới là viền mực và thân nổi, hàng trên là màu men.
// Tách hai hàng để viền của chữ sau không đè lên mặt chữ trước.
const esc = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
export function lettering(text) {
  let i = 0
  const row = text.normalize('NFC').split(' ').map(word =>
    `<span class="w">${[...word].map(c => `<i style="--i:${i++}">${esc(c)}</i>`).join('')}</span>`).join(' ')
  return `<span class="sr">${esc(text)}</span><span class="ink" aria-hidden="true">${row}</span><span class="glaze" aria-hidden="true">${row}</span>`
}
/** Vẽ chữ vào phần tử. Chữ không đổi thì để yên, khỏi chạy lại chuyển động. */
export function letter(el, text) {
  if (el.dataset.t === text) return
  el.dataset.t = text
  el.classList.add('lt')
  el.innerHTML = lettering(text)
}

const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const counts = new WeakMap()
/** Số chạy dần tới giá trị mới. Gọi lại giữa chừng thì chạy tiếp từ số đang hiện. */
export function countTo(el, to, sign = '') {
  const from = parseInt(el.textContent) || 0, start = performance.now(), run = {}
  counts.set(el, run)
  if (still || document.hidden || from === to) { el.textContent = sign + to; return }
  requestAnimationFrame(function step(now) {
    if (counts.get(el) !== run) return
    const k = Math.min(1, Math.max(0, now - start) / 750)
    el.textContent = sign + Math.round(from + (to - from) * (1 - (1 - k) ** 3))
    if (k < 1) requestAnimationFrame(step)
  })
}
