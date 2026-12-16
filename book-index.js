// A short index line drawn only from the visible editor's native field hints.
// No API reads, repeated list scans, hidden entry content or stored world data.
export function bookIndex(signal) {
  const list = document.querySelector('#world_popup_entries_list');
  if (!list) return () => {};
  let observer;
  const field = '.WIEntryTitleAndStatus textarea[name=comment]';
  function label(input) {
    if (!input) return;
    const host = input.parentElement;
    const keys = input.placeholder.trim();
    // Empty titles already show their keyword list in the native placeholder.
    if (
      !input.value.trim() ||
      !keys ||
      keys === input.value.trim() ||
      /^(Entry Title\/Memo|条目标题.*|条目名称.*)$/i.test(keys)
    ) {
      delete host.dataset.tuiIndex;
      return;
    }
    host.dataset.tuiIndex = keys.slice(0, 95);
  }
  const update = (e) => {
    if (e.target.matches(field)) label(e.target);
  };
  function clear() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
    list.removeEventListener('input', update);
    for (const el of list.querySelectorAll('[data-tui-index]')) delete el.dataset.tuiIndex;
  }
  signal.addEventListener('abort', clear, { once: true });
  return (s) => {
    if (!s.world || !s.simple || s.speed === 'reduced' || s.density === 'tight') return clear();
    if (observer) return;
    list.querySelectorAll(field).forEach(label);
    observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'attributes' && r.target.matches(field)) label(r.target);
        if (r.target === list) for (const row of r.addedNodes) label(row.querySelector?.(field));
      }
    });
    observer.observe(list, { subtree: true, childList: true, attributeFilter: ['placeholder'] });
    list.addEventListener('input', update);
  };
}
