(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;
  const flow = document.querySelector('.flow');
  const curve = flow?.querySelector('.continuous-curve');
  const path = curve?.querySelector('path');
  let scheduled = false;
  let progress = 0;
  const clamp = n => Math.max(0, Math.min(1, n));
  function drawLine() {
    scheduled = false;
    if (!path || !curve) return;
    const rect = curve.getBoundingClientRect();
    // Draw to the current reading position, retaining a continuous path.
    const target = clamp((window.innerHeight * .80 - rect.top) / Math.max(rect.height, 1));
    progress = target;
    path.style.strokeDashoffset = String(1 - progress);
    curve.querySelectorAll('circle').forEach((dot, index) => {
      dot.style.opacity = String(clamp((progress - (index === 0 ? .12 : .94)) * 30));
    });
  }
  function queueDraw() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(drawLine);
    }
  }
  if (path) {
    path.setAttribute('pathLength', '1');
    path.style.strokeDasharray = '1 1';
    drawLine();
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
    if (path) { path.style.removeProperty('stroke-dasharray'); path.style.removeProperty('stroke-dashoffset'); }
    curve?.querySelectorAll('circle').forEach(dot => dot.style.removeProperty('opacity'));
  });
})();
