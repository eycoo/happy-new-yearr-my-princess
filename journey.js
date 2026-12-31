(() => {
  const courier = document.querySelector('.courier');
  const sections = story.querySelectorAll('section');
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  });
  story.querySelectorAll('section, .plans label, .forever h2').forEach(item => entrances.observe(item));

  const stops = [];
  let width;

  function fly() {
    const scroll = Math.max(0, window.scrollY);
    let a = stops[0];
    let b = a;
    for (const stop of stops) {
      b = stop;
      if (b.scroll >= scroll) break;
      a = b;
    }
    const t = a === b ? 0 : (scroll - a.scroll) / (b.scroll - a.scroll);
    const curve = (1 - Math.cos(t * Math.PI)) / 2;
    const x = a.x + (b.x - a.x) * curve;
    const y = a.y + (b.y - a.y) * t;
    const tilt = a.tilt + (b.tilt - a.tilt) * curve;
    const scale = (a.size + (b.size - a.size) * curve) / width;
    courier.style.setProperty('--flight', `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${scale})`);
  }

  function route() {
    const w = document.documentElement.clientWidth;
    const h = window.innerHeight;
    width = courier.offsetWidth;
    const size = Math.min(108, Math.max(42, w * .076));
    const edge = w - Math.max(size / 2 + 4, (w - 1050) / 4);
    stops.length = 0;
    stops.push({ scroll: 0, x: edge, y: h * .56, tilt: -10, size });

    const end = story.offsetHeight - h;
    if (!reduced.matches && end > 0) {
      const last = sections[sections.length - 1];
      const landing = parseFloat(getComputedStyle(last).paddingBottom) / 2;
      const approach = Math.max(end / 2, end - landing);
      for (let i = 1; i < sections.length; i++) {
        const before = sections[i - 1];
        const after = sections[i];
        // Keep the envelope level with the gap while it leaves the margin.
        const gap = (before.offsetTop + before.offsetHeight + after.offsetTop) / 2;
        const center = gap - h / 2;
        const span = Math.min(h * .24, before.offsetHeight * .4, after.offsetHeight * .4,
          center / 2, (approach - center) / 2);
        if (span < 32) continue;
        stops.push(
          { scroll: center - span, x: edge, y: h / 2 + span, tilt: -13, size },
          { scroll: center, x: w * (i % 2 ? .48 : .62), y: h / 2, tilt: 0, size: Math.min(116, size * 1.8) },
          { scroll: center + span, x: edge, y: h / 2 - span, tilt: 13, size }
        );
      }
      stops.push(
        { scroll: approach, x: edge, y: h - landing, tilt: -12, size },
        { scroll: end, x: w / 2, y: h - landing, tilt: -5, size: Math.min(136, w * .27) }
      );
    }
    fly();
  }

  function updateMotion() {
    if (reduced.matches) window.removeEventListener('scroll', fly);
    else window.addEventListener('scroll', fly);
    route();
  }
  new ResizeObserver(route).observe(story);
  window.addEventListener('resize', route);
  reduced.addEventListener('change', updateMotion);
  updateMotion();
})();
