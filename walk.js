// A shoot is walked sideways: the wheel, a trackpad, the arrow keys or the scrollbar all move along it.
{
  const walk = document.getElementById('walk');
  const wide = matchMedia('(min-width: 861px) and (min-aspect-ratio: 1/1)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let goal = 0, frame = 0;
  const end = () => walk.scrollWidth - walk.clientWidth;
  const step = () => {
    const d = goal - walk.scrollLeft;
    if (Math.abs(d) < 1.5) { walk.scrollLeft = goal; frame = 0; return; }
    walk.scrollLeft += d * .16 + Math.sign(d) * .5;
    frame = requestAnimationFrame(step);
  };
  const go = x => {
    goal = Math.max(0, Math.min(end(), x));
    if (still.matches) walk.scrollLeft = goal;
    else frame ||= requestAnimationFrame(step);
  };
  const busy = () => !wide.matches || document.querySelector('dialog[open]');

  addEventListener('wheel', e => {
    if (busy() || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    go((frame ? goal : walk.scrollLeft) + e.deltaY * unit * 1.4);
  }, { passive: false });
  walk.addEventListener('pointerdown', () => { cancelAnimationFrame(frame); frame = 0; });

  // Arrow keys bring the next photograph to the middle of the window.
  addEventListener('keydown', e => {
    if (busy() || e.metaKey || e.ctrlKey || e.altKey) return;
    const way = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(end());
    else if (way) {
      const from = frame ? goal : walk.scrollLeft, base = walk.getBoundingClientRect().left - walk.scrollLeft;
      const stops = [...walk.children].map(c => { const b = c.getBoundingClientRect(); return Math.max(0, Math.min(end(), b.left - base + b.width / 2 - walk.clientWidth / 2)); });
      const to = way > 0 ? stops.find(s => s > from + 4) : stops.findLast(s => s < from - 4);
      go(to ?? (way > 0 ? end() : 0));
    } else return;
    e.preventDefault();
  });

  // The next shoot's photograph grows into its page.
  walk.querySelector('.next').addEventListener('click', e => {
    walk.querySelector('.opening img').style.viewTransitionName = 'none';
    e.currentTarget.querySelector('img').style.viewTransitionName = 'cover';
  });
}
