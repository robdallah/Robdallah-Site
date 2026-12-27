// Full-screen viewer. Every <a class="ph"> on the page joins one sequence.
// Without JavaScript the same links simply open the photograph.
{
  const links = [...document.querySelectorAll('a.ph')];
  const box = document.createElement('dialog');
  box.className = 'viewer';
  box.autofocus = true;
  box.setAttribute('aria-label', 'Photograph viewer');
  box.innerHTML = `
    <img alt="">
    <p class="v-cap" aria-live="polite"></p>
    <button class="v-prev" aria-label="Previous photograph"></button>
    <button class="v-next" aria-label="Next photograph"></button>
    <button class="v-ask"></button>
    <button class="v-close">Close</button>`;
  document.body.append(box);
  const img = box.querySelector('img');
  const cap = box.querySelector('.v-cap');
  const ask = box.querySelector('.v-ask');
  let at = 0;
  if (!window.letter) ask.remove(); // only a page with a letter can keep photographs

  const slug = () => links[at].getAttribute('href').replace(/^.*\/|\.webp$/g, '');
  const label = () => { ask.textContent = window.letter?.has(slug()) ? 'In your letter' : 'I like this one'; };
  ask.onclick = () => { window.letter?.toggle(slug()); label(); };

  const show = i => {
    at = (i + links.length) % links.length;
    const a = links[at];
    const thumb = a.querySelector('img');
    const ground = a.closest('[data-ground]');
    if (ground) {
      const s = getComputedStyle(ground);
      box.style.setProperty('--v-bg', ground.dataset.ground || s.backgroundColor);
      box.style.setProperty('--v-ink', s.color);
    }
    img.src = a.href;
    img.alt = thumb.alt;
    cap.textContent = a.dataset.cap || '';
    label();
    new Image().src = links[(at + 1) % links.length].href;
  };

  window.openPhoto = slug => {
    const i = links.findIndex(a => a.getAttribute('href').endsWith('/' + slug + '.webp'));
    if (i < 0) return;
    show(i);
    if (!box.open) box.showModal();
  };

  links.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    box.showModal();
  }));
  box.querySelector('.v-prev').onclick = () => show(at - 1);
  box.querySelector('.v-next').onclick = () => show(at + 1);
  box.querySelector('.v-close').onclick = () => box.close();
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
  });
  let x0 = null;
  box.addEventListener('pointerdown', e => { x0 = e.clientX; });
  box.addEventListener('pointerup', e => {
    if (x0 !== null && e.pointerType !== 'mouse' && Math.abs(e.clientX - x0) > 50) show(at + (e.clientX < x0 ? 1 : -1));
    x0 = null;
  });
  box.addEventListener('close', () => links[at].focus({ preventScroll: false }));
}
