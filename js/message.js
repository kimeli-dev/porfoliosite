/* The message form behind the envelope in the contact section.
   The visitor types here, then WhatsApp opens with the message ready to send. */
(function () {
  const C = window.PORTFOLIO, M = C.message, open = document.querySelector('.contact .message');
  const chat = C.links.find(l => /wa\.me/.test(l.url))?.url;
  if (!M || !open || !chat) return;

  const box = document.createElement('dialog');
  box.className = 'letter'; box.setAttribute('aria-labelledby', 'letter-title');
  box.innerHTML = `
    <form>
      <div class="top"><h2 id="letter-title"></h2><button class="close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
      <label>Your name<input name="name" autocomplete="name" maxlength="100" required></label>
      <label>Message<textarea name="message" rows="5" maxlength="3000" required></textarea></label>
      <button class="send" type="submit">Continue in WhatsApp</button>
    </form>`;
  document.body.append(box);

  const form = box.querySelector('form');
  box.querySelector('h2').textContent = M.title || 'Send me a message';
  // On a phone the form shows whole first; the keyboard comes when a box is tapped.
  const touch = matchMedia('(pointer: coarse)').matches; box.tabIndex = -1;
  const root = document.documentElement; root.classList.toggle('hand', touch);
  open.addEventListener('click', () => { box.showModal(); root.classList.add('writing'); (touch ? box : form.elements.name).focus(); place(); });
  // The keyboard covers the page without making it smaller, so the form moves up into the part that can still be seen.
  const view = window.visualViewport, place = () => {
    const typing = box.open && view && view.scale < 1.05 && view.height < document.documentElement.clientHeight - 120;
    box.style.maxHeight = typing ? view.height - 16 + 'px' : ''; box.style.margin = typing ? '0 auto' : ''; box.style.bottom = typing ? 'auto' : '';
    const area = form.elements.message; area.style.height = ''; // a smaller box to write in, when that keeps the button in sight
    if (typing && box.scrollHeight > box.clientHeight) area.style.height = Math.max(44, area.offsetHeight - (box.scrollHeight - box.clientHeight)) + 'px';
    box.style.top = typing ? view.offsetTop + Math.max(8, (view.height - box.offsetHeight) / 2) + 'px' : '';
    if (typing && form.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' });
  };
  for (const type of ['resize', 'scroll']) view?.addEventListener(type, place);
  box.addEventListener('close', () => { root.classList.remove('writing'); place(); });
  // The page behind doesn't scroll along
  box.addEventListener('wheel', e => { const a = e.target.closest('textarea'); if (box.scrollHeight <= box.clientHeight && !(a && a.scrollHeight > a.clientHeight)) e.preventDefault(); }, { passive: false });
  box.querySelector('.close').addEventListener('click', () => box.close());
  if (!touch) box.addEventListener('pointerdown', e => { if (e.target === box) box.close(); }); // a thumb beside the form would lose what was written
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    window.open(chat + '?text=' + encodeURIComponent(`Hi, I’m ${d.name}.\n\n${d.message}`), '_blank', 'noopener');
    box.close();
  });
})();
