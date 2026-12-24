// Nét mặt dùng chung cho lớp vẽ trên mô hình và chân dung trong truyện.
import { SEAT } from './rules.js'

const ink = '#351e36', cream = '#fff0cd', paper = '#fffdf1'
function pens(x) {
  x.lineCap = x.lineJoin = 'round'
  function draw(path, fill, width, stroke = ink) {
    if (fill) { x.fillStyle = fill; x.fill(path) }
    if (width) { x.strokeStyle = stroke; x.lineWidth = width; x.stroke(path) }
  }
  const line = (d, w, c) => draw(new Path2D(d), null, w, c)
  const shape = (d, c, w = 0) => draw(new Path2D(d), c, w)
  function oval(a, b, rx, ry, c, width, angle = 0) {
    const p = new Path2D()
    p.ellipse(a, b, rx, ry, angle, 0, Math.PI * 2)
    draw(p, c, width)
  }
  return { line, shape, oval }
}

function eyes(x, s, pose) {
  const { line, shape, oval } = pens(x)
  const mad = pose === 'kick' || pose === 'run', alarm = pose === 'panic'
  const joy = pose === 'happy', spin = pose === 'dizzy'
  for (const side of [-1, 1]) {
    x.save()
    x.translate(50 + side * 18, 51)
    x.scale(side, 1)
    oval(9, 11, 7, 3.8, s === 0 ? '#e02960' : '#ff826f', 0, -.2)
    line('M6 10l-1 3M11 9l-1 3', 1.2, '#ffd0ab')
    if (pose === 'bonked') {
      if (side < 0) line('M-8 -7L7 7M7 -7L-8 7', 4.6)
      else shape('M0 -13L4 -5L13 -4L6 2L8 11L0 7L-8 11L-6 2L-13 -4L-4 -5Z', '#ffda32', 2.7)
    } else if (pose === 'skid') {
      oval(0, 0, 11, 12, paper, 2.7)
      oval(-4, side * 4, 2.8, 3.6, ink)
      line('M-9 -13q7 -7 15 -3', 2.8)
    } else if (pose === 'blast') {
      line('M9 -8L-7 0L9 6', 4.8)
      line('M11 -3l7 -3M12 2l7 1', 2.1)
    } else if (pose === 'hit' || spin) {
      if (spin) {
        oval(0, 0, 11, 11, paper, 2)
        line('M1 0q-1-4-4 0t4 5q7 0 6-6t-10-7q-7 2-6 9', 2.7)
      } else line('M-7 -7L7 7M7 -7L-7 7', 5)
    } else if (pose === 'blink' || joy || (s === 0 && side === 1 && pose === 'kick')) {
      line(joy ? 'M-8 2Q-1 -13 8 2' : 'M-8 0Q1 4 8 -2', 4.5)
    } else if (s === 3 && !mad && !alarm && pose !== 'ready') {
      line('M-8 1q8 3 16 -1', 4)
      line('M-5 -7l11 -2', 2.4)
    } else {
      const r = alarm ? 11 : s === 2 ? 10 : 8.6
      oval(0, 0, r, r + 1, paper, 2.6)
      const a = alarm ? 2.4 : s === 2 ? 7.6 : 5.9
      oval(-1, alarm ? 1 : 0, a, a * 1.19, ink)
      if (!alarm) {
        oval(-3, -3.4, 2.5, 2.5, paper)
        oval(2, 3.5, 1.6, 1.3, '#ffc260')
      }
      if (mad || (s === 1 && !alarm)) {
        shape('M-10 -3L10 -10L5 -14L-6 -13Z', SEAT[s].c)
        line('M-10 -3L10 -10', 4)
      } else if (alarm) line('M-8 -13q6 -6 13 -2', 2.4)
      else if (s === 0) line('M7 -5l5 -4M8 -2l6 -1', 2.5)
    }
    x.restore()
  }
  if (alarm || pose === 'skid') {
    shape('M84 31Q69 48 82 49Q93 49 84 31Z', '#8aeaff', 2)
    line('M83 39l-2 5', 2, paper)
  }
}
function nose(x, s, pose) {
  const { line, shape, oval } = pens(x)
  for (const f of [-1,1]) oval(50 + f * 9, 73, 2.4, 2.9, '#683344', 0, -f * .55)
  if (pose === 'blast') {
    shape('M35 81Q50 76 65 81L63 87Q50 84 37 87Z', paper, 2.5)
    line('M44 80v5M51 80v4M58 80v5', 1.4)
  } else if (pose === 'skid') {
    oval(50, 83, 9, 7.5, ink)
    oval(50, 86, 5.6, 3, '#ff7880')
  } else if (pose === 'panic' || pose === 'dizzy' || s === 2 && pose === 'idle') {
    const r = pose === 'panic' ? 6 : 3.7
    oval(50, 83, r, r * .89, ink)
    oval(50, 85, r * .58, r * .34, '#ff7270')
  } else if (pose === 'hit' || pose === 'bonked') {
    line('M40 83l5 -3 5 4 5 -4 5 3', 2.8)
    shape('M51 84q1 11 7 6q3 -3 -1 -8Z', '#ff7880', 1.8)
  } else if (pose === 'happy' || pose === 'kick' || s === 0 && pose === 'run') {
    shape('M39 79q10 4 22 -1q-1 11 -11 11q-7 0 -11 -10Z', ink, 2)
    shape('M44 85q6 -4 12 0q-5 6 -12 0', '#ff7286')
    shape('M42 80q9 2 16 -1l-1 3q-9 2 -14 0Z', paper)
  } else line(s === 1 ? 'M43 83Q54 88 61 79' : s === 3 ? 'M42 82q4 5 8 0q4 5 8 0' : 'M43 81q6 7 14 0', 2.7)
}

// Mắt và mõm được vẽ trên hai bề mặt cong riêng.
export function paintFeatures(x, s, pose, muzzle) {
  if (muzzle) nose(x, s, pose)
  else eyes(x, s, pose)
}
const portraits = new Map()
function portrait(s, pose) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 320
  const x = cv.getContext('2d'), { line, shape, oval } = pens(x)
  x.scale(3.2, 3.2)
  const { c, m } = SEAT[s]
  for (const f of [-1, 1]) {
    x.save(); x.translate(50, 0); x.scale(f, 1)
    shape('M17 28Q26 10 37 9Q42 20 31 39Z', c, 4)
    shape('M25 27Q31 17 35 15L31 30Z', '#ffaf93')
    x.restore()
  }
  shape('M12 55Q10 20 50 21Q90 20 88 55Q91 84 50 88Q9 84 12 55Z', c, 4)
  shape('M15 60Q22 77 50 77Q78 77 85 60Q83 85 50 86Q17 85 15 60', '#58203344')
  shape('M50 30L56 39L50 53L44 39Z', cream)
  shape('M22 35Q21 21 44 21L36 13Q55 10 63 21L69 19Q78 24 73 36L59 29L62 38L44 30Q34 40 22 40L30 30Z', m, 3)
  line('M32 27q10 -5 16 -4', 3, '#ffffff70')
  oval(50, 76, 25, 16, cream, 3.5)
  eyes(x, s, pose)
  nose(x, s, pose)
  if (s === 0) {
    shape('M66 21Q75 6 86 8L82 30L65 26L50 35L49 14Z', '#ffd248', 3)
    oval(66, 23, 5, 6, '#ff8836', 2.5)
  } else if (s === 1) {
    shape('M18 31C21 0 68 -4 77 24Q54 18 18 31Z', '#ff7735', 4)
    line('M50 6q11 4 13 16', 2, '#ffe08c')
    shape('M43 25Q83 15 94 25Q85 36 43 30Z', '#ffb33e', 3)
    line('M30 20l8 -5', 3, paper)
  } else if (s === 2) {
    line('M52 22Q51 14 47 9', 4)
    shape('M49 13Q31 20 28 5Q42 1 49 13Q56 -1 72 5Q64 20 49 13Z', '#8ae84c', 3)
    oval(66, 25, 5, 4, '#ffe15c', 2)
  } else {
    shape('M5 33L49 4L95 30Q83 38 5 33Z', '#ffdc8c', 4)
    line('M29 29L48 8L68 28M15 28Q46 31 85 26', 2, '#b86031')
    line('M24 32L76 31', 3, '#e94b36')
  }
  return cv.toDataURL()
}
export function avatar(s, action = 'idle') {
  const pose = ({ home:'happy', hammer:'kick', rocket:'run', ice:'panic', banana:'panic', dice2:'ready', bubble:'happy' })[action] || action
  const id = s + ':' + pose
  if (!portraits.has(id)) portraits.set(id, portrait(s, pose))
  return `<img class="av" alt="" draggable="false" src="${portraits.get(id)}">`
}
