// The covers share one window and dissolve into each other as the page scrolls.
// Pointing at a name shows that shoot. With reduced motion the covers follow each other down the page.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const root = document.querySelector('.covers');
  const covers = [...root.querySelectorAll('.cover')];
  const names = [...root.querySelectorAll('.index a')];
  let on = -1, held = -1;

  const show = i => {
    if (i === on) return;
    covers.forEach((c, n) => { c.classList.toggle('was', n === on); c.classList.toggle('on', n === i); });
    names.forEach((a, n) => a.classList.toggle('on', n === i));
    on = i;
  };
  const read = () => {
    const at = Math.round(-root.getBoundingClientRect().top / innerHeight);
    show(held >= 0 ? held : Math.max(0, Math.min(covers.length - 1, at)));
  };
  covers.forEach(c => { c.querySelector('img').loading = 'eager'; });
  names.forEach((a, i) => {
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = i; read(); } });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { held = i; read(); } });
    for (const t of ['pointerleave', 'blur']) a.addEventListener(t, () => { held = -1; });
  });
  root.classList.add('dissolve');
  addEventListener('scroll', () => { held = -1; read(); }, { passive: true });
  addEventListener('resize', read);
  read();
}
