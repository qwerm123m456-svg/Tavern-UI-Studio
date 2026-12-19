// Each palette: canvas, raised surface, ink, muted, accent, speech, outline.
export const themes = {
  plain: [
    '素墨',
    'Paper',
    '文',
    10,
    'wenkai',
    '1b201f 252e2b e8efeb bccac3 a2dec7 ddd2aa 7f9488',
    'faf9f6 ffffff 282b2b 646963 376455 475f50 a6aaa2',
  ],
  neon: [
    '雨巷',
    'Neon',
    '∿',
    10,
    'sans',
    '101326 1e203a ebeafb b9b8d8 8ae5f6 f5bbef 8075a6',
    'f2effb fdfaff 24253a 5f536b 4845a1 8a357d 9b93af',
  ],
  obsidian: [
    '曜石',
    'Obsidian',
    '◒',
    12,
    'sans',
    '12191f 1b272e e4ebe9 a9bdc5 99dfce f3d6a1 718790',
    'e9eef0 f8fbfc 17242a 475e64 11675f 195c73 819497',
  ],
  aurora: [
    '极光',
    'Aurora',
    '✧',
    18,
    'sans',
    '111b35 202e50 f0f5ff b9c9ec 95e2ff dcc9ff 7388b0',
    'e6ecff f6f8ff 172956 485c88 3855a1 634599 8392b6',
  ],
  chronicle: [
    '物语',
    'Chronicle',
    '❧',
    5,
    'wenkai',
    '26211d 332d27 f4e6cd ccbba2 eabb86 f1cd9b 947e69',
    'faf7f1 fffdf9 322d2b 74615a 9f332b 863a32 a88c7a',
  ],
  reverie: [
    '幻梦',
    'Reverie',
    '✿',
    20,
    'round',
    '271c31 392a43 fdefff dec2db ffafd5 fcd3ac 987a9e',
    'fff1f5 fff9fb 47293f 79516e a1356b 7b447e a87d99',
  ],
  nocturne: [
    '夜曲',
    'Nocturne',
    '♢',
    7,
    'serif',
    '0b1917 142925 f4ebd5 b4cbbe e5c37f b9e2c9 778e81',
    'e7eee6 faf9ef 1c352b 445e50 805621 285b48 7b9383',
  ],
  porcelain: [
    '白瓷',
    'Porcelain',
    '◫',
    14,
    'system',
    '172331 203144 edf5ff bacce0 9ec7fe b1dcff 768ba5',
    'eef3f8 ffffff 172942 495e75 225a9e 205985 8496aa',
  ],
};
export const fonts = {
  wenkai: '"TUI WenKai","Kaiti SC","KaiTi",serif',
  sans: 'Inter,"Noto Sans SC","Microsoft YaHei UI","PingFang SC",system-ui,sans-serif',
  serif: '"Source Serif 4","Noto Serif SC","Songti SC",STSong,SimSun,Georgia,serif',
  round: 'ui-rounded,"HarmonyOS Sans SC","Yuanti SC","Microsoft YaHei",system-ui,sans-serif',
  system: 'system-ui,sans-serif',
  mono: 'ui-monospace,Consolas,"Cascadia Mono",monospace',
};
export const areas = {
  world: '世界书',
  character: '角色与群组',
  preset: '预设与提示词',
  regex: '正则',
  extensions: '扩展管理',
  api: '连接与模型',
  persona: '用户身份',
  settings: '偏好与背景',
  context: '上下文与记忆',
  popup: '弹窗与会话',
  parallel: '并行对话',
  helper: '酒馆助手',
  white: '小白 X',
  twin: '双马尾',
  cards: '预设卡片',
};
export const limits = {
  gutter: [0, 24, 1],
  avatarSize: [24, 56, 2],
  size: [12, 24, 1],
  uiSize: [12, 20, 1],
  weight: [300, 800, 50],
  line: [1.3, 2.2, 0.05],
  paragraph: [0, 24, 1],
  spacing: [-0.5, 3, 0.1],
  indent: [0, 3, 0.5],
  scale: [1, 1.8, 0.05],
  radius: [0, 28, 1],
  opacity: [0, 100, 1],
};
export const defaults = {
  theme: 'plain',
  navigation: 'dual',
  composer: 'fold',
  wideComposer: 'auto',
  edition: 'paper',
  format: 'auto',
  turn: 'scroll',
  mode: 'native',
  layout: 'full',
  avatar: 'auto',
  density: 'normal',
  simple: true,
  illustration: true,
  tools: 'quiet',
  speed: 'balanced',
  uiFont: 'system',
  bodyFont: 'theme',
  speechFont: 'inherit',
  titleFont: 'theme',
  codeFont: 'mono',
  custom: '',
  gutter: 6,
  avatarSize: 32,
  size: 17,
  uiSize: 15,
  weight: 400,
  line: 1.75,
  paragraph: 8,
  spacing: 0,
  indent: 0,
  scale: 1.25,
  background: 'theme',
  opacity: 58,
  radius: 12,
  roundOverride: false,
  shadow: true,
  enabled: true,
  typography: true,
  chat: true,
  watch: true,
  repair: false,
  expand: false,
  overrides: {},
  tints: {},
  pins: [],
  ...Object.fromEntries(Object.keys(areas).map((k) => [k, true])),
};
export const enums = {
  background: ['theme', 'host', 'photo'],
  theme: Object.keys(themes),
  navigation: ['dual', 'native', 'side'],
  composer: ['fold', 'strip', 'native'],
  wideComposer: ['auto', 'fold', 'strip', 'native'],
  edition: ['paper', 'clear', 'story', 'scene', 'notes', 'lanes'],
  format: ['auto', 'novel', 'bubble', 'compact'],
  turn: ['scroll', 'vertical', 'horizontal'],
  mode: ['native', 'system', 'light', 'dark'],
  layout: ['full', 'compact', 'focus', 'bubble'],
  avatar: ['auto', 'top', 'side', 'none'],
  density: ['tight', 'normal', 'loose'],
  tools: ['normal', 'always', 'quiet'],
  speed: ['balanced', 'reduced', 'fine'],
};
for (const key of ['uiFont', 'bodyFont', 'speechFont', 'titleFont', 'codeFont'])
  enums[key] = ['theme', 'inherit', 'custom', ...Object.keys(fonts)];
export const colorLabels = {
  bg: '底色',
  surface: '面板',
  ink: '正文',
  accent: '强调',
  speech: '对白',
  quote: '引用',
};
const fail = () => {
  throw Error('格式、版本或参数不符合规范');
};
const record = (o) =>
  o && typeof o === 'object' && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;
export function nameOK(x) {
  return (
    typeof x === 'string' &&
    /^[\p{L}\p{N} _.-]{1,28}$/u.test(x) &&
    !!x.trim() &&
    !['__proto__', 'constructor', 'prototype'].includes(x)
  );
}
function validateColors(v) {
  if (!record(v)) fail();
  for (const [t, c] of Object.entries(v)) {
    if (!Object.hasOwn(colorLabels, t) || typeof c !== 'string' || !/^#[a-f0-9]{6}$/i.test(c)) fail();
  }
}
export function settings(input) {
  if (!record(input)) fail();
  for (const [k, v] of Object.entries(input)) {
    if (!Object.hasOwn(defaults, k)) fail();
    if (Object.hasOwn(enums, k)) {
      if (!enums[k].includes(v)) fail();
    } else if (Object.hasOwn(limits, k)) {
      const [a, b, step] = limits[k];
      if (
        !Number.isFinite(v) ||
        v < a ||
        v > b ||
        Math.abs((v - a) / step - Math.round((v - a) / step)) > 1e-6
      )
        fail();
    } else if (k === 'custom') {
      if (v !== '' && !nameOK(v)) fail();
    } else if (k === 'pins') {
      if (
        !Array.isArray(v) ||
        v.length > 32 ||
        new Set(v).size !== v.length ||
        v.some((x) => typeof x !== 'string' || !/^p[0-9a-f]{16}$/.test(x))
      )
        fail();
    } else if (k === 'tints') {
      if (!record(v)) fail();
      for (const [id, map] of Object.entries(v)) {
        if (!Object.hasOwn(themes, id.slice(0, -1)) || !/[01]$/.test(id)) fail();
        validateColors(map);
      }
    } else if (k === 'overrides') {
      validateColors(v);
    } else if (typeof v !== 'boolean') fail();
  }
  return {
    ...defaults,
    ...input,
    overrides: { ...input.overrides },
    pins: [...(input.pins || [])],
    tints: structuredClone(input.tints || {}),
  };
}
export function config(raw = { version: 1 }, hasPhoto = false) {
  if (!record(raw)) fail();
  if (raw.version === 0 && Object.keys(raw).every((k) => ['version', 'theme', 'layout'].includes(k)))
    raw = { version: 1, current: { theme: raw.theme, layout: raw.layout } };
  if (
    ![1, 2].includes(raw.version) ||
    Object.keys(raw).some((k) => !['version', 'current', 'saved', 'stars'].includes(k))
  )
    fail();
  const { current = {}, saved = [], stars = [] } = raw;
  if (
    !Array.isArray(saved) ||
    saved.length > 20 ||
    !Array.isArray(stars) ||
    stars.length > Object.keys(themes).length ||
    stars.some((x) => !Object.hasOwn(themes, x))
  )
    fail();
  function upgrade(value) {
    const s = settings(value);
    // Old backups did not identify the image source. Keep an existing local
    // picture, without ever revealing a previously hidden host wallpaper.
    if (!Object.hasOwn(value, 'background')) {
      if (hasPhoto) s.background = 'photo';
      else if (s.opacity === 100) s.opacity = defaults.opacity;
    }
    if (raw.version === 1) {
      if (s.layout === 'bubble' && s.format === 'auto') s.format = 'bubble';
      if (s.format === 'compact' || (s.edition === 'lanes' && s.format === 'auto')) {
        s.format = 'novel';
        s.density = 'tight';
      }
    }
    if (Object.keys(s.overrides).length) {
      const night = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
      s.tints[colorSlot(s, night)] = s.overrides;
      s.overrides = {};
    }
    return s;
  }
  const names = new Set();
  return {
    version: 2,
    current: upgrade(current),
    stars: [...new Set(stars)],
    saved: saved.map((x) => {
      if (!record(x) || Object.keys(x).length !== 2 || !nameOK(x.name) || names.has(x.name)) fail();
      names.add(x.name);
      return { name: x.name, value: upgrade(x.value) };
    }),
  };
}
export function colorSlot(s, night) {
  const dark =
    s.mode === 'native'
      ? ['obsidian', 'aurora', 'nocturne', 'neon'].includes(s.theme)
      : s.mode === 'system'
        ? night
        : s.mode === 'dark';
  return s.theme + (dark ? '1' : '0');
}
export function palette(s, night) {
  const t = themes[s.theme],
    slot = colorSlot(s, night),
    dark = slot.endsWith('1');
  const [bg, surface, ink, muted, accent, speech, edge] = t[dark ? 5 : 6].split(' ').map((x) => '#' + x);
  return {
    bg,
    surface,
    ink,
    muted,
    accent,
    speech,
    edge,
    quote: muted,
    danger: dark ? '#ffacac' : '#a52938',
    ...s.tints?.[slot],
    ...s.overrides,
    dark,
  };
}
export function ratio(a, b) {
  function lum(c) {
    const [r, g, t] = (
      typeof c === 'string'
        ? c
            .slice(1)
            .match(/../g)
            .map((x) => parseInt(x, 16))
        : c
    )
      .map((x) => x / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * t;
  }
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function tokens(s, night) {
  const p = palette(s, night),
    t = themes[s.theme],
    f = (k) => {
      let a = s[k];
      return a === 'inherit'
        ? 'inherit'
        : a === 'theme'
          ? fonts[t[4]]
          : a === 'custom' && s.custom
            ? `"${s.custom}",${k === 'codeFont' ? fonts.mono : fonts.system}`
            : fonts[a] || fonts.system;
    };
  return {
    ...p,
    ui: f('uiFont'),
    body: f('bodyFont'),
    dialogue: f('speechFont'),
    heading: f('titleFont'),
    code: f('codeFont'),
    round: (s.roundOverride ? s.radius : t[3]) + 'px',
    pad: s.gutter + 'px',
    av: s.avatarSize + 'px',
    gap: { tight: 5, normal: 10, loose: 16 }[s.density] + 'px',
    size: s.size + 'px',
    base: s.uiSize + 'px',
    weight: s.weight,
    line: s.line,
    para: s.paragraph + 'px',
    track: s.spacing + 'px',
    indent: s.indent + 'em',
    scale: s.scale,
    opacity: s.opacity + '%',
    shadow: s.shadow && s.speed !== 'reduced' ? `0 3px ${s.speed === 'fine' ? 18 : 9}px #09112115` : 'none',
  };
}
