// ─── One night, told by scrolling ──────────────────────────────────────────
// Evening over the city, lanterns after dark, morning on the lake. The three scenes share
// one screen; how far you have scrolled sets the hour. Without JavaScript, or with reduced
// motion, they are simply three photographs one after another.
{
  const story = document.getElementById('story');
  const [city, lanterns, lake] = ['city', 'lanterns', 'lake'].map(id => document.getElementById(id));
  const top = document.querySelector('.top');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('year').textContent = new Date().getFullYear();

  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let sky, water;

  if (!still) story.classList.add('told');
  const show = (scene, o) => {
    scene.style.opacity = o;
    scene.style.visibility = o > .002 ? 'visible' : 'hidden';
  };
  const rows = document.getElementById('work');
  const tell = () => {
    top.classList.toggle('away', rows.getBoundingClientRect().top < innerHeight - 24);
    if (still) return;
    const p = (scrollY - story.offsetTop) / (story.offsetHeight - innerHeight);
    const toLanterns = step(.30, .38, p), toLake = step(.66, .74, p), dawn = step(.70, .84, p);
    sky?.night(step(.02, .27, p));
    sky?.wake(p < .39);
    water?.wake(p > .65 && p < 1.4);
    show(city, p < .39 ? 1 : 0);
    show(lanterns, toLanterns);
    lanterns.classList.toggle('lit', p > .335 && p < .655);
    show(lake, toLake);
    lake.style.filter = dawn < 1 ? `brightness(${.08 + .92 * dawn}) saturate(${.5 + .5 * dawn})` : '';
    city.style.pointerEvents = p < .34 ? '' : 'none';
    lanterns.style.pointerEvents = p < .70 ? '' : 'none';
    top.classList.toggle('light', p > .1 && p < .78);
  };
  tell();

  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; tell(); });
  }, { passive: true });
  addEventListener('resize', tell);

  startCity(city, still).then(s => { sky = s; tell(); }).catch(() => city.classList.remove('drawn'));
  startLake(lake, still).then(s => { water = s; tell(); }).catch(() => lake.classList.remove('drawn'));

  // The lanterns nearest the pointer burn a little brighter.
  lanterns.addEventListener('pointermove', e => {
    const b = lanterns.getBoundingClientRect();
    lanterns.style.setProperty('--x', e.clientX - b.left + 'px');
    lanterns.style.setProperty('--y', e.clientY - b.top + 'px');
  });

  // The rows open under a pointer; on touch screens the one in the middle of the screen opens.
  if (matchMedia('(hover: none)').matches) {
    const rows = [...document.querySelectorAll('.rows li')];
    const open = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('open', e.isIntersecting)), { rootMargin: '-50% 0px -49.9% 0px' });
    rows.forEach(r => open.observe(r));
  }
}
