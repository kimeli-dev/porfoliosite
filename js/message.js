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
  open.addEventListener('click', () => { box.showModal(); form.elements.name.focus(); });
  box.querySelector('.close').addEventListener('click', () => box.close());
  box.addEventListener('pointerdown', e => { if (e.target === box) box.close(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    window.open(chat + '?text=' + encodeURIComponent(`Hi, I’m ${d.name}.\n\n${d.message}`), '_blank', 'noopener');
    box.close();
  });
})();
