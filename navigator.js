import { formats, turns, options, editions } from './editions.js';

export const navigations = { dual: '双入口', native: '原生顶栏', side: '右侧栏' };
const drawers = [
  ['rightNavHolder', '角色与群组', 'address-card'],
  ['persona-management-button', '用户身份', 'user'],
  ['WI-SP-button', '世界书', 'book-open'],
  ['ai-config-button', '预设与参数', 'sliders'],
  ['sys-settings-button', '连接与模型', 'plug'],
  ['advanced-formatting-button', '上下文与格式', 'font'],
  ['extensions-settings-button', '扩展管理', 'cubes'],
  ['regex', '正则', 'code'],
  ['user-settings-button', '用户设置', 'gear'],
  ['backgrounds-button', '背景', 'image'],
];
const $ = (id) => document.getElementById(id);
const btn = (id, name, glyph) =>
  `<button type="button" data-jump="${id}"><i class="fa-solid fa-${glyph}" aria-hidden="true"></i><span>${name}</span></button>`;
const navButtons = () =>
  Object.entries(navigations)
    .map(([k, name]) => `<button type="button" data-navigation="${k}">${name}</button>`)
    .join('');
export function navigation(api, signal, read, showNative) {
  let d, timer;
  const getIcon = (id) => $(id)?.querySelector(':scope > .drawer-toggle > .drawer-icon');
  function close() {
    if (!d) return;
    d.close();
    d.remove();
    d = null;
  }
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timer);
      close();
    },
    { once: true },
  );
  function jump(id) {
    close();
    if (id === 'appearance') return api.open(0);
    if (id === 'layout') return api.open(1);
    if (id === 'font') return api.open(2);
    if (id === 'read') return read();
    if (id === 'original') return showNative();
    if (id === 'parallel') return $('pt-launcher')?.click();
    if (id === 'history' || id === 'note') {
      const item = $(id === 'history' ? 'option_select_chat' : 'option_toggle_AN');
      if (item) {
        item.click();
        return;
      }
    }
    const button = getIcon(id === 'regex' ? 'extensions-settings-button' : id);
    if (button && !button.classList.contains('openIcon')) button.click();
    if (id === 'regex') {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const toggle = $('regex_container')?.querySelector('.inline-drawer-toggle');
        if (!toggle || !button?.classList.contains('openIcon')) return;
        if (!toggle.nextElementSibling?.offsetHeight) toggle.click();
        toggle.scrollIntoView({ block: 'start' });
      }, 360);
    }
  }
  function make(title, kind) {
    close();
    const el = document.createElement('dialog');
    d = el;
    el.id = 'tui-layer';
    el.className = 'tui-' + kind;
    el.setAttribute('aria-label', title);
    // Keeping this dialog inside the current task prevents the host's outside-click dismissal.
    for (const event of ['mousedown', 'touchstart', 'pointerdown'])
      el.addEventListener(event, (e) => e.stopPropagation(), { passive: true });
    const h = document.createElement('header');
    h.innerHTML = `<strong>${title}</strong><button type="button" aria-label="关闭" data-close>×</button>`;
    el.append(h);
    el.addEventListener(
      'close',
      () => {
        el.remove();
        if (d === el) d = null;
      },
      { once: true },
    );
    el.onclick = (e) => {
      const b = e.target.closest('button');
      if (b?.hasAttribute('data-close')) return close();
      if (b?.dataset.jump) return jump(b.dataset.jump);
      if (e.target === el) {
        const r = el.getBoundingClientRect();
        if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) close();
      }
      if (!b) return;
      for (const key of ['format', 'turn', 'navigation']) {
        if (!b.dataset[key]) continue;
        api.patch({ [key]: b.dataset[key] });
        sync();
        if (key === 'navigation') close();
        break;
      }
    };
    document.body.append(el);
    return el;
  }
  function sync() {
    if (!d) return;
    const s = api.get();
    for (const key of ['format', 'turn', 'navigation'])
      for (const b of d.querySelectorAll('[data-' + key + ']'))
        b.setAttribute('aria-pressed', String(s[key] === b.dataset[key]));
  }
  function open(full = true) {
    const el = make(full ? '酒馆工具' : '对话显示', full ? 'side' : 'quick'),
      s = api.get();
    const links = drawers
      .filter(([k]) => (k === 'regex' ? $('regex_container') : getIcon(k)))
      .map((r) => btn(...r));
    if ($('pt-launcher')) links.push(btn('parallel', '并行会话', 'layer-group'));
    if ($('option_select_chat')) links.push(btn('history', '聊天历史', 'clock-rotate-left'));
    if ($('option_toggle_AN')) links.push(btn('note', '作者注释', 'pen'));
    const reading =
      '<h4>对话显示</h4>' +
      options('format', formats) +
      '<div class="tui-links">' +
      btn('read', $('tui-return') ? '继续阅读' : '进入净读', 'book-reader') +
      btn('font', '字体与行距', 'font') +
      '</div>';
    el.insertAdjacentHTML(
      'beforeend',
      full
        ? reading +
            '<h4>导航方式</h4><div class="tui-navs">' +
            navButtons() +
            '</div>' +
            '<input type="search" aria-label="查找工具" placeholder="查找酒馆功能…"><div class="tui-directory">' +
            links.join('') +
            '</div><small hidden>没有匹配的工具</small>' +
            '<div class="tui-bottom">' +
            btn('original', '原生工具', 'bars') +
            btn('appearance', editions[s.edition][0] + ' · 外观', 'palette') +
            '</div>'
        : reading +
            '<h4>净读 · 翻阅方式</h4>' +
            options('turn', turns) +
            '<small>聊天始终连续滚动。净读按屏移动会保留约一行重叠，不截断卡片。</small><div class="tui-bottom">' +
            btn('layout', '头像与布局', 'sliders') +
            btn('appearance', '切换方案', 'palette') +
            '</div>',
    );
    if (full) {
      const search = el.querySelector('input');
      search.oninput = () => {
        let found = false;
        for (const item of el.querySelectorAll('.tui-directory button')) {
          item.hidden = !item.textContent.includes(search.value.trim());
          if (!item.hidden) found = true;
        }
        el.querySelector('small').hidden = found;
      };
    }
    sync();
    el.showModal();
  }
  async function sources() {
    const el = make('关联来源', 'links-panel');
    el.insertAdjacentHTML(
      'beforeend',
      '<small>仅查看当前关联。切换编辑对象不会自动启用该书；关联也不代表本轮已触发。</small>',
    );
    el.showModal();
    const c = SillyTavern.getContext(),
      character = c.characters?.[c.characterId];
    function row(label, value) {
      const wrap = document.createElement('div');
      wrap.className = 'tui-source';
      const k = document.createElement('b'),
        v = document.createElement('span');
      k.textContent = label;
      v.textContent = value || '未关联';
      wrap.append(k, v);
      el.append(wrap);
    }
    const globals = $('world_info')?.selectedOptions;
    row(
      '全局启用',
      globals
        ? Array.from(globals, (o) => o.textContent.trim())
            .filter(Boolean)
            .join('、') || '未选择'
        : '请查看原生管理',
    );
    row('聊天专属', c.chatMetadata?.world_info);
    row('用户身份', c.powerUserSettings?.persona_description_lorebook);
    row('角色主书', character?.data?.extensions?.world);
    // Optional read-only adapter; never load book contents to discover bindings.
    try {
      const [{ world_info }, { getCharaFilename }] = await Promise.all([
        import('/scripts/world-info.js'),
        import('/scripts/utils.js'),
      ]);
      if (!el.isConnected) return;
      const key = character ? getCharaFilename(c.characterId) : null;
      row(
        '角色附加书',
        key ? world_info?.charLore?.find((x) => x.name === key)?.extraBooks?.join('、') : '未选择单个角色',
      );
    } catch {
      row('角色附加书', '请在角色页查看');
    }
    if (c.groupId != null) row('群聊', '仅列出可识别的当前角色，请逐一查看成员配置');
  }
  return { open, jump, sources, close };
}
