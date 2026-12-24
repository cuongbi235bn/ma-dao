const modes = { tap: 'Bấm', cup: 'Lắc cốc', phone: 'Lắc điện thoại' }
const cup = `<svg viewBox="0 0 84 86" aria-hidden="true" stroke="#422439" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#ac2836" d="M13 20L20 72Q42 84 64 72L71 20Z"/>
  <path fill="#ef4934" stroke="none" d="M16 24L22 67Q35 73 53 68L59 24Z"/>
  <path stroke="#ff9670" d="M23 30L26 52"/>
  <path fill="#ffba32" d="M19 65Q42 75 65 65L64 73Q42 84 20 73Z"/>
  <path fill="#ffce47" d="M10 15V23C11 36 73 36 74 23V15Z"/>
  <ellipse cx="42" cy="15" rx="32" ry="10" fill="#ffed9b"/>
  <ellipse cx="42" cy="16" rx="25" ry="6" fill="#733343" stroke-width="2"/>
  <g transform="rotate(-13 43 49)" fill="#fff6dc"><rect x="30" y="36" width="26" height="26" rx="6"/>
    <path stroke-width="5" d="M37 43h.1M43 49h.1M49 55h.1"/></g>
  <path fill="none" d="M6 32l2 11M78 32l-2 11"/>
</svg>`

// Đòi hỏi hai lần đổi hướng trên cùng một trục để bỏ qua rung nhẹ và nhấc máy.
export function motionDetector() {
  let gravity, axis, sign, last = -Infinity, turns = 0
  const vector = a => a && [a.x, a.y, a.z].every(Number.isFinite) ? [a.x, a.y, a.z] : null
  return (event, now) => {
    let v = vector(event.acceleration)
    if (!v) {
      const raw = vector(event.accelerationIncludingGravity)
      if (!raw) return null
      gravity ??= raw.slice()
      v = raw.map((x, i) => x - gravity[i])
      v.forEach((x, i) => gravity[i] += .15 * x)
    }
    const peak = Math.max(...v.map(Math.abs))
    if (peak < 6) return 0
    if (now - last > 400) {
      axis = v.findIndex(x => Math.abs(x) === peak)
      turns = 0
    } else {
      if (Math.abs(v[axis]) < 5 || sign === Math.sign(v[axis]) || now - last < 35) return 0
      turns++
    }
    last = now
    sign = Math.sign(v[axis])
    return turns >= 2 ? Math.min(1, peak / 16) : 0
  }
}

export function rollControls({ refresh, toast, canRoll, shake, cancel, roll, clack }) {
  const groups = document.querySelectorAll('.rollModes')
  const supported = window.isSecureContext && !!window.DeviceMotionEvent
  if (window.claude?.use) { // artifact công khai không được cấp cảm biến
    delete modes.phone
    document.getElementById('hPhone').hidden = true
  }
  let authorized = supported && !DeviceMotionEvent.requestPermission
  let mode = 'tap', request = 0, detach
  try {
    const saved = localStorage.getItem('md3-roll')
    if (Object.hasOwn(modes, saved)) mode = saved
  } catch {}
  if (mode === 'phone' && !supported) mode = 'cup'

  function sync() {
    for (const group of groups) for (const btn of group.querySelectorAll('button'))
      btn.setAttribute('aria-pressed', btn.dataset.roll === mode)
  }
  async function choose(next) {
    const id = ++request
    detach?.()
    if (next === 'phone' && !authorized) {
      if (supported) {
        try {
          const result = await DeviceMotionEvent.requestPermission()
          if (id !== request) return
          authorized = result === 'granted'
        } catch { if (id !== request) return }
      }
      if (!authorized) {
        next = 'cup'
        toast(window.isSecureContext ? 'Không dùng được cảm biến. Hãy giữ và lắc cốc trên màn hình.' : 'Cần HTTPS để lắc điện thoại. Đã chuyển sang lắc cốc.')
      }
    }
    mode = next
    try { localStorage.setItem('md3-roll', mode) } catch {}
    sync()
    refresh()
  }
  for (const group of groups) {
    group.innerHTML = '<strong>Cách đổ xúc xắc</strong>' + Object.entries(modes).map(([key, label]) =>
      `<button type="button" data-roll="${key}">${label}</button>`).join('')
    group.onclick = e => { if (e.target.dataset.roll) choose(e.target.dataset.roll) }
  }
  sync()

  // Mỗi nút chỉ tồn tại trong một lượt. Hủy cả cảm biến và bộ hẹn giờ khi nút bị thay.
  return function attach(button, g) {
    detach?.()
    if (!button || mode === 'tap') return
    const phone = mode === 'phone', count = g.dd ? 2 : 1
    const hint = g.dd ? 'Đổ đôi' : g.x2 ? 'Đổ ×2' : phone ? 'Hoặc bấm' : 'Kéo qua lại'
    button.classList.add('cup')
    button.innerHTML = cup + '<b><span></span><small></small></b>'
    const title = button.querySelector('span'), sub = button.querySelector('small')
    const controller = new AbortController(), options = { signal: controller.signal }
    let grip, moving = false, timer, silent, noSignal = false, lastSound = -Infinity, detect
    const valid = () => button.isConnected && canRoll() && !controller.signal.aborted
    function reset() {
      clearTimeout(timer)
      if (moving) cancel()
      moving = false
      grip = null
      detect = motionDetector()
      button.classList.remove('moving', 'held')
      if (noSignal) {
        title.textContent = 'Bấm cốc'
        sub.textContent = 'Đổ nhanh'
      } else if (phone && !authorized) {
        title.textContent = 'Chạm bật'
        sub.textContent = 'Cảm biến'
      } else {
        title.textContent = phone ? 'Lắc máy' : 'Giữ và lắc'
        sub.textContent = hint
      }
    }
    reset()
    function finish() {
      if (!moving || !valid()) return reset()
      moving = false
      reset()
      roll()
    }
    function waitForStop() {
      clearTimeout(timer)
      timer = setTimeout(finish, grip ? 320 : 400)
    }
    function pulse(power) {
      if (!moving) {
        moving = true
        button.classList.add('moving')
        title.textContent = 'Đang lắc'
        sub.textContent = 'Dừng để đổ'
      }
      shake(g.tu, count, power)
      const now = performance.now()
      if (now - lastSound > 85) { clack(); lastSound = now }
      waitForStop()
    }
    detach = () => {
      controller.abort()
      clearTimeout(silent)
      reset()
      detach = null
    }
    addEventListener('blur', reset, options)
    document.addEventListener('visibilitychange', reset, options)
    document.addEventListener('keydown', e => { if (e.key === 'Escape') reset() }, options)
    document.addEventListener('pointerdown', e => { if (!button.contains(e.target)) reset() }, options)
    button.addEventListener('contextmenu', e => e.preventDefault(), options)
    button.addEventListener('click', e => {
      if (phone && !authorized) { e.stopPropagation(); choose('phone'); return }
      if (!phone && e.detail) {
        e.stopPropagation()
        toast('Giữ cốc, kéo qua lại rồi thả tay.')
      }
    }, options)
    if (phone) {
      if (!authorized) return
      silent = setTimeout(() => {
        noSignal = true
        reset()
      }, 2500)
      addEventListener('devicemotion', event => {
        if (!valid()) {
          if (moving) reset()
          detect = null
          return
        }
        detect ??= motionDetector()
        const power = detect(event, performance.now())
        if (power == null) return
        if (silent) {
          clearTimeout(silent)
          silent = null
          noSignal = false
          title.textContent = 'Lắc máy'
          sub.textContent = hint
        }
        if (power) pulse(power)
      }, options)
      return
    }
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary || !valid()) return
      button.setPointerCapture(e.pointerId)
      for (const prop of ['--dx', '--dy', '--tilt']) button.style.removeProperty(prop)
      grip = { id: e.pointerId, x: e.clientX, y: e.clientY }
      button.classList.add('held')
      title.textContent = 'Lắc cốc'
      sub.textContent = 'Kéo qua lại'
    }, options)
    button.addEventListener('pointermove', e => {
      if (grip?.id !== e.pointerId) return
      if (!valid()) return reset()
      const dx = e.clientX - grip.x, dy = e.clientY - grip.y
      const clamp = v => Math.min(1, Math.max(-1, v / 38))
      button.style.setProperty('--dx', 13 * clamp(dx) + 'px')
      button.style.setProperty('--dy', 9 * clamp(dy) - 5 + 'px')
      button.style.setProperty('--tilt', 21 * clamp(dx) + 'deg')
      if (!grip.axis) {
        if (Math.hypot(dx, dy) < 14) return
        grip.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
        grip.peak = grip.axis === 'x' ? dx : dy
        grip.sign = Math.sign(grip.peak)
      }
      const pos = grip.axis === 'x' ? dx : dy
      const back = (grip.peak - pos) * grip.sign
      if (moving && Math.abs(pos - grip.last) >= 4) {
        grip.last = pos
        waitForStop()
      }
      if (back < 0) {
        grip.peak = pos
      } else if (back >= 12) {
        grip.sign *= -1
        grip.peak = pos
        grip.last = pos
        pulse(Math.min(1, back / 36))
      }
    }, options)
    button.addEventListener('pointerup', e => { if (grip?.id === e.pointerId) finish() }, options)
    for (const name of ['pointercancel', 'lostpointercapture'])
      button.addEventListener(name, e => { if (grip?.id === e.pointerId) reset() }, options)
  }
}
