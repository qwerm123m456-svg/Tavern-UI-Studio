import { navigation } from './navigator.js';
import { pager } from './pager.js';
import { bookIndex } from './book-index.js';
import { composer } from './composer.js';
// Add only shortcuts. Native controls remain in their original parent and order.
const icon = (d) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;
const menu = icon('M3 6h18M3 12h13M3 18h16');
const paint = icon(
  'M12 3a9 9 0 1 0 0 18c1.7 0 2.2-1.5 1.5-2.5-1.4-1.9-.5-3.5 1.4-3.5H18c2.1 0 3-1.9 3-4a9 9 0 0 0-9-8ZM7.5 10h.1M10.5 7h.1M15 7.5h.1M17.5 11h.1',
);
export function shortcuts(launch, signal, api) {
  const indexBook = bookIndex(signal);
  const updateComposer = composer(signal, api);
  const nav = document.querySelector('#top-settings-holder'),
    title = document.querySelector('#WorldInfo #WI_panel_pin_div')?.parentElement;
  const desktop = matchMedia('(width > 1000px)');
  const hero = document.createElement('div');
  hero.id = 'tui-head';
  hero.innerHTML = `<button type="button" title="展开酒馆工具栏" aria-label="展开酒馆工具栏">${menu}</button><button type="button" id="tui-landscape" title="净读 · 暂时收起上下栏" aria-label="净读，暂时收起上下栏"><strong>拾光</strong><span>净读</span></button><button type="button" title="打开外观工作室" aria-label="打开外观工作室">${paint}</button>`;
  const worldButton = document.createElement('button'),
    aa = document.createElement('button'),
    side = document.createElement('button');
  for (const [button, label, content] of [
    [worldButton, '世界书', icon('M3 4q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1zM12 5v15')],
    [aa, '对话显示', 'Aa'],
    [side, '酒馆工具侧栏', icon('M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M14 4v16')],
  ]) {
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = content;
  }
  side.id = 'tui-side';
  aa.id = 'tui-aa';
  worldButton.id = 'tui-world';
  const paintButton = hero.lastElementChild;
  paintButton.id = 'tui-paint';
  hero.append(worldButton, aa, side);
  if (nav && window.ResizeObserver) {
    const fit = new ResizeObserver(([entry]) => {
      hero.toggleAttribute('data-narrow', entry.contentRect.width < 458);
    });
    fit.observe(nav);
    signal.addEventListener('abort', () => fit.disconnect(), { once: true });
  }
  // Temporary reading mode never changes the saved layout or the input node.
  const root = document.documentElement,
    form = document.querySelector('#form_sheld'),
    input = document.querySelector('#send_textarea');
  const strip = document.createElement('div');
  strip.id = 'tui-return';
  strip.innerHTML = `<button type="button">${icon('M14 6l-6 6 6 6')}返回</button><span>净 读</span><button type="button">${icon('M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3')}写消息</button>`;
  const landscape = hero.querySelector('#tui-landscape');
  const panel = navigation(
    api,
    signal,
    () => {
      if (!strip.isConnected) landscape.click();
    },
    () => hero.firstElementChild.click(),
  );
  const pageMode = pager(strip, () => panel.open(false), signal);
  worldButton.onclick = () => panel.jump('WI-SP-button');
  aa.onclick = () => panel.open(false);
  side.onclick = () => panel.open(true);
  const titleText = hero.querySelector('strong');
  const updateName = () => {
    const c = SillyTavern.getContext();
    titleText.textContent =
      c.groups?.find((g) => g.id === c.groupId)?.name || c.characters?.[c.characterId]?.name || '拾光';
  };
  updateName();
  const ctx = SillyTavern.getContext(),
    event = ctx.eventTypes?.CHAT_CHANGED;
  if (event && ctx.eventSource?.removeListener) {
    const onSwitch = () => {
      updateName();
      panel.close();
      restore();
      api.switched();
    };
    ctx.eventSource.on(event, onSwitch);
    signal.addEventListener('abort', () => ctx.eventSource.removeListener(event, onSwitch), {
      once: true,
    });
  }
  function restore(target) {
    if (!strip.isConnected) return;
    root.removeAttribute('data-tui-read');
    strip.remove();
    pageMode(api.get().turn);
    target?.focus({ preventScroll: true });
  }
  landscape.onclick = () => {
    if (!form || !input || !document.querySelector('#mes_stop')) return;
    if (strip.isConnected) return;
    form.before(strip);
    pageMode(api.get().turn);
    root.setAttribute('data-tui-read', '');
    strip.firstElementChild.focus({ preventScroll: true });
  };
  strip.firstElementChild.onclick = () => restore(landscape);
  strip.lastElementChild.onclick = () => restore(input);
  signal.addEventListener('abort', () => restore(), { once: true });
  // Only watch the native composer, never the message subtree.
  let resize;
  signal.addEventListener(
    'abort',
    () => {
      resize?.disconnect();
      root.style.removeProperty('--tui-composer');
    },
    { once: true },
  );
  const tools = document.createElement('button');
  tools.type = 'button';
  tools.id = 'tui-manage';
  tools.textContent = '管理';
  tools.setAttribute('aria-expanded', 'false');
  tools.onclick = () => {
    const state = tools.getAttribute('aria-expanded') !== 'true';
    tools.setAttribute('aria-expanded', String(state));
    tools.textContent = state ? '收起' : '管理';
  };
  const linked = document.createElement('button');
  linked.type = 'button';
  linked.id = 'tui-linked';
  linked.textContent = '关联';
  linked.title = '查看世界书关联来源';
  linked.onclick = panel.sources;
  const display = document.createElement('button');
  display.type = 'button';
  display.id = 'tui-world-style';
  display.title = '世界书显示';
  display.setAttribute('aria-label', '世界书显示');
  display.innerHTML = icon('M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z');
  display.onclick = () => api.open('world');
  const rail = document.createElement('div');
  rail.id = 'tui-rail';
  const rails = {
    clear: [
      ['rightNavHolder', '角色'],
      ['WI-SP-button', '世界书'],
      ['tools', '工具'],
    ],
    notes: [
      ['WI-SP-button', '世界书'],
      ['note', '作者注释'],
      ['links', '关联来源'],
    ],
    lanes: [
      ['history', '会话历史'],
      ['rightNavHolder', '角色与群聊'],
      ['parallel', '并行会话'],
    ],
  };
  let prevRail = '';
  function setRail(s) {
    const key =
      s.chat && s.navigation !== 'native' && s.layout !== 'focus' && rails[s.edition] ? s.edition : '';
    if (!key) {
      rail.remove();
      prevRail = '';
      return;
    }
    if (prevRail === key) return;
    prevRail = key;
    rail.replaceChildren();
    for (const [id, text] of rails[key]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      if (id === 'parallel') {
        if (document.getElementById('pt-launcher')) b.className = 'tui-parallel';
        else b.textContent = '更多工具';
      }
      b.onclick = () => {
        if (id === 'tools') panel.open();
        else if (id === 'links') panel.sources();
        else if (id === 'parallel' && !document.getElementById('pt-launcher')) panel.open();
        else panel.jump(id);
      };
      rail.append(b);
    }
    form?.before(rail);
  }
  const labels = {
    'ai-config-button': '预设',
    'sys-settings-button': '连接',
    'advanced-formatting-button': '上下文',
    'WI-SP-button': '世界书',
    'user-settings-button': '设置',
    'backgrounds-button': '背景',
    'extensions-settings-button': '扩展',
    'persona-management-button': '身份',
    rightNavHolder: '角色',
  };
  const icons = Array.from(nav?.querySelectorAll(':scope>.drawer>.drawer-toggle>.drawer-icon') || []);
  for (const icon of icons) {
    const label = labels[icon.closest('.drawer').id];
    if (label) icon.dataset.tuiLabel = label;
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const icon of icons) delete icon.dataset.tuiLabel;
    },
    { once: true },
  );
  // The host dismisses drawers on mousedown/touchstart before click.
  // Stop only the local controls, never native drawer events.
  const cover = document.createElement('div');
  cover.id = 'tui-atlas';
  cover.innerHTML = `<div><small>T A V E R N　 ／ 　拾 光</small><strong>酒馆手札</strong></div><button type="button" aria-label="收起菜单">${icon('M6 6l12 12M18 6L6 18')}</button>`;
  const scrim = document.createElement('div');
  scrim.id = 'tui-veil';
  scrim.onclick = () => close();
  const close = () => nav?.removeAttribute('data-tui-menu');
  desktop.addEventListener('change', close, { signal });
  cover.lastElementChild.onclick = close;
  hero.firstElementChild.onclick = (e) => {
    e.stopPropagation();
    if (desktop.matches) {
      nav?.querySelector('.drawer-toggle>.drawer-icon')?.focus({ preventScroll: true });
      return;
    }
    nav?.setAttribute('data-tui-menu', '');
    if (!e.pointerType && e.detail === 0) cover.lastElementChild.focus({ preventScroll: true });
  };
  const bar = document.createElement('div');
  bar.id = 'tui-section';
  bar.innerHTML = `<button type="button">${icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}目录</button><button type="button">聊天${icon('M6 6l12 12M18 6L6 18')}</button>`;
  for (const n of [bar, cover, scrim]) {
    for (const event of ['mousedown', 'touchstart'])
      n.addEventListener(event, (e) => e.stopPropagation(), { passive: true });
  }
  bar.firstElementChild.onclick = (e) => {
    e.stopPropagation();
    hero.firstElementChild.click();
  };
  bar.lastElementChild.onclick = (e) => {
    e.stopPropagation();
    nav.querySelector(':scope>.drawer>.drawer-toggle>.openIcon')?.click();
  };
  paintButton.onclick = () => launch.click();
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (
        nav?.hasAttribute('data-tui-menu') &&
        !e.target.closest('#top-settings-holder>.drawer>.drawer-toggle,#tui-atlas,#tui-veil')
      )
        close();
    },
    { signal, passive: true },
  );
  nav?.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('.drawer-toggle')) close();
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        close();
        restore(landscape);
      }
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    () => {
      hero.remove();
      bar.remove();
      cover.remove();
      scrim.remove();
      tools.remove();
      linked.remove();
      display.remove();
      rail.remove();
      close();
    },
    { once: true },
  );
  const update = (s) => {
    updateComposer(s);
    indexBook(s);
    if (s.parallel && form && window.ResizeObserver && !resize) {
      resize = new ResizeObserver(() => {
        if (!signal.aborted)
          root.style.setProperty(
            '--tui-composer',
            form.offsetHeight + rail.offsetHeight + (strip.isConnected ? strip.offsetHeight : 0) + 8 + 'px',
          );
      });
      resize.observe(form);
      resize.observe(rail);
      resize.observe(strip);
    } else if (!s.parallel && resize) {
      resize.disconnect();
      resize = null;
      root.style.removeProperty('--tui-composer');
    }
    setRail(s);
    if (strip.isConnected) pageMode(s.turn);
    if (s.chat && s.navigation !== 'native' && s.layout !== 'focus' && nav) {
      if (!hero.isConnected) nav.append(hero, bar, cover, scrim);
    } else {
      restore();
      hero.remove();
      bar.remove();
      cover.remove();
      scrim.remove();
      close();
    }
    if (s.world && title) {
      if (!display.isConnected) title.append(display, linked);
      if (s.simple && !tools.isConnected) title.append(tools);
      if (!s.simple) tools.remove();
    } else {
      tools.remove();
      linked.remove();
      display.remove();
    }
  };
  update.read = () => {
    if (!strip.isConnected) landscape.click();
  };
  return update;
}
