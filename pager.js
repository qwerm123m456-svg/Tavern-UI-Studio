// Page through the live viewport, not a copy of user HTML. No listener on a
// model generation path. Only ordinary paragraphs opt into the paging gesture.
export function pager(strip, open, signal) {
  const chat = document.getElementById('chat'),
    root = document.documentElement;
  const center = strip.querySelector('span');
  center.innerHTML =
    '<button type="button" aria-label="上一屏">↑</button><button type="button" aria-label="净读设置">Aa</button><button type="button" aria-label="下一屏">↓</button>';
  const [prev, prefs, next] = center.children;
  prev.onclick = () => step(-1);
  prefs.onclick = open;
  next.onclick = () => step(1);
  let mode = 'scroll',
    start = null,
    watch;
  function step(dir) {
    if (!chat || !strip.isConnected || document.querySelector('dialog[open]')) return;
    const style = getComputedStyle(root);
    const overlap =
      Math.ceil(
        parseFloat(style.getPropertyValue('--tui-size')) * parseFloat(style.getPropertyValue('--tui-line')),
      ) + 8;
    chat.scrollBy({ top: dir * Math.max(48, chat.clientHeight - overlap), behavior: 'instant' });
  }
  function clear() {
    watch?.abort();
    watch = null;
    start = null;
    root.removeAttribute('data-tui-paging');
  }
  signal.addEventListener('abort', clear, { once: true });
  return (nextMode) => {
    if (nextMode === mode && watch && strip.isConnected) return;
    clear();
    mode = nextMode;
    const x = mode === 'horizontal';
    prev.textContent = x ? '‹' : '↑';
    next.textContent = x ? '›' : '↓';
    if (!chat || !strip.isConnected) return;
    watch = new AbortController();
    const opts = { signal: watch.signal, passive: true };
    root.dataset.tuiPaging = mode;
    // Swiped-events normally bubbles to document, triggering a new candidate.
    for (const event of ['swiped-left', 'swiped-right'])
      chat.addEventListener(event, (e) => e.stopPropagation(), opts);
    if (mode === 'scroll') return;
    const matches =
      '#chat>.mes>.mes_block>.mes_text>p:not([class]),#chat>.mes>.mes_block>.mes_text>blockquote:not([class])';
    chat.addEventListener(
      'touchstart',
      (e) => {
        const el = e.target,
          pt = e.touches[0];
        start =
          e.touches.length === 1 &&
          el.closest(matches) &&
          !el.closest('a,button,input,select,textarea,[contenteditable],[role=button],code,pre,[tabindex]')
            ? { x: pt.clientX, y: pt.clientY, t: performance.now() }
            : null;
      },
      opts,
    );
    chat.addEventListener('touchcancel', () => (start = null), opts);
    chat.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 1) start = null;
        if (!start || x || !e.cancelable) return;
        if (Math.abs(e.touches[0].clientY - start.y) > 5 && window.getSelection()?.isCollapsed)
          e.preventDefault();
      },
      { signal: watch.signal, passive: false },
    );
    chat.addEventListener(
      'touchend',
      (e) => {
        const from = start;
        start = null;
        if (
          !from ||
          e.touches.length ||
          performance.now() - from.t > 680 ||
          !window.getSelection()?.isCollapsed
        )
          return;
        const pt = e.changedTouches[0],
          dx = from.x - pt.clientX,
          dy = from.y - pt.clientY;
        const primary = x ? dx : dy,
          secondary = x ? dy : dx;
        if (Math.abs(primary) > Math.max(44, Math.abs(secondary) * 1.45)) step(Math.sign(primary));
      },
      opts,
    );
  };
}
