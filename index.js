import { holdPosition, resolveFormat } from './editions.js';
import { areas, config, tokens } from './design.js';
import { history, unfix } from './diagnostics.js';
import { shortcuts } from './shortcuts.js';
import { studio } from './studio.js';

const key = 'tavernUiStudio',
  photoKey = 'tui.photo.v1',
  html = document.documentElement;
const ctx = globalThis.SillyTavern?.getContext?.();
if (ctx?.extensionSettings && !document.getElementById('tui-launch')) boot();
function boot() {
  const host = document.querySelector('#extensions_settings');
  if (!host) return;
  const launcher = document.createElement('button');
  launcher.id = 'tui-launch';
  launcher.type = 'button';
  launcher.className = 'menu_button menu_button_icon';
  launcher.style.cssText = 'min-height:44px;width:100%;margin-block:6px;cursor:pointer';
  host.prepend(launcher);
  const logs = history(ctx),
    dark = matchMedia('(prefers-color-scheme: dark)'),
    media = matchMedia('(prefers-reduced-motion: reduce)');
  const urls = [],
    props = new Set(),
    data = new Set();
  let studioTab = 'home',
    returnTo = null,
    previous = null,
    lastGroup = '',
    lastAt = 0,
    firstSave = true;
  const original = ctx.extensionSettings[key];
  const legacy = original && [0, 1].includes(original.version) ? JSON.stringify(original) : '';
  const undo = () => {
    if (!previous) return;
    const target = previous;
    previous = null;
    return change(target, '', true);
  };
  const requestStudio = (tab = 'home', cb = null) => {
    studioTab = tab;
    returnTo = cb;
    launcher.click();
  };

  let dock,
    live,
    exit,
    tick = 0,
    book,
    photo = '',
    warning = '';
  const safe = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]{1,160000}$/;
  try {
    const pic = ctx.accountStorage?.getItem(photoKey);
    if (safe.test(pic)) photo = pic;
  } catch {
    photo = '';
  }
  try {
    book = config(ctx.extensionSettings[key], !!photo);
  } catch {
    book = config();
    warning = '配置无效，已使用默认值。未自动覆盖原配置。';
  }
  function attr(k, v) {
    const a = 'data-tui' + (k ? '-' + k : '');
    data.add(a);
    if (v === false) html.removeAttribute(a);
    else if (html.getAttribute(a) !== String(v)) html.setAttribute(a, v);
  }
  function prop(k, v) {
    const a = '--tui-' + k;
    props.add(a);
    if (html.style.getPropertyValue(a) !== String(v)) html.style.setProperty(a, v);
  }
  function sheet(file) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(file, import.meta.url).href;
    document.head.append(link);
    return link;
  }
  function save() {
    try {
      if (firstSave && legacy && ctx.accountStorage) {
        if (!ctx.accountStorage.getItem('tui.backup.v1'))
          ctx.accountStorage.setItem('tui.backup.v1', legacy);
      }
      firstSave = false;
      ctx.extensionSettings[key] = config(book);
      ctx.saveSettingsDebounced();
      return true;
    } catch {
      warning = '保存失败，请导出配置后重试。';
      console.warn('[TUI] settings not saved');
      return false;
    }
  }
  function viewport() {
    const vv = window.visualViewport;
    // Pin our own sheets to the visible window, including browser pan above a keyboard.
    // Pinch zoom is handled by the UA and must never be mistaken for a keyboard.
    const usable = vv && Math.abs(vv.scale - 1) < 0.01 && vv.height > 0;
    const height = usable ? Math.min(innerHeight, Math.round(vv.height)) : innerHeight;
    const offset = usable ? Math.max(0, Math.min(innerHeight - height, Math.round(vv.offsetTop))) : 0;
    prop('vh', height + 'px');
    prop('vt', offset + 'px');
    prop('vb', innerHeight - height - offset + 'px');
    // Only scroll our own panel. Leave the chat, page and native editors untouched.
    const field = document.activeElement;
    const panel = field?.closest?.('#tui-studio main, #tui-studio aside, #tui-layer');
    if (panel && usable && field.matches('input:not([type=range]), textarea')) {
      const f = field.getBoundingClientRect(),
        p = panel.getBoundingClientRect();
      const top = p.top + (panel.id === 'tui-layer' ? 58 : 0);
      if (f.top < top || f.bottom > p.bottom) panel.scrollTop += (f.top + f.bottom - top - p.bottom) / 2;
    }
    attr(
      'keyboard',
      book.current.chat && height < innerHeight - 100 && document.activeElement?.id === 'send_textarea'
        ? ''
        : false,
    );
  }
  function schedule() {
    if (!tick)
      tick = requestAnimationFrame(() => {
        tick = 0;
        if (live) viewport();
      });
  }
  function stop() {
    live?.abort();
    live = null;
    dock = null;
    cancelAnimationFrame(tick);
    tick = 0;
    logs.clear();
    unfix();
    exit?.remove();
    exit = null;
    for (const link of urls.splice(0)) link.remove();
    for (const a of data) html.removeAttribute(a);
    for (const p of props) html.style.removeProperty(p);
    props.clear();
    data.clear();
  }
  function start() {
    live = new AbortController();
    const options = { passive: true, signal: live.signal };
    urls.push(
      sheet('chat.css'),
      sheet('pages.css'),
      sheet('reading.css'),
      sheet('atelier.css'),
      sheet('editions.css'),
      sheet('composer.css'),
    );
    dock = shortcuts(launcher, live.signal, {
      get: () => book.current,
      patch(value) {
        const b = structuredClone(book);
        Object.assign(b.current, value);
        return change(b, Object.keys(value).join());
      },
      open: requestStudio,
      undo,
      canUndo: () => !!previous,
      switched() {
        if (document.getElementById('tui-studio')) document.getElementById('tui-studio').close('context');
        unfix();
      },
    });
    const shell = new MutationObserver(() => {
      if (live) apply();
    });
    shell.observe(html, { attributeFilter: ['data-tt-drawer-bar'] });
    live.signal.addEventListener('abort', () => shell.disconnect(), { once: true });
    dark.addEventListener('change', apply, options);
    media.addEventListener('change', apply, options);
    window.addEventListener('resize', schedule, options);
    window.addEventListener('pageshow', schedule, options);
    for (const name of ['resize', 'scroll'])
      window.visualViewport?.addEventListener(name, schedule, options);
    const input = document.querySelector('#send_textarea');
    for (const e of ['focus', 'blur']) input?.addEventListener(e, schedule, options);
  }
  function apply() {
    const s = book.current;
    const label = `◈  拾光  ·  UI Studio${s.enabled ? '' : '  /  已关闭'}`;
    if (launcher.textContent !== label) launcher.textContent = label;
    if (!s.enabled) {
      stop();
      return;
    }
    if (!live) start();
    const values = tokens(s, dark.matches);
    for (const [k, v] of Object.entries(values)) if (k !== 'dark') prop(k, v);
    prop('scheme', values.dark ? 'dark' : 'light');
    attr('', s.theme);
    attr(
      'pages',
      Object.keys(areas)
        .filter((k) => s[k])
        .join(' '),
    );
    attr('speed', media.matches ? 'reduced' : s.speed);
    attr('chat', s.chat ? '' : false);
    attr('typo', s.typography ? '' : false);
    // Respect the shell's own navigation and additional third-party drawers.
    const custom =
      !html.hasAttribute('data-tt-drawer-bar') &&
      document.querySelectorAll('#top-settings-holder > .drawer').length === 9;
    const navigation = custom ? s.navigation : 'native';
    attr('navigation', s.chat ? navigation : false);
    attr('simple', s.chat && navigation !== 'native' ? '' : false);
    attr('art', s.illustration && !media.matches && s.speed !== 'reduced' ? '' : false);
    attr('edition', s.chat ? s.edition : false);
    attr('format', s.chat ? resolveFormat(s) : false);
    dock({ ...s, navigation });
    attr('tools', s.chat && s.tools);
    attr('layout', s.chat && s.layout);
    attr('expand', s.world && s.expand ? '' : false);
    attr('avatar', s.chat && (s.avatar === 'auto' ? (s.layout === 'compact' ? 'side' : 'top') : s.avatar));
    const local = s.background === 'photo' && !!photo;
    attr('image', s.chat && (local || s.background === 'host') ? s.background : false);
    prop('photo', local ? `url("${photo}")` : 'none');
    if (s.watch) logs.start();
    else if (logs.count) logs.clear();
    if (s.chat && s.layout === 'focus') {
      if (!exit) {
        exit = document.createElement('button');
        exit.id = 'tui-exit';
        exit.type = 'button';
        exit.textContent = '退出';
        exit.title = '退出沉浸阅读';
        exit.onclick = () => {
          const next = structuredClone(book);
          next.current.layout = 'full';
          change(next);
        };
      }
      const form = document.querySelector('#send_textarea')?.parentElement;
      if (form && !exit.isConnected) form.insertBefore(exit, document.querySelector('#send_textarea'));
      if (!exit.isConnected) attr('layout', 'full');
    } else {
      exit?.remove();
      exit = null;
    }
    viewport();
  }
  function change(next, group = '', rolling = false) {
    const checked = config(next);
    const now = performance.now();
    if (!rolling && (!group || lastGroup !== group || !previous || now - lastAt > 750))
      previous = structuredClone(book);
    lastAt = now;
    lastGroup = group;
    const prev = book.current;
    const restore = holdPosition();
    book = checked;
    if (
      (prev.repair || document.querySelector('#chat [data-tui-fix]')) &&
      (!book.current.repair ||
        !book.current.chat ||
        prev.theme !== book.current.theme ||
        prev.mode !== book.current.mode ||
        JSON.stringify(prev.tints) !== JSON.stringify(book.current.tints))
    )
      unfix();
    apply();
    restore();
    return save();
  }
  launcher.onclick = () => {
    if (document.getElementById('tui-studio')) return;
    const style = sheet('studio.css');
    const tab = studioTab;
    const callback = returnTo;
    returnTo = null;
    studioTab = 'home';
    studio({
      tab,
      get: () => structuredClone(book),
      change,
      logs,
      warning,
      undo,
      canUndo: () => !!previous,
      retry: save,
      resetUndo: () => {
        previous = null;
      },
      read: () => dock?.read?.(),
      legacy: () => ctx.accountStorage?.getItem('tui.backup.v1') || legacy,
      close: (reason) => {
        style.remove();
        if (live && reason === 'back') callback?.();
      },
      hasPhoto: () => !!photo,
      setPhoto: (value) => {
        if (value && !safe.test(value)) throw Error('图片过大');
        if (value) ctx.accountStorage.setItem(photoKey, value);
        else ctx.accountStorage.removeItem(photoKey);
        photo = value;
        apply();
      },
    });
  };
  try {
    apply();
  } catch {
    stop();
    warning = '加载失败，可恢复默认值。';
    book.current.enabled = false;
  }
}
