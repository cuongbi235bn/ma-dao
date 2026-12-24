export const trackDash = e => e.x2 && e.p.length >= 4 && !e.kk.length && !e.sl && !e.g

export function animTime(e, film) {
  if (e.t === 'rl') return 1100
  if (e.t === 'mv') {
    const extra = film ? e.kk.length * 1010 + (e.g ? 855 : 0) + (e.sl ? 1245 : 0) + (trackDash(e) ? 580 : 0) : 0
    return 260 * e.p.length + 1500 * e.kk.length + (e.sl ? 800 : 0) + (e.fx || []).filter(f => f[0] === 'box').length * 700 + (e.g ? 800 : 0) + 300 + extra
  }
  if (e.t === 'it') {
    const camera = film ? 460 + 580 : 0
    if (e.c === 'hammer') return camera + 1500 + 200 * (e.o[2] - e.o[3]) + (film ? 335 : 0) + (e.o[4] ? 800 + (film ? 390 : 0) : 0)
    return camera + 800 + (e.c === 'rocket' && film ? 755 : 0)
  }
  return { no: 880, fz: 1100, s3: 1100, win: 1000 }[e.t] || 0
}
