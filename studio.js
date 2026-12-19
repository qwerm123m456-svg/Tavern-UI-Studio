import { navigations } from './navigator.js';
import {
  formats,
  turns,
  editions,
  useEdition,
  editionCards,
  options,
  layouts,
  resolveFormat,
} from './editions.js';
import {
  themes,
  limits,
  areas,
  defaults,
  colorLabels,
  colorSlot,
  config,
  settings,
  tokens,
  palette,
  ratio,
  nameOK,
} from './design.js';
import { inspect, visibleText, unfix } from './diagnostics.js';
const typefaces = {
  theme: '跟随主题',
  system: '系统优先',
  sans: '现代清晰',
  serif: '文学雅致',
  round: '柔和圆润',
  wenkai: '霞鹜文楷 · 离线',
  mono: '等宽',
  custom: '自定义本地字体',
  inherit: '继承上级',
};
const labels = {
  uiFont: '界面',
  bodyFont: '正文',
  speechFont: '对白',
  titleFont: '标题',
  codeFont: '代码',
  size: '正文字号',
  uiSize: '界面字号',
  weight: '字重',
  line: '行高',
  paragraph: '段间距',
  spacing: '字间距',
  indent: '缩进 · em',
  scale: '标题倍率',
  gutter: '两侧边距',
  avatarSize: '头像尺寸',
  radius: '圆角',
  opacity: '遮罩',
};
const button = (act, label) => `<button type="button" data-act="${act}">${label}</button>`;
const toggle = (k, label) =>
  `<label class="row"><span>${label}</span><input type="checkbox" data-key="${k}" role="switch"></label>`;
const select = (k, label, opts) =>
  `<label class="row"><span>${label}</span><select data-key="${k}">${Object.entries(opts)
    .map(([v, t]) => `<option value="${v}">${t}</option>`)
    .join('')}</select></label>`;
const ranges = (keys) =>
  keys
    .map((k) => {
      const [a, b, c] = limits[k];
      return `<label class="range"><span>${labels[k]}</span><button type="button" aria-label="减小${labels[k]}" data-nudge="-1" data-for="${k}">−</button><input type="range" min="${a}" max="${b}" step="${c}" data-key="${k}"><button type="button" aria-label="增大${labels[k]}" data-nudge="1" data-for="${k}">＋</button><output data-num="${k}"></output></label>`;
    })
    .join('');
const preview = `<div class="sample"><div><strong>林汐</strong><small>21:06</small></div><p>暮色落在港湾，风吹过来。<br><q>我们明天再出发吧。</q></p></div>`;
const group = (title, content) => `<h4>${title}</h4><section>${content}</section>`;
const note = (t) => `<p class="note">${t}</p>`;
async function picture(file) {
  if (!file || file.size > 6e6 || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error();
  const img = await createImageBitmap(file, { resizeWidth: 640, resizeQuality: 'medium' });
  try {
    const cvs = document.createElement('canvas');
    cvs.width = 640;
    cvs.height = Math.min(img.height, 1300);
    cvs.getContext('2d').drawImage(img, 0, 0, cvs.width, cvs.height);
    for (const q of [0.78, 0.6, 0.4]) {
      const data = cvs.toDataURL('image/jpeg', q);
      if (data.length < 158000) return data;
    }
    throw Error();
  } finally {
    img.close();
  }
}
function download(name, data) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.href = url;
  a.download = name + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// A single settings catalogue drives the directory, search and section reset.
const pages = {
  reading: [
    '文字与阅读',
    'font',
    '字号 行距 正文字体 文楷 亮度 净读 翻页 段间距 缩进 标题 对白 代码 留白',
    'typography bodyFont speechFont titleFont codeFont custom size weight line paragraph spacing indent scale gutter turn',
  ],
  messages: [
    '消息与头像',
    'message',
    '气泡 小说 紧凑 时间 操作按钮 头像位置 头像大小 布局',
    'format avatar avatarSize density tools',
  ],
  input: [
    '输入与快捷工具',
    'keyboard',
    '手机输入栏 电脑 桌面 宽屏 平板 触屏 折叠屏 魔法棒 NY 双马尾 快捷回复 加号 ＋ 固定 排序',
    'composer wideComposer pins',
  ],
  appearance: [
    '外观与导航',
    'palette',
    '配色 主题 明暗 夜间 深色 浅色 导航 原生顶栏 侧栏 界面字体 菜单 插画 背景 壁纸 透明度 遮罩 跟随酒馆背景 本地图片 隐藏顶栏 轻量 动效 性能',
    'theme mode navigation layout background opacity illustration uiFont uiSize speed shadow radius roundOverride',
  ],
  pages: [
    '页面与插件',
    'layer-group',
    '角色 群聊 用户身份 提示词 预设 正则 小白 双马尾 酒馆助手 并行 插件样式 API 背景 会话 扩展 上下文 聊天',
    'chat character preset regex extensions api persona settings context popup parallel helper white twin cards',
  ],
  backup: ['我的方案与备份', 'bookmark', '导出 JSON 导入 另存 复制 重命名 删除 恢复 清空', ''],
  check: ['检查与修复', 'stethoscope', '兼容 诊断 空白 低对比度 修复 记录 纯文本', 'repair watch'],
  world: [
    '世界书显示',
    'book-open',
    '关联 管理栏 编辑框 加高 条目 世界信息 lorebook',
    'world simple expand',
  ],
  colors: ['自定义颜色', 'eye-dropper', '颜色代码 色值 # hex 调色 正文 背景色 对白 对比度 强调色', ''],
  editions: ['整套搭配', 'swatchbook', '方案 素页 明窗 书卷 对白 编织 航线 风格', ''],
  pins: ['常用工具顺序', 'thumbtack', '固定 NY 排序 快捷入口 取消固定', ''],
};
const modes = { native: '配色原貌', system: '跟随系统', light: '浅色', dark: '深色' };
const backgrounds = { theme: '主题底色', host: '跟随酒馆背景', photo: '拾光自选图片' };
const tray = { fold: '收进 ＋', strip: '单行快捷栏', native: '原生排列' };
const wideTray = { auto: '自动', ...tray };
const avatar = { auto: '跟随布局', top: '上方', side: '侧边', none: '隐藏' };
const density = { normal: '标准', tight: '紧凑', loose: '宽松' };
const details = (name, body) => `<details><summary>${name}</summary>${body}</details>`;
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
function entry(id, summary = '') {
  const [name, icon] = pages[id];
  return `<button type="button" class="destination" data-page="${id}"><i class="fa-solid fa-${icon}" aria-hidden="true"></i><span><strong>${name}</strong><small>${esc(summary)}</small></span><b aria-hidden="true">›</b></button>`;
}
const samples = () =>
  `<div class="swatches">${Object.entries(themes)
    .map(
      ([id, [name, en]]) =>
        `<div><button type="button" data-theme="${id}"><b>${name}</b><small>${en}</small></button><button type="button" data-star="${id}" aria-label="收藏${name}"></button></div>`,
    )
    .join('')}</div>`;
const presets = () =>
  `<div class="layouts">${Object.entries(layouts)
    .map(
      ([k, [n, t]]) =>
        `<button type="button" data-layout="${k}"><span class="mock"><i></i><b></b><b></b></span><strong>${n}</strong><small>${t}</small></button>`,
    )
    .join('')}</div>`;
const tintFields = () =>
  Object.entries(colorLabels)
    .map(
      ([k, n]) =>
        `<div class="tint"><label for="hex-${k}">${n}</label><input type="color" aria-label="${n}取色器" data-color="${k}"><input id="hex-${k}" aria-label="${n}颜色代码" type="text" data-hex="${k}" autocomplete="off" spellcheck="false" placeholder="#112233"><button type="button" data-clear="${k}" aria-label="还原${n}">↶</button></div>`,
    )
    .join('');
export function parseHex(value) {
  const x = value.trim().replace(/^#/, '');
  if (!/^(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(x)) return null;
  return '#' + (x.length === 3 ? Array.from(x, (c) => c + c).join('') : x).toUpperCase();
}
const sampleTool = `<div class="entry-demo"><b>＋</b><span>继续写下故事…</span><b>↑</b></div>`;
function directory(b, q = '') {
  const s = b.current;
  const values = {
    reading: s.typography
      ? `${s.size} px　·　${s.line} 倍行距　·　${typefaces[s.bodyFont]}`
      : '跟随酒馆正文',
    messages: `${formats[resolveFormat(s)]}　·　头像${s.avatar === 'auto' ? (s.layout === 'compact' ? '侧边' : '上方') : avatar[s.avatar]}　·　${density[s.density]}`,
    input: '窄屏 ' + tray[s.composer] + '　·　宽屏 ' + wideTray[s.wideComposer],
    appearance: themes[s.theme][0] + '　·　' + modes[s.mode] + '　·　' + navigations[s.navigation],
    pages: '世界书、角色、预设与插件样式',
    backup: '已存 ' + b.saved.length + ' 套　·　导入与导出',
    check: '显示异常、可读性与诊断报告',
    world: '管理栏、编辑框高度与界面适配',
    colors: '输入 HEX 色值或使用取色器',
    editions: '浏览六套搭配，预览后再应用',
    pins: '固定、移位和恢复原顺序',
  };
  const query = q.trim().toLowerCase();
  const ids = Object.keys(pages).filter((k, i) =>
    query ? [pages[k][0], pages[k][2], values[k]].join(' ').toLowerCase().includes(query) : i < 7,
  );
  return ids.length
    ? ids.map((id) => (id === 'backup' && !query ? '<h4>管理</h4>' : '') + entry(id, values[id])).join('')
    : note('没找到这项设置。试试「字号」「顶栏」或「世界书」。');
}
function view(id, b, api) {
  const s = b.current;
  const toggles = (keys) =>
    keys
      .split(' ')
      .map((k) => toggle(k, areas[k]))
      .join('');
  const family = `<div id="custom-family"><label for="tui-family">本机字体名</label><input id="tui-family" maxlength="28" placeholder="例如 宋体"></div>`;
  switch (id) {
    case 'home':
      return `<div class="find"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="search" id="tui-query" aria-label="搜索设置" placeholder="搜索设置，如字号、顶栏、颜色代码"></div><div class="catalog">${directory(b)}</div>`;
    case 'reading':
      return (
        preview +
        toggle('typography', '使用拾光正文排版') +
        group(
          '正文',
          ranges(['size', 'line']) + select('bodyFont', '正文字体', typefaces) + ranges(['gutter']),
        ) +
        family +
        details('段落与字形', ranges(['weight', 'paragraph', 'spacing', 'indent'])) +
        details(
          '对白、标题与代码',
          select('speechFont', '对白', typefaces) +
            select('titleFont', '标题', typefaces) +
            select('codeFont', '代码', typefaces) +
            ranges(['scale']),
        ) +
        group(
          '临时净读',
          options('turn', turns) +
            note('聊天始终上下滚动。按屏翻阅仅在净读中生效。') +
            button('read', '进入净读'),
        )
      );
    case 'messages':
      return (
        group('消息样式', options('format', formats) + note('<span id="actual-format"></span>')) +
        group(
          '排列',
          select('avatar', '头像位置', avatar) +
            ranges(['avatarSize']) +
            select('density', '消息间距', density) +
            select('tools', '时间与操作', { normal: '原生策略', always: '常亮', quiet: '折叠到更多' }),
        ) +
        details('布局快捷组合', note('选择后可先核对变化。隐藏顶栏时可从输入区退出。') + presets())
      );
    case 'input':
      return (
        sampleTool +
        group(
          '聊天底部',
          select('composer', '手机与窄屏', tray) +
            select('wideComposer', '电脑与宽屏', wideTray) +
            note(
              '宽屏自动模式下，鼠标操作保留原生排列，触屏平板沿用窄屏设置。窗口宽度不超过 1000 像素时统一使用窄屏设置。',
            ),
        ) +
        entry('pins', '只整理入口，不执行脚本') +
        note('停止生成、附件与脚本控制始终由酒馆管理。')
      );
    case 'world':
      return (
        group(
          '世界书显示',
          toggle('world', '使用拾光样式') +
            toggle('simple', '收起低频管理项') +
            toggle('expand', '加高正文编辑框'),
        ) + note('只改变编辑页面的显示。切换编辑对象、启用和关联世界书仍使用酒馆原控件。')
      );
    case 'pages':
      return (
        entry('world', '管理栏与正文编辑框') +
        group(
          '酒馆界面',
          toggle('chat', '聊天界面适配') + toggles('character persona preset regex context'),
        ) +
        details('其他酒馆页面', toggles('extensions api settings popup')) +
        group(
          '第三方插件样式',
          note('只控制拾光的附加样式，不启停插件。未检测到页面不代表没有安装。') +
            toggles('parallel helper white twin cards'),
        )
      );
    case 'appearance':
      return (
        group(
          '外观与导航',
          select('mode', '明暗', modes) +
            select('navigation', '导航方式', navigations) +
            toggle('hideBar', '聊天时隐藏顶栏'),
        ) +
        note('宽屏保留原生工具，双入口或右侧栏模式会增加 Aa 和侧栏按钮。系统接管时优先保留原生导航。') +
        group(
          '聊天背景',
          select('background', '背景来源', backgrounds) +
            '<div id="tui-photo-controls"><input type="file" aria-label="本地背景" id="tui-pic" accept="image/png,image/jpeg,image/webp">' +
            button('clearPic', '移除图片') + '</div>' +
            ranges(['opacity']) +
            '<p class="note" id="tui-bg-note"></p>' +
            toggle('illustration', '主题风景插画'),
        ) +
        entry('editions', editions[s.edition][0] + '　·　选择前预览') +
        entry('colors', '色值、取色器与对比度') +
        '<h4>配色</h4>' +
        samples() +
        details('界面字体与大小', select('uiFont', '界面字体', typefaces) + family + ranges(['uiSize'])) +
        details(
          '材质、动效与性能',
          select('speed', '效果', { balanced: '均衡', reduced: '轻量 · 无动效', fine: '精致' }) +
            toggle('roundOverride', '自定义圆角') +
            ranges(['radius']) +
            toggle('shadow', '轻阴影') +
            note('系统减少动态效果设置优先。'),
        )
      );
    case 'colors':
      return (
        preview +
        '<p id="tui-ratio"></p>' +
        note('当前配色与明暗分别保存。输入 #349、336699 或 #336699，按回车或移开焦点确认。') +
        group(themes[s.theme][0] + ' · ' + (palette(s, night()).dark ? '深色' : '浅色'), tintFields()) +
        button('clearColors', '恢复这组配色')
      );
    case 'editions':
      return (
        note('选择搭配先查看变化。可只采用配色，手动字号、输入栏、导航和世界书偏好都会保留。') +
        editionCards()
      );
    case 'backup':
      return (
        group(
          '我的方案',
          `<input id="tui-name" aria-label="方案名称" maxlength="28" placeholder="另存、改名或复制前先输入名称">${button('save', '另存当前方案')}<div id="tui-saved"></div>`,
        ) +
        group(
          '备份与导入',
          note('导出不含背景图、聊天或密钥。导入先比较差异，保留本地背景。') +
            `<div class="actions">${button('export', '导出 JSON')}${button('copy', '显示配置')}${api.legacy() ? button('legacy', '导出升级前备份') : ''}</div><input id="tui-file" type="file" accept=".json,application/json" aria-label="选择备份"><textarea id="tui-import" rows="3" aria-label="配置 JSON" placeholder="粘贴 JSON 或选择文件"></textarea>${button('import', '检查并导入')}`,
        ) +
        details(
          '恢复与清空',
          button('reset', '恢复当前设置') +
            note('保留已存方案、收藏与本地图片。') +
            button('wipe', '清空方案、收藏与背景'),
        )
      );
    case 'check':
      return (
        group(
          '显示检查',
          note('只读检查最近已挂载的 12 条消息。导出不触发修复，不含原文。') +
            `<div class="actions">${button('scan', '运行检查')}${button('report', '导出诊断')}${button('plain', '末条可见纯文本')}</div><pre tabindex="0" id="tui-result"></pre>`,
        ) +
        group(
          '临时修复',
          toggle('repair', '允许手动修正冲突字色') +
            `<div class="actions">${button('repair', '应用字色修复')}${button('undo', '撤销修复')}</div>`,
        ) +
        toggle('watch', '记录最近 40 条事件摘要')
      );
  }
}
const night = () => matchMedia('(prefers-color-scheme: dark)').matches;

import { paintPins } from './pins.js';
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fieldNames = {
  ...labels,
  typography: '独立正文排版',
  chat: '聊天适配',
  tools: '消息操作',
  speed: '动效',
  uiFont: '界面字体',
  bodyFont: '正文字体',
  speechFont: '对白字体',
  titleFont: '标题字体',
  codeFont: '代码字体',
  custom: '本机字体',
  watch: '事件记录',
  repair: '允许手动修复',
  simple: '折叠世界书管理',
  expand: '加高编辑框',
  roundOverride: '自定圆角',
  shadow: '阴影',
  turn: '净读翻阅',
  theme: '配色',
  mode: '明暗',
  edition: '整套搭配',
  layout: '布局',
  avatar: '头像位置',
  format: '消息样式',
  density: '消息间距',
  navigation: '导航',
  composer: '窄屏输入栏',
  wideComposer: '宽屏输入栏',
  illustration: '插画',
  background: '背景来源',
  enabled: '启用拾光',
  pins: '固定工具',
  tints: '自定义颜色',
  ...areas,
};
function describe(k, v) {
  const names = {
    turn: turns,
    theme: themes,
    edition: editions,
    layout: layouts,
    mode: modes,
    background: backgrounds,
    avatar,
    density,
    format: formats,
    navigation: navigations,
    composer: tray,
    wideComposer: wideTray,
    tools: { quiet: '折叠', normal: '原生', always: '常亮' },
    speed: { fine: '精致', balanced: '均衡', reduced: '轻量' },
    bodyFont: typefaces,
    uiFont: typefaces,
    codeFont: typefaces,
    speechFont: typefaces,
    titleFont: typefaces,
  }[k];
  if (typeof v === 'boolean') return v ? '开' : '关';
  if (typeof v === 'object') return Object.keys(v).length + ' 项';
  const label = names?.[v];
  return esc(Array.isArray(label) ? label[0] : (label ?? v));
}
export function studio(api) {
  const d = document.createElement('dialog');
  d.id = 'tui-studio';
  d.setAttribute('aria-label', '拾光设置');
  d.innerHTML = `<header><button type="button" data-act="back" aria-label="返回">‹</button><strong></strong>${toggle('enabled', '启用')}<button type="button" data-act="close" aria-label="关闭">×</button></header><div class="shell"><aside></aside><main></main></div><footer><span role="status" aria-live="polite"></span><button type="button" data-act="retry" hidden>重试保存</button>${button('revert', '撤销更改')}</footer>`;
  const $ = (s) => d.querySelector(s),
    all = (s) => [...d.querySelectorAll(s)],
    body = $('main');
  const say = (t) => ($('[role=status]').textContent = t);
  let stack = [],
    id = '',
    version = 0,
    report = null,
    stamp = null,
    proposal = null,
    draft = null,
    initialPins = null,
    query = '';
  function refresh() {
    const b = api.get(),
      s = b.current,
      p = palette(s, night());
    const values = tokens(s, night());
    // A custom foreground can be invisible on its own canvas. Keep the editing controls legible.
    const weak = ['ink', 'accent', 'muted'].some(
      (k) => Math.min(ratio(p[k], p.bg), ratio(p[k], p.surface)) < 4.5,
    );
    const shell = weak ? tokens({ ...s, tints: {}, overrides: {} }, night()) : values;
    for (const [k, v] of Object.entries(shell)) d.style.setProperty('--tui-' + k, v);
    const sample = body.querySelector('.sample');
    if (sample) {
      for (const [k, v] of Object.entries(values)) sample.style.setProperty('--tui-' + k, v);
      sample.style.background = values.bg;
      sample.style.border = '1px solid var(--line)';
    }
    d.style.colorScheme = p.dark ? 'dark' : 'light';
    d.dataset.speed = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'reduced' : s.speed;
    for (const el of all('[data-key]')) {
      const key = el.dataset.key,
        val = key === 'hideBar' ? s.layout === 'focus' : s[key];
      if (el.type === 'checkbox') el.checked = val;
      else if (el.value !== String(val)) el.value = val;
    }
    for (const el of all('[data-num]'))
      el.value =
        s[el.dataset.num] +
        (el.dataset.num === 'opacity' ? '%' : ['line', 'scale', 'indent', 'weight'].includes(el.dataset.num) ? '' : ' px');
    for (const el of all('[data-theme]')) {
      const k = el.dataset.theme,
        c = palette({ ...s, theme: k }, night());
      const art = k === 'plain' ? 'chronicle' : k === 'neon' ? 'aurora' : k;
      el.style.cssText = `--art:url("${new URL('art/' + art + '.svg', import.meta.url).href}");--paper:${c.bg};--text:${c.ink};--paint:${c.accent};--tone:${c.surface}`;
      el.setAttribute('aria-pressed', String(k === s.theme));
      const star = el.nextElementSibling;
      star.textContent = b.stars.includes(k) ? '★' : '☆';
      star.setAttribute('aria-pressed', String(b.stars.includes(k)));
    }
    for (const key of ['format', 'turn', 'edition'])
      for (const el of all('[data-' + key + ']'))
        el.setAttribute('aria-pressed', String(el.dataset[key] === s[key]));
    for (const el of all('[data-color]')) {
      const key = el.dataset.color,
        hex = $('[data-hex="' + key + '"]');
      el.value = p[key];
      if (document.activeElement !== hex) {
        hex.value = p[key].toUpperCase();
        hex.removeAttribute('aria-invalid');
      }
    }
    if ($('#tui-ratio')) {
      const min = (k) => Math.min(ratio(p[k], p.bg), ratio(p[k], p.surface));
      $('#tui-ratio').textContent =
        `正文 ${min('ink').toFixed(1)} ∶ 1　对白 ${min('speech').toFixed(1)} ∶ 1` +
        (['ink', 'speech', 'accent', 'muted', 'quote'].some((k) => min(k) < 4.5)
          ? '　有文字对比度偏低'
          : '') +
        (s.background !== 'theme' ? '　图片需复核' : '');
    }
    if ($('#tui-family')) {
      $('#custom-family').hidden = !all('select[data-key]').some((el) => el.value === 'custom');
      if (document.activeElement !== $('#tui-family')) $('#tui-family').value = s.custom;
    }
    if ($('#actual-format'))
      $('#actual-format').textContent =
        '实际显示为' +
        formats[resolveFormat(s)] +
        (s.format === 'auto' ? '，跟随' + editions[s.edition][0] : '，已手动指定');
    const withImage = s.background === 'host' || (s.background === 'photo' && api.hasPhoto());
    if ($('#tui-bg-note')) {
      $('#tui-photo-controls').hidden = s.background !== 'photo';
      $('[data-act=clearPic]').hidden = !api.hasPhoto();
      $('#tui-bg-note').textContent = !s.chat
        ? '请先在「页面与插件」开启聊天适配。'
        : s.background === 'theme'
          ? '主题底色会遮住酒馆壁纸。要显示原图，请选「跟随酒馆背景」。'
          : !withImage
            ? '请选择一张图片（最大 6 MB），压缩后保存在当前账号。'
            : s.opacity === 100
              ? '遮罩已完全挡住图片，请向左调低。'
              : '向左看清图片，向右突出文字。0% 完全透明，100% 只显示底色。';
    }
    for (const [k, hide] of [
      ['avatarSize', s.avatar === 'none'],
      ['radius', !s.roundOverride],
      ['opacity', !withImage],
    ])
      if ($('[data-key="' + k + '"]')) $('[data-key="' + k + '"]').closest('label').hidden = hide;
    if (id === 'reading')
      for (const el of all(
        'section:first-of-type input,section:first-of-type select,section:first-of-type button',
      ))
        el.disabled = !s.typography;
    if (id === 'world')
      for (const k of ['simple', 'expand']) $('[data-key="' + k + '"]').disabled = !s.world;
    if (id === 'check') {
      $('[data-act=report]').disabled = !report;
      $('[data-act=repair]').disabled = !s.repair || !s.enabled || !s.chat;
    }
    $('[data-act=revert]').hidden = !api.canUndo() || !!proposal || id === 'pins';
    $('aside').innerHTML = directory(b);
    for (const el of all('aside [data-page]'))
      if (el.dataset.page === id) el.setAttribute('aria-current', 'page');
    if (id === 'home') $('.catalog').innerHTML = directory(b, query);
  }
  function show(next, restore) {
    id = next;
    version++;
    proposal = null;
    draft = null;
    d.dataset.view = id;
    $('header strong').textContent = pages[id]?.[0] || '拾光设置';
    $('[data-act=back]').hidden = id === 'home';
    $('header label').hidden = id !== 'home';
    const b = api.get();
    body.innerHTML = view(id, b, api) || '';
    if (id === 'home') {
      $('#tui-query').value = query;
    } else if (id === 'pins') {
      draft = b.current.pins.slice();
      initialPins = draft.slice();
      body.innerHTML =
        note('点固定和上下移只整理顺序，不会执行脚本。同名且无法区分、缺少稳定标识的入口由原插件管理。') +
        '<div id="pin-list"></div><div class="actions">' +
        button('order', '应用顺序') +
        button('unpin', '恢复原序') +
        button('back', '取消') +
        '</div>';
      paintPins($('#pin-list'), draft);
    } else if (id === 'backup') {
      b.saved.forEach(({ name }, i) => {
        const row = document.createElement('div');
        row.className = 'saved';
        row.dataset.index = i;
        row.innerHTML =
          button('use', '') + button('rename', '改名') + button('clone', '复制') + button('remove', '删除');
        row.firstChild.textContent = name;
        $('#tui-saved').append(row);
      });
    }
    const keys = pages[id]?.[3];
    if (keys && id !== 'pins')
      body.insertAdjacentHTML(
        'beforeend',
        '<div class="reset">' + button('resetPage', '恢复本页默认') + '</div>',
      );
    if (id === 'check' && report) displayReport();
    if (id === 'colors')
      body.insertAdjacentHTML(
        'beforeend',
        '<div class="note">色值按当前主题的深浅版本独立保存。↶ 仅还原这一项。</div>',
      );
    if (restore)
      for (const n of restore.open) if (all('main details')[n]) all('main details')[n].open = true;
    refresh();
    body.scrollTop = restore?.top || 0;
    if (restore?.focus) $(restore.focus)?.focus({ preventScroll: true });
    else if (d.open) $('header button:not([hidden])')?.focus({ preventScroll: true });
  }
  function place() {
    return {
      id,
      top: body.scrollTop,
      open: all('main details')
        .map((el, i) => (el.open ? i : -1))
        .filter((i) => i >= 0),
      focus: document.activeElement?.dataset.page
        ? 'main [data-page="' + document.activeElement.dataset.page + '"]'
        : null,
    };
  }
  function go(next) {
    if (proposal) cancelProposal();
    if (id === 'pins' && !eq(draft, initialPins) && !confirm('放弃未应用的工具顺序？')) return;
    if (id !== next) stack.push(place());
    say('');
    show(next);
  }
  function back() {
    if (proposal) return cancelProposal();
    if (id === 'pins' && !eq(draft, initialPins) && !confirm('放弃未应用的工具顺序？')) return;
    const prev = stack.pop();
    if (prev) show(prev.id, prev);
    else d.close('back');
  }
  function commit(b, rebuild = false, key = '') {
    const snapshot = rebuild ? place() : null;
    const ok = api.change(b, key);
    $('[data-act=retry]').hidden = !!ok;
    if (rebuild) show(id, snapshot);
    else refresh();
    say(ok ? '已应用' : '保存失败，请重试或导出备份');
  }
  function color(k, value, drag = false) {
    const b = api.get(),
      s = b.current,
      slot = colorSlot(s, night());
    const map = (s.tints[slot] ??= {});
    if (value) map[k] = value.toLowerCase();
    else delete map[k];
    if (!Object.keys(map).length) delete s.tints[slot];
    commit(b, false, drag ? 'color-' + k : '');
  }
  function cancelProposal() {
    if (!proposal) return;
    $('#compare').remove();
    proposal = null;
    body.hidden = false;
    $('aside').inert = false;
    d.removeAttribute('data-preview');
    refresh();
    say('未应用预览');
  }
  function compare(next, title, onlyTheme = false) {
    const b = api.get(),
      s = b.current,
      t = next.current;
    const changed = Object.keys(t).filter((k) => !eq(s[k], t[k]));
    if (!changed.length && eq(b.saved, next.saved) && eq(b.stars, next.stars)) return say('与当前设置相同');
    const fmt = (k) => describe(k, s[k]) + ' → ' + describe(k, t[k]);
    const lines = changed.map(
      (k) => `<div class="diff"><b>${esc(fieldNames[k] || labels[k] || k)}</b><span>${fmt(k)}</span></div>`,
    );
    if (!eq(b.saved, next.saved))
      lines.push(`<div class="diff">替换已存方案　${b.saved.length} → ${next.saved.length} 套</div>`);
    if (!eq(b.stars, next.stars))
      lines.push(`<div class="diff">替换收藏　${b.stars.length} → ${next.stars.length} 项</div>`);
    if (resolveFormat(s) !== resolveFormat(t) && !changed.includes('format'))
      lines.push(
        `<div class="diff">跟随搭配　${formats[resolveFormat(s)]} → ${formats[resolveFormat(t)]}</div>`,
      );
    proposal = next;
    body.hidden = true;
    $('aside').inert = true;
    d.dataset.preview = '';
    const area = document.createElement('div');
    area.id = 'compare';
    area.innerHTML = `<h4>${esc(title)}</h4>${preview}${lines.join('')}${note('预览尚未保存。本地背景保持不变。')}<div class="actions">${button('apply', '应用所列更改')}${onlyTheme && s.theme !== t.theme ? button('onlyTheme', '只换配色') : ''}${button('cancel', '取消预览')}</div>`;
    $('.shell').append(area);
    const sample = area.querySelector('.sample');
    const vals = tokens(t, night());
    for (const [k, v] of Object.entries(vals)) sample.style.setProperty('--tui-' + k, v);
    sample.style.background = vals.bg;
    sample.style.paddingInline = t.gutter + 'px';
    $('[data-act=revert]').hidden = true;
    say('请核对将改变的项目');
    area.querySelector('[data-act=cancel]').focus({ preventScroll: true });
  }
  function displayReport() {
    $('#tui-result').textContent =
      '当前阶段　' +
      ({ idle: '空闲', pending: '生成中', stopped: '已停止', ended: '已结束' }[report.phase] ||
        report.phase) +
      '\n已识别　' +
      (report.detected.join('、') || '未检测到组件') +
      '\n已修正　' +
      report.adjusted +
      '\n' +
      report.messages
        .map(
          (m) =>
            '#' +
            m.id +
            '　源 ' +
            (m.sourceLength ?? '?') +
            ' / 显示 ' +
            m.renderedLength +
            '　' +
            (m.flags.join('；') || '未发现明显异常'),
        )
        .join('\n');
  }

  d.addEventListener('input', (e) => {
    const t = e.target,
      k = t.dataset.key,
      b = api.get();
    if (t.id === 'tui-query') {
      query = t.value;
      $('.catalog').innerHTML = directory(b, query);
      return;
    }
    if (t.dataset.hex) {
      t.setAttribute('aria-invalid', String(!parseHex(t.value)));
      say(parseHex(t.value) ? '按回车或离开输入框应用' : '请输入 3 或 6 位十六进制色值');
      return;
    }
    if (t.dataset.color) return color(t.dataset.color, t.value, true);
    if (!k) return;
    if (k === 'hideBar') b.current.layout = t.checked ? 'focus' : 'full';
    else b.current[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? Number(t.value) : t.value;
    if (k === 'background' && t.value !== 'theme' && b.current.opacity === 100)
      b.current.opacity = defaults.opacity;
    commit(b, false, t.type === 'range' ? k : '');
    if (k === 'enabled' && !t.checked) d.close();
    if (k === 'navigation' && t.value === 'native') say('已切回原生顶栏，可从扩展进入拾光');
  });
  d.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.dataset.hex && !e.isComposing) {
      e.preventDefault();
      e.target.blur();
    }
  });
  d.addEventListener('change', async (e) => {
    const t = e.target,
      v = version;
    try {
      if (t.dataset.hex) {
        const val = parseHex(t.value),
          k = t.dataset.hex;
        if (!val) {
          t.setAttribute('aria-invalid', 'true');
          say('格式不正确，仍保留原色');
          return;
        }
        t.value = val;
        t.removeAttribute('aria-invalid');
        color(k, val);
        return;
      }
      if (t.id === 'tui-family') {
        const b = api.get();
        b.current.custom = t.value.trim();
        commit(b);
      }
      if (t.id === 'tui-file' && t.files[0]) {
        if (t.files[0].size > 512000) throw Error();
        const text = await t.files[0].text();
        if (v === version && d.open) $('#tui-import').value = text;
      }
      if (t.id === 'tui-pic' && t.files[0]) {
        const data = await picture(t.files[0]);
        if (v === version && d.open) {
          api.setPhoto(data);
          const next = api.get();
          next.current.background = 'photo';
          if (next.current.opacity === 100) next.current.opacity = defaults.opacity;
          commit(next);
          t.value = '';
          api.resetUndo();
          refresh();
          say('已设置背景，请调整遮罩');
        }
      }
    } catch {
      say('文件、大小或字体名称无效');
    }
  });
  d.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const a = btn.dataset,
      b = api.get(),
      s = b.current,
      j = Number(btn.parentElement.dataset.index),
      item = b.saved[j];
    try {
      if (a.page) {
        const term = id === 'home' ? query.trim() : '';
        go(a.page);
        if (term) {
          const target = all('main .row,main .range,main summary,main .tint,main .destination').find((el) =>
            el.textContent.includes(term),
          );
          if (target) {
            for (let n = target.parentElement; n && n !== body; n = n.parentElement)
              if (n.tagName === 'DETAILS') n.open = true;
            target.classList.add('tui-found');
            target.scrollIntoView({ block: 'center' });
          }
        }
        return;
      }
      if (a.op) {
        const i = draft.indexOf(a.pin);
        if (a.op === 'add' && i < 0) draft.push(a.pin);
        if (a.op === 'remove' && i >= 0) draft.splice(i, 1);
        if (['up', 'down'].includes(a.op) && i >= 0) {
          const n = i + (a.op === 'up' ? -1 : 1);
          if (n >= 0 && n < draft.length) [draft[i], draft[n]] = [draft[n], draft[i]];
        }
        paintPins($('#pin-list'), draft);
        say('尚未应用顺序');
        return;
      }
      if (a.nudge) {
        const el = $('input[data-key="' + a.for + '"]');
        if (+a.nudge < 0) el.stepDown();
        else el.stepUp();
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (a.clear) return color(a.clear, null);
      if (a.edition) {
        useEdition(s, a.edition);
        return compare(b, '采用「' + editions[a.edition][0] + '」', true);
      }
      if (a.layout) {
        Object.assign(s, layouts[a.layout][2]);
        return compare(b, layouts[a.layout][0]);
      }
      if (a.theme) {
        s.theme = a.theme;
        return commit(b);
      }
      if (a.format || a.turn) {
        if (a.format) s.format = a.format;
        else s.turn = a.turn;
        return commit(b);
      }
      if (a.star) {
        b.stars = b.stars.includes(a.star) ? b.stars.filter((x) => x !== a.star) : [...b.stars, a.star];
        return commit(b);
      }
      switch (a.act) {
        case 'close':
          if (id === 'pins' && !eq(draft, initialPins) && !confirm('放弃未应用的工具顺序？')) return;
          return d.close('back');
        case 'back':
          return back();
        case 'retry': {
          const ok = api.retry();
          say(ok ? '已请求保存' : '仍无法保存，请导出备份');
          btn.hidden = !!ok;
          return;
        }
        case 'read':
          if (!s.chat || !s.enabled) return say('请先启用拾光与聊天界面适配');
          d.close('reader');
          return;
        case 'revert': {
          const ok = api.undo();
          show(id, place());
          say(ok ? '已撤销上次更改' : '保存失败，请检查备份');
          return;
        }
        case 'order':
          s.pins = draft.slice();
          initialPins = draft.slice();
          commit(b);
          return back();
        case 'unpin':
          draft = [];
          paintPins($('#pin-list'), draft);
          say('应用后将恢复原序');
          return;
        case 'cancel':
          return cancelProposal();
        case 'apply':
        case 'onlyTheme': {
          const next = proposal;
          if (!next) return;
          cancelProposal();
          if (a.act === 'onlyTheme') s.theme = next.current.theme;
          const target = a.act === 'onlyTheme' ? b : next;
          commit(target, true);
          if (!target.current.enabled) d.close();
          return;
        }
        case 'clearColors':
          delete s.tints[colorSlot(s, night())];
          return commit(b);
        case 'clearPic':
          api.setPhoto('');
          $('#tui-pic').value = '';
          api.resetUndo();
          refresh();
          say('已移除背景');
          return;
        case 'save':
        case 'clone':
        case 'rename': {
          const name = $('#tui-name').value.trim();
          if (!nameOK(name) || b.saved.some((x) => x.name === name)) return say('请填写不重复的简短名称');
          if (a.act === 'rename') item.name = name;
          else b.saved.push({ name, value: settings(a.act === 'clone' ? item.value : s) });
          return commit(b, true);
        }
        case 'remove':
          if (confirm('删除这个已存方案？')) {
            b.saved.splice(j, 1);
            commit(b, true);
          }
          return;
        case 'use':
          b.current = { ...item.value, enabled: true };
          return compare(b, '应用个人方案');
        case 'scan':
        case 'repair': {
          const fix = a.act === 'repair' && s.enabled && s.chat && s.repair;
          report = inspect(api.logs, fix);
          stamp = api.logs.log.at(-1);
          displayReport();
          refresh();
          say(fix ? '已按可确认的范围修复' : '检查完成，未更改字色');
          return;
        }
        case 'report':
          if (!report || stamp !== api.logs.log.at(-1)) return say('报告已过期，请重新检查');
          return download('studio-check', report);
        case 'plain':
          $('#tui-result').textContent = visibleText() || '没有可确认的普通段落。';
          return;
        case 'undo':
          unfix();
          say('已撤销字色修正');
          return;
        case 'legacy':
          return download('studio-before-2', JSON.parse(api.legacy()));
        case 'export':
          return download('studio-settings', b);
        case 'copy':
          $('#tui-import').value = JSON.stringify(b, null, 2);
          $('#tui-import').select();
          return;
        case 'import': {
          const str = $('#tui-import').value;
          if (str.length > 512000) throw Error();
          const raw = JSON.parse(str);
          if (!raw?.current && raw?.version !== 0) throw Error();
          return compare(config(raw, api.hasPhoto()), '导入备份并替换所列设置');
        }
        case 'resetPage':
          for (const k of pages[id][3].split(' ')) s[k] = structuredClone(defaults[k]);
          return compare(b, '恢复本页默认');
        case 'reset':
          b.current = settings({});
          return compare(b, '恢复当前设置');
        case 'wipe':
          if (confirm('清除 ' + b.saved.length + ' 个个人方案、收藏和本地背景？此操作不能撤销。')) {
            api.setPhoto('');
            commit(config(), true);
            api.resetUndo();
            refresh();
          }
          return;
      }
    } catch (err) {
      console.warn('[拾光]', err.name, err.message.slice(0, 100));
      say('未应用，请检查版本、名称、数值或方案数量');
    }
  });
  for (const event of ['mousedown', 'touchstart', 'pointerdown'])
    d.addEventListener(event, (e) => e.stopPropagation(), { passive: true });
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (id === 'home' && query) {
      query = '';
      $('#tui-query').value = '';
      refresh();
    } else back();
  });
  d.addEventListener(
    'close',
    () => {
      version++;
      d.remove();
      api.close(d.returnValue);
      if (d.returnValue === 'reader') api.read();
    },
    { once: true },
  );
  document.body.append(d);
  show(pages[api.tab] ? api.tab : 'home');
  say(api.warning || '单项调整即时生效');
  d.showModal();
}
