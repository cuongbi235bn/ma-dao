// Lớp mực bám theo điểm va chạm. Giữ trống tâm để vẫn thấy ngựa.
const layer = document.getElementById('comic')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const tones = {
  kick: '#ff386b', hammer: '#ff67b1', home: '#ffae16', rocket: '#ff7726',
  ice: '#48caff', banana: '#ffd321', dice2: '#ad77ff', bubble: '#41dfd9'
}
function rays(x, y, big) {
  const paths = ['', '', '']
  const w = innerWidth, h = innerHeight
  for (let i = 0; i < 76; i++) {
    // Nét tốc độ hướng từ bốn cạnh về ô đang diễn ra sự kiện.
    const side = i % 4, f = ((i >> 2) + Math.random()) / 19
    const a = side < 2 ? w * f : side === 2 ? 0 : w
    const b = side < 2 ? side * h : h * f
    const r = (big ? .22 : .12) + Math.random() ** 2 * (big ? .42 : .27)
    const width = 1 + Math.random() ** 3 * 10
    paths[i % 3] += `M${a | 0} ${b | 0} L${a + (side < 2 ? width : 0) | 0} ${b + (side >= 2 ? width : 0) | 0} L${a + (x - a) * r | 0} ${b + (y - b) * r | 0}Z`
  }
  return `<svg class="rays" viewBox="0 0 ${w} ${h}"><path fill="#fff" d="${paths[0]}"/><path fill="var(--ink)" d="${paths[1]}"/><path fill="var(--accent)" d="${paths[2]}"/></svg>`
}

const flash = `<svg class="flash" viewBox="-120 -120 240 240">
  ${Array.from({ length: 15 }, (_, i) => {
    const length = [103,65,85,55,93][i % 5]
    return `<g transform="rotate(${i * 24})"><path d="M-5 -25L0 -${length} 5 -38 2 -33 0 -51Z" fill="${i % 3 === 0 ? '#fff' : 'var(--accent)'}" stroke="#2d1f45" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M9 -32L17 -${length * .78} 12 -35Z" fill="#2d1f45"/></g>`
  }).join('')}
  </svg>`
const glints = `<svg class="glints" viewBox="0 0 250 150">
  <g stroke="#2d1f45" stroke-linejoin="round" stroke-width="3" fill="#ffe041">
    <path d="M35 22l5 14 13 5-13 4-5 15-5-15-14-4 14-5Z"/>
    <path d="M196 76l6 15 15 5-15 5-6 16-6-16-15-5 15-5Z"/>
    <path d="M187 28l3 8 9 3-9 4-3 9-3-9-8-4 8-3Z" fill="#fff"/>
  </g></svg>`

export function accent(kind, pt, color, portrait, icon) {
  if (document.hidden || reduced.matches || !pt.ok) return
  const big = kind === 'home' || kind === 'kick' || kind === 'hammer'
  const el = document.createElement('div')
  el.className = 'inkFx ' + kind
  el.style.setProperty('--accent', tones[kind])
  el.style.setProperty('--team', color)
  el.style.setProperty('--x', pt.x + 'px')
  el.style.setProperty('--y', pt.y + 'px')
  const edge = pt.x < innerWidth / 2 ? 'right' : 'left'
  el.innerHTML = rays(pt.x, pt.y, big) + flash +
    `<div class="cutin ${edge}"><div class="slash"></div>${portrait}${icon}${glints}</div>`
  layer.replaceChildren(el)
  setTimeout(() => el.remove(), 1100)
}
