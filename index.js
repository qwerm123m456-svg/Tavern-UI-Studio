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
  let studioTab = 0;
  let dock,
    live,
    exit,
    tick = 0,
    book,
    photo = '',
    warning = '';
  const safe = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]{1,160000}$/;
  try {
    book = config(ctx.extensionSettings[key]);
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
      ctx.extensionSettings[key] = config(book);
      ctx.saveSettingsDebounced();
    } catch {
      warning = '保存失败，请导出配置后重试。';
      console.warn('[TUI] settings not saved');
    }
  }
  function viewport() {
    const vv = window.visualViewport;
    const height = vv && vv.scale === 1 ? vv.height : innerHeight;
    prop('vh', Math.round(height) + 'px');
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
        change(b);
      },
      open(tab = 0) {
        studioTab = tab;
        launcher.click();
      },
    });
    const shell = new MutationObserver(() => {
      if (live) apply();
    });
    shell.observe(html, { attributeFilter: ['data-tt-drawer-bar'] });
    live.signal.addEventListener('abort', () => shell.disconnect(), { once: true });
    dark.addEventListener('change', apply, options);
    media.addEventListener('change', apply, options);
    (window.visualViewport || window).addEventListener('resize', schedule, options);
    const input = document.querySelector('#send_textarea');
    for (const e of ['focus', 'blur']) input?.addEventListener(e, schedule, options);
    try {
      const pic = ctx.accountStorage?.getItem(photoKey);
      if (safe.test(pic)) photo = pic;
    } catch {
      photo = '';
    }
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
    attr('art', s.illustration && s.speed !== 'reduced' ? '' : false);
    attr('edition', s.chat ? s.edition : false);
    attr('format', s.chat ? resolveFormat(s) : false);
    dock({ ...s, navigation });
    attr('tools', s.chat && s.tools);
    attr('layout', s.chat && s.layout);
    attr('expand', s.world && s.expand ? '' : false);
    attr('avatar', s.chat && (s.avatar === 'auto' ? (s.layout === 'compact' ? 'side' : 'top') : s.avatar));
    attr('image', s.chat && photo ? '' : false);
    prop('photo', photo ? `url("${photo}")` : 'none');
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
          book.current.layout = 'full';
          apply();
          save();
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
  function change(next) {
    const prev = book.current;
    const restore = holdPosition();
    book = config(next);
    if (
      prev.repair &&
      (!book.current.repair ||
        !book.current.chat ||
        prev.theme !== book.current.theme ||
        prev.mode !== book.current.mode ||
        JSON.stringify(prev.overrides) !== JSON.stringify(book.current.overrides))
    )
      unfix();
    apply();
    restore();
    save();
  }
  launcher.onclick = () => {
    if (document.getElementById('tui-studio')) return;
    const style = sheet('studio.css');
    const tab = studioTab;
    studioTab = 0;
    studio({
      tab,
      get: () => structuredClone(book),
      change,
      logs,
      warning,
      close: () => style.remove(),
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
