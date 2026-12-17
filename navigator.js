import { formats, turns, options, resolveFormat } from './editions.js';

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
export function navigation(api, signal, read, showNative) {
  let d,
    timer,
    fromSide = false;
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
    const side = d?.classList.contains('tui-side');
    close();
    if (id === 'reading') {
      fromSide = true;
      return open(false, true);
    }
    if (['home', 'appearance', 'messages', 'font'].includes(id))
      return api.open(id === 'font' ? 'reading' : id, () => open(!!side, fromSide));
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
    const leave = () => {
      const back = el.classList.contains('tui-quick') && fromSide;
      close();
      if (back) open(true);
    };
    el.addEventListener('cancel', (e) => {
      e.preventDefault();
      leave();
    });
    el.onclick = (e) => {
      const b = e.target.closest('button');
      if (b?.hasAttribute('data-close')) return leave();
      if (b?.dataset.jump) return jump(b.dataset.jump);
      if (e.target === el) {
        const r = el.getBoundingClientRect();
        if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) leave();
      }
      if (!b) return;
      if (b.dataset.bump) {
        const s = api.get(),
          key = b.dataset.bump,
          delta = Number(b.dataset.delta);
        if (!s.typography) return;
        const value = Math.min(
          key === 'size' ? 24 : 2.2,
          Math.max(key === 'size' ? 12 : 1.3, Number((s[key] + delta).toFixed(2))),
        );
        if (s[key] !== value) api.patch({ [key]: value });
        sync();
        return;
      }
      if (b.dataset.action === 'undo') {
        api.undo();
        sync();
        return;
      }
      for (const key of ['format', 'turn', 'mode']) {
        if (!b.dataset[key]) continue;
        api.patch({ [key]: b.dataset[key] });
        sync();

        break;
      }
    };
    document.body.append(el);
    return el;
  }
  function sync() {
    if (!d) return;
    const s = api.get();
    for (const el of d.querySelectorAll('[data-readout]'))
      el.textContent = s[el.dataset.readout] + (el.dataset.readout === 'size' ? ' px' : ' 倍');
    const undo = d.querySelector('[data-action=undo]');
    if (undo) undo.disabled = !api.canUndo();
    for (const key of ['format', 'turn', 'mode'])
      for (const b of d.querySelectorAll('[data-' + key + ']'))
        b.setAttribute('aria-pressed', String(s[key] === b.dataset[key]));
  }
  function open(full = true, viaSide = false) {
    fromSide = !full && viaSide;
    const el = make(full ? '酒馆工具' : '阅读设置', full ? 'side' : 'quick'),
      s = api.get();
    const links = drawers.filter(([k]) => (k === 'regex' ? $('regex_container') : getIcon(k)));
    if ($('pt-launcher')) links.push(['parallel', '并行会话', 'layer-group']);
    if ($('option_select_chat')) links.push(['history', '聊天历史', 'clock-rotate-left']);
    if ($('option_toggle_AN')) links.push(['note', '作者注释', 'pen']);
    const sections = [
      [
        '当前会话',
        ['history', 'rightNavHolder', 'persona-management-button', 'WI-SP-button', 'note', 'parallel'],
      ],
      ['模型与写作', ['ai-config-button', 'sys-settings-button', 'advanced-formatting-button', 'regex']],
      ['管理', ['extensions-settings-button', 'backgrounds-button', 'user-settings-button']],
    ];
    const directory = sections
      .map(
        ([n, ids]) =>
          '<section><h4>' +
          n +
          '</h4><div class="tui-directory">' +
          ids
            .map((id) => links.find((row) => row[0] === id))
            .filter(Boolean)
            .map((row) => btn(...row))
            .join('') +
          '</div></section>',
      )
      .join('');
    const readout = (key, label, step) =>
      `<div class="quick-size"><b>${label}</b><button type="button" aria-label="减小${label}" data-bump="${key}" data-delta="-${step}">−</button><output data-readout="${key}"></output><button type="button" aria-label="增大${label}" data-bump="${key}" data-delta="${step}">＋</button></div>`;
    const quick =
      (s.typography
        ? readout('size', '正文字号', 1) + readout('line', '行距', 0.05)
        : '<small>独立排版已暂停，可在文字与阅读中开启。</small>') +
      '<div class="tui-navs">' +
      Object.entries({ native: '原色', light: '浅色', dark: '深色', system: '系统' })
        .map(([k, n]) => '<button type="button" data-mode="' + k + '">' + n + '</button>')
        .join('') +
      '</div>' +
      '<h4>消息样式</h4>' +
      options('format', formats) +
      '<div class="tui-links">' +
      btn('read', $('tui-return') ? '继续阅读' : '进入净读', 'book-reader') +
      btn('font', '文字与阅读', 'font') +
      '</div>' +
      ($('tui-return') ? '<h4>净读翻阅</h4>' + options('turn', turns) : '') +
      '<div class="tui-bottom"><button type="button" data-action="undo">撤销更改</button>' +
      btn('messages', '消息与头像', 'address-card') +
      '</div>';
    el.insertAdjacentHTML(
      'beforeend',
      full
        ? '<input type="search" aria-label="查找酒馆功能" placeholder="查找酒馆功能">' +
            directory +
            '<small hidden>没有匹配的酒馆功能</small><div class="tui-read-link">' +
            btn(
              'reading',
              '阅读设置 · ' + formats[resolveFormat(s)] + ' / ' + s.size + ' px',
              'book-reader',
            ) +
            '</div><div class="tui-bottom">' +
            btn('original', '原生工具', 'bars') +
            btn('home', '拾光设置', 'sliders') +
            '</div>'
        : quick,
    );
    if (full) {
      const search = el.querySelector('input');
      const alias = {
        rightNavHolder: '角色卡群聊',
        'WI-SP-button': '世界信息lorebookworldinfo',
        'extensions-settings-button': '插件',
        'sys-settings-button': 'api',
        'persona-management-button': 'persona',
      };
      search.oninput = () => {
        const q = search.value.toLowerCase().trim();
        let found = false;
        for (const item of el.querySelectorAll('.tui-directory button')) {
          item.hidden = !(item.textContent + (alias[item.dataset.jump] || '')).toLowerCase().includes(q);
          if (!item.hidden) found = true;
        }
        for (const group of el.querySelectorAll('section'))
          group.hidden = !group.querySelector('button:not([hidden])');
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
