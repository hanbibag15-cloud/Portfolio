(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;
  const flow = document.querySelector('.flow');
  const curve = flow?.querySelector('.continuous-curve');
  const path = curve?.querySelector('path');
  let frameId = null;
  let lastTime = null;
  let progress = 0;
  let target = 0;
  const clamp = n => Math.max(0, Math.min(1, n));
  // Time-based damping and a speed limit prevent wheel-scroll jumps.
  const smoothing = 0.32;
  const maxSpeed = 0.65;
  function readTarget() {
    if (!curve) return 0;
    const rect = curve.getBoundingClientRect();
    const height = window.innerHeight;
    if (rect.bottom <= height + 2) return 1;
    return clamp((height * .80 - rect.top) / Math.max(rect.height, 1));
  }
  function paintLine() {
    path.style.strokeDashoffset = String(1 - progress);
    curve.querySelectorAll('circle').forEach((dot, index) => {
      dot.style.opacity = String(clamp((progress - (index === 0 ? .12 : .94)) * 30));
    });
  }
  function drawLine(now) {
    frameId = null;
    if (reduced.matches || !path || !curve) { lastTime = null; return; }
    const dt = lastTime === null ? 1 / 60 : Math.min((now - lastTime) / 1000, .05);
    lastTime = now;
    const distance = target - progress;
    const eased = distance * (1 - Math.exp(-dt / smoothing));
    const step = Math.sign(distance) * Math.min(Math.abs(eased), maxSpeed * dt);
    progress = clamp(progress + step);
    if (Math.abs(target - progress) < .0003) progress = target;
    paintLine();
    if (progress !== target) frameId = requestAnimationFrame(drawLine);
    else lastTime = null;
  }
  function queueDraw() {
    if (reduced.matches || !path || !curve) return;
    target = readTarget();
    if (frameId === null) frameId = requestAnimationFrame(drawLine);
  }
  if (path) {
    path.setAttribute('pathLength', '1');
    path.style.strokeDasharray = '1 1';
    paintLine();
    queueDraw();
    window.addEventListener('scroll', queueDraw, { passive: true });
    window.addEventListener('resize', queueDraw, { passive: true });
    window.addEventListener('load', queueDraw, { once: true });
  }
  if (!('IntersectionObserver' in window)) return;
  const items = [
    ['#about-title', 'text'],
    ['.portrait', 'photo'],
    ['.identity', 'text'],
    ['.credentials .info', 'info'],
    ['.skills > h3', 'text'],
    ['.skills li', 'skill'],
    ['.ai', 'info'],
    ['#works-title', 'text'],
    ['.project-info', 'text'],
    ['.project .connector', 'connector'],
    ['.project .mockup', 'stack'],
    ['.contact .thanks', 'text'],
    ['.contact .contact-info', 'text']
  ];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('editorial-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .08 });
  items.forEach(([selector, type]) => {
    document.querySelectorAll(selector).forEach((el, index) => {
      el.classList.add('editorial-pending', 'editorial-' + type);
      el.style.setProperty('--reveal-delay', Math.min(index * 80, 160) + 'ms');
      if (type === 'skill') el.style.setProperty('--bar-delay', (100 + index * 120) + 'ms');
      observer.observe(el);
    });
  });
  // Restore content and the full line if the user enables reduced motion.
  reduced.addEventListener('change', event => {
    if (!event.matches) return;
    observer.disconnect();
    document.querySelectorAll('.editorial-pending').forEach(el => el.classList.remove('editorial-pending', 'editorial-visible'));
    window.removeEventListener('scroll', queueDraw);
    window.removeEventListener('resize', queueDraw);
    window.removeEventListener('load', queueDraw);
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    lastTime = null;
    if (path) { path.style.removeProperty('stroke-dasharray'); path.style.removeProperty('stroke-dashoffset'); }
    curve?.querySelectorAll('circle').forEach(dot => dot.style.removeProperty('opacity'));
  });
})();


// Gentle wheel inertia for the portfolio page.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let frame = null;
  let previousTime = null;
  let position = window.scrollY;
  let target = position;
  let lastWritten = position;
  const damping = .145;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const maxScroll = () => Math.max(0, (document.scrollingElement || document.documentElement).scrollHeight - window.innerHeight);

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    position = target = lastWritten = window.scrollY;
  }

  function tick(now) {
    frame = null;
    if (reduced.matches || !finePointer.matches) { stop(); return; }
    const dt = previousTime === null ? 1 / 60 : Math.min((now - previousTime) / 1000, .05);
    previousTime = now;
    target = clamp(target, 0, maxScroll());
    position = clamp(position + (target - position) * (1 - Math.exp(-dt / damping)), 0, maxScroll());
    const finished = Math.abs(target - position) < .5;
    if (finished) position = target;
    // Bypass CSS smooth scrolling: this loop provides its own easing.
    window.scrollTo({ top: position, behavior: 'instant' });
    lastWritten = window.scrollY;
    if (finished) stop();
    else frame = requestAnimationFrame(tick);
  }

  function nativeWheelTarget(node) {
    for (let el = node instanceof Element ? node : null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.matches('input, textarea, select, [contenteditable], iframe')) return true;
      const overflow = getComputedStyle(el).overflowY;
      if (/(auto|scroll|overlay)/.test(overflow) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }

  window.addEventListener('wheel', event => {
    if (reduced.matches || !finePointer.matches || event.defaultPrevented || !event.cancelable ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY ||
        nativeWheelTarget(event.target)) { stop(); return; }
    // Leave small high-precision trackpad gestures to native scrolling.
    if (event.deltaMode === 0 && Math.abs(event.deltaY) < 40 && frame === null) return;
    const max = maxScroll();
    if (max <= 0) { stop(); return; }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const delta = clamp(event.deltaY * unit, -window.innerHeight, window.innerHeight);
    if (frame === null) position = target = lastWritten = window.scrollY;
    // Respond immediately to a direction change without retaining old momentum.
    if (Math.sign(delta) !== Math.sign(target - position)) target = position;
    target = clamp(target + delta, Math.max(0, position - window.innerHeight), Math.min(max, position + window.innerHeight));
    event.preventDefault();
    if (frame === null) frame = requestAnimationFrame(tick);
  }, { passive: false });

  // Keep native keyboard, scrollbar, touch and programmatic navigation intact.
  window.addEventListener('scroll', () => {
    if (frame !== null && Math.abs(window.scrollY - lastWritten) > 2) stop();
  }, { passive: true });
  window.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('keydown', stop);
  window.addEventListener('resize', stop, { passive: true });
  window.addEventListener('pagehide', stop);
  reduced.addEventListener('change', stop);
  finePointer.addEventListener('change', stop);
})();
