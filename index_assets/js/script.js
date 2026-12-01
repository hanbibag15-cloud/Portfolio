(() => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const groups = [
    ['.about .profile', '.about .credentials', '.about .capabilities'],
    ['#works-title'],
    ['.website .project-info', '.website .mockup'],
    ['.detail .project-info', '.detail .mockup'],
    ['.contact .thanks', '.contact .contact-info']
  ];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('motion-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.1 });
  for (const group of groups) {
    group.forEach((selector, index) => {
      const el = document.querySelector(selector);
      if (!el) return;
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.style.setProperty('--motion-delay', Math.min(index * 90, 180) + 'ms');
      el.classList.add('motion-pending');
      observer.observe(el);
    });
  }
})();
