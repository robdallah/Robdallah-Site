// ─── Where letters go ──────────────────────────────────────────────────────
const CONTACT = {
  email: 'rabdall2@gmail.com', // shown on the page; the button opens a ready-written email to it
  endpoint: '',                // e.g. a Formspree or Basin URL: the letter then sends straight from the page
};
// ───────────────────────────────────────────────────────────────────────────
{
  const form = document.getElementById('letter');
  const status = document.getElementById('form-status');
  const kept = document.getElementById('kept');
  const letter = document.querySelector('.letter');
  const send = form.querySelector('.send');
  const KEY = 'letter:' + location.pathname;
  const texts = [...form.querySelectorAll('input:not([name=website]), textarea')];
  const figures = [...document.querySelectorAll('.photos figure')];
  const picks = new Map(); // photo name → its figure
  const slugOf = f => f.querySelector('a.ph').getAttribute('href').replace(/^.*\/|\.webp$/g, '');

  if (CONTACT.email) {
    const line = document.getElementById('email-line');
    const a = document.createElement('a');
    a.href = 'mailto:' + CONTACT.email;
    a.textContent = CONTACT.email;
    line.append('Or write to ', a);
    line.hidden = false;
  }
  if (CONTACT.endpoint) send.textContent = 'Send the letter';

  // Photographs a visitor likes are tucked into the letter.
  const save = () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ text: Object.fromEntries(texts.map(t => [t.name, t.value])), picks: [...picks.keys()] }));
    } catch { /* storage unavailable: the letter still works */ }
  };
  const keep = (fig, on) => {
    const slug = slugOf(fig);
    if (on === picks.has(slug)) return;
    const b = fig.querySelector('.keep');
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'In your letter' : 'I like this one';
    if (on) {
      const li = document.createElement('li');
      const out = document.createElement('button');
      const img = document.createElement('img');
      out.type = 'button';
      out.setAttribute('aria-label', 'Take out: ' + fig.querySelector('a.ph').dataset.cap);
      img.src = `img/${slug}-s.webp`;
      img.alt = '';
      out.append(img);
      li.append(out);
      kept.append(li);
      out.addEventListener('click', () => keep(fig, false));
      picks.set(slug, li);
    } else {
      picks.get(slug).remove();
      picks.delete(slug);
    }
    document.getElementById('kept-line').hidden = !picks.size;
    save();
    fit();
  };
  figures.forEach(f => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'keep';
    b.textContent = 'I like this one';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => keep(f, b.getAttribute('aria-pressed') !== 'true'));
    f.append(b);
  });

  // On short screens the letter is taller than the window: let it scroll to its end before it sticks.
  const fit = () => { letter.style.top = Math.min(0, innerHeight - letter.offsetHeight) + 'px'; };
  new ResizeObserver(fit).observe(letter);
  addEventListener('resize', fit);

  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY) || '{}');
    texts.forEach(t => { if (draft.text?.[t.name]) t.value = draft.text[t.name]; });
    draft.picks?.forEach(s => { const f = figures.find(f => slugOf(f) === s); if (f) keep(f, true); });
  } catch { /* nothing saved */ }
  form.addEventListener('input', save);

  const compose = d => {
    const when = d.when ? ', ' + d.when : '', where = d.where ? ', ' + d.where : '';
    return [
      'Hi Rob,',
      `${form.dataset.ask}${when}${where}.`,
      d.more,
      picks.size && 'The ones I like: ' + [...picks.keys()].map(s => figures.find(f => slugOf(f) === s).querySelector('a.ph').dataset.cap).join('; ') + '.',
      `You can reach me at ${d.email}.`,
      `Thanks,\n${d.name}`,
    ].filter(Boolean).join('\n\n');
  };

  send.addEventListener('click', () => form.classList.add('tried'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    if (d.website) return; // hidden field, only bots fill it in
    const body = compose(d);
    if (CONTACT.endpoint) {
      send.disabled = true;
      status.textContent = 'Sending…';
      try {
        const r = await fetch(CONTACT.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name: d.name, email: d.email, subject: form.dataset.subject, message: body }),
        });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        form.classList.remove('tried');
        figures.forEach(f => keep(f, false));
        try { sessionStorage.removeItem(KEY); } catch {}
        status.textContent = `Sent. Thank you, ${d.name}.`;
      } catch {
        status.textContent = 'The letter did not go through. Your words are still here, so please try again.';
      }
      send.disabled = false;
      return;
    }
    location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(form.dataset.subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your email app should now open with the letter, ready to send. If it does not, copy it and send it to ${CONTACT.email}. `;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy';
    copy.textContent = 'Copy the letter';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(body); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copying is blocked here'; }
    });
    status.append(copy);
  });

  // The full-screen viewer can tuck a photograph into the letter too.
  window.letter = { has: s => picks.has(s), toggle: s => { const f = figures.find(f => slugOf(f) === s); if (f) keep(f, !picks.has(s)); } };
}
