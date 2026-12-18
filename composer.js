import { toolItems } from './pins.js';
// Leave the host input, script buttons and their event delegates in their original containers.
const bars = '#qr--bar,#qr-bar,#tt-custom-qr-strip,.qr--buttons';
const actions = '.qr--button,button,[role=button],.menu_button';
const reserved = '#nonQRFormItems,#chat_generation_status,#file_form,#dialogue_del_mes';
// Same break point as the host. Touch-first tablets can keep their narrow arrangement.
const mobile = '(max-width:1000px)';
const touchWide = '(pointer:coarse) and (hover:none)';

export function composer(signal, api) {
  const form = document.getElementById('send_form');
  const row = document.getElementById('nonQRFormItems');
  const input = document.getElementById('send_textarea');
  const left = document.getElementById('leftSendForm');
  const right = document.getElementById('rightSendForm');
  if (!form || !left || !right || !row || input?.parentElement !== row || row.parentElement !== form)
    return () => {};
  const media = matchMedia(mobile),
    touch = matchMedia(touchWide);
  let mode = 'native',
    running = false,
    frame = 0,
    count = 0;
  const marked = new Set();
  const button = document.createElement('button');
  button.id = 'tui-kit';
  button.type = 'button';
  button.innerHTML =
    '<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg><span aria-hidden="true"></span>';
  button.lastElementChild.remove();
  const manage = document.createElement('button'),
    more = document.createElement('button');
  manage.type = more.type = 'button';
  manage.id = 'tui-organize';
  more.id = 'tui-all-tools';
  manage.textContent = '管理';
  manage.onclick = () => api.open('pins');
  more.onclick = () => {
    form.toggleAttribute('data-tui-more');
    announce();
  };
  const ordered = new Set();
  function clearOrder() {
    for (const el of ordered) {
      el.style.removeProperty('--tui-order');
      delete el.dataset.tuiPinned;
    }
    ordered.clear();
  }
  let pins = '';
  let composing = false;
  input.addEventListener('compositionstart', () => (composing = true), { signal });
  input.addEventListener('compositionend', () => (composing = false), { signal });
  button.addEventListener(
    'mousedown',
    (e) => {
      if (composing) e.preventDefault();
    },
    { signal },
  );
  const opened = () => form.hasAttribute('data-tui-open');
  function announce() {
    const title = opened() ? '收起工具' : '展开聊天菜单、扩展与快捷工具';
    const all = form.hasAttribute('data-tui-more');
    more.hidden = !count;
    more.textContent = all ? '收起' : '全部 ' + count;
    more.setAttribute('aria-expanded', String(all));
    button.title = title;
    button.setAttribute('aria-label', title + (count ? '，' + count + ' 个快捷入口' : ''));
    button.setAttribute('aria-expanded', String(opened()));
  }
  function toggle(value) {
    if (!running) return;
    if (value === opened()) return;
    // Keep the end of a conversation anchored when revealing the shortcuts.
    const chat = document.getElementById('chat');
    const atBottom = chat && chat.scrollHeight - chat.clientHeight - chat.scrollTop < 3;
    form.toggleAttribute('data-tui-open', value);
    form.removeAttribute('data-tui-more');
    if (value) for (const shelf of marked) shelf.scrollTop = 0;
    if (atBottom) chat.scrollTop = chat.scrollHeight;
    announce();
  }
  // Some presets insert their own tracking button instead of using the QR API.
  // Only opt in a single, recognisable action. Never fold uploads, status panels or editors.
  function standalone(el) {
    if (
      el.matches(reserved + ',form,[role=status],[aria-live],dialog') ||
      el.querySelector('input,textarea,select,form,progress,[aria-live],[role=status],[contenteditable]')
    )
      return false;
    if (el.matches('.qr--button')) return true;
    const controls = el.querySelectorAll(actions);
    if (controls.length > 1) return false;
    if (controls.length === 1 && controls[0].matches('.qr--button') && el.childElementCount === 1)
      return true;
    return (
      (el.matches(actions) || controls.length === 1) &&
      /^生成追踪(?:\s*[·•]?\s*\d+)?$/.test(el.textContent.trim())
    );
  }
  function refresh() {
    frame = 0;
    if (!running) return;
    let primary = false;
    const next = new Set();
    const entries = new Set();
    for (const el of form.children) {
      if (el.matches(reserved)) continue;
      if (!el.matches(bars) && !standalone(el)) continue;
      const items = el.matches(actions) ? [el] : el.querySelectorAll(actions);
      const eligible = Array.from(items).filter(
        (n) =>
          n.id !== 'qr--popoutTrigger' &&
          !n.closest('[hidden],.displayNone,.qr--hidden') &&
          n.style.display !== 'none' &&
          !n.parentElement.closest('.qr--button'),
      );
      if (!eligible.length) continue;
      for (const n of eligible) entries.add(n);
      const kind = !primary && el.matches(bars) ? 'main' : 'extra';
      if (kind === 'main') primary = true;
      if (el.dataset.tuiShelf !== kind) el.dataset.tuiShelf = kind;
      next.add(el);
    }
    for (const old of marked) if (!next.has(old)) delete old.dataset.tuiShelf;
    marked.clear();
    for (const el of next) marked.add(el);
    count = entries.size;
    clearOrder();
    const order = api.get().pins;
    if (order.length)
      for (const { n, key } of toolItems()) {
        const i = order.indexOf(key);
        if (i < 0) continue;
        n.dataset.tuiPinned = '';
        n.style.setProperty('--tui-order', String(i - 40));
        ordered.add(n);
      }
    announce();
  }
  const queue = () => {
    if (!frame && running) frame = requestAnimationFrame(refresh);
  };
  const observer = new MutationObserver((records) => {
    if (records.some((r) => !row.contains(r.target) && !r.target.closest?.(reserved))) queue();
  });
  function stop() {
    running = false;
    observer.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    for (const el of marked) delete el.dataset.tuiShelf;
    marked.clear();
    button.remove();
    more.remove();
    manage.remove();
    clearOrder();
    form.removeAttribute('data-tui-more');
    delete form.dataset.tuiComposer;
    delete form.dataset.tuiOpen;
  }
  function sync() {
    if (mode === 'native') {
      if (running) stop();
      return;
    }
    if (!running) {
      running = true;
      row.prepend(button);
      row.append(manage, more);
      observer.observe(form, { childList: true, subtree: true, attributeFilter: ['hidden', 'class'] });
    }
    form.dataset.tuiComposer = mode;
    toggle(false);
    refresh();
  }
  // The host maps a bubbling swipe inside #sheld to a candidate response.
  // Only suppress its synthetic gesture for the tray. Never touch native events.
  for (const name of ['swiped-left', 'swiped-right']) {
    form.addEventListener(
      name,
      (e) => {
        if (running && e.target.closest?.('[data-tui-shelf],#tui-kit')) e.stopPropagation();
      },
      { signal, passive: true },
    );
  }
  button.onclick = () => {
    if (!composing) toggle(!opened());
  };
  const fold = () => {
    if (running && opened()) toggle(false);
  };
  for (const type of ['focus', 'click', 'input'])
    input.addEventListener(type, fold, { signal, passive: true });
  document.getElementById('chat')?.addEventListener('click', fold, { signal, passive: true });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && opened() && !document.querySelector('dialog[open]')) {
        fold();
        button.focus({ preventScroll: true });
      }
    },
    { signal },
  );
  let state;
  function update(s) {
    state = s;
    const narrow = media.matches || (s.wideComposer === 'auto' && touch.matches);
    const next = !s.chat
      ? 'native'
      : narrow
        ? s.composer
        : s.wideComposer === 'auto'
          ? 'native'
          : s.wideComposer;
    const updated = pins !== s.pins.join(',');
    pins = s.pins.join(',');
    if (updated && running && mode === next) {
      refresh();
      for (const shelf of marked) {
        shelf.scrollTop = 0;
        shelf.scrollLeft = 0;
      }
    }
    if (mode !== next) {
      mode = next;
      sync();
    }
  }
  const resize = () => {
    if (state) update(state);
  };
  for (const query of [media, touch]) query.addEventListener('change', resize, { signal });
  signal.addEventListener('abort', stop, { once: true });
  return update;
}
