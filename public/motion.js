/* ============ Apna Mistri — motion helpers (ripple + auth glow) ============ */
(function () {
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Ripple ink on buttons and tappable cards (delegated, works for new DOM after every render)
  document.addEventListener('pointerdown', (e) => {
    if (reduceMotion() || (e.button !== undefined && e.button !== 0)) return;
    const host = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!host || host.disabled) return;
    const rect = host.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) return;
    const size = Math.max(rect.width, rect.height) * 2.1;
    const ink = document.createElement('span');
    ink.className = 'm-ripple';
    ink.style.width = size + 'px';
    ink.style.height = size + 'px';
    ink.style.left = (e.clientX - rect.left - size / 2) + 'px';
    ink.style.top = (e.clientY - rect.top - size / 2) + 'px';
    host.appendChild(ink);
    const clean = () => { if (ink.parentNode) ink.parentNode.removeChild(ink); };
    ink.addEventListener('animationend', clean);
    setTimeout(clean, 750);
  }, true);

  // Soft light follows the pointer on the login hero
  document.addEventListener('pointermove', (e) => {
    if (reduceMotion()) return;
    const hero = e.target && e.target.closest ? e.target.closest('.auth-hero') : null;
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    if (!r.width || !r.height) return;
    hero.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
    hero.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
  }, { passive: true });
})();
