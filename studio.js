import { navigations } from './navigator.js';
import { formats, turns, editionCards, options, useEdition } from './editions.js';
import {
  themes,
  limits,
  areas,
  defaults,
  colorLabels,
  config,
  settings,
  tokens,
  palette,
  ratio,
  nameOK,
} from './design.js';
import { inspect, visibleText, unfix } from './diagnostics.js';
const tabs = ['外观', '布局', '字体', '页面', '兼容', '性能', '诊断', '备份'];
const layouts = {
  full: ['满幅阅读', '头像置顶，正文通栏'],
  compact: ['紧凑经典', '保留侧边头像'],
  focus: ['沉浸阅读', '收起顶栏，输入区退出'],
  bubble: ['聊天气泡', '轻柔区分双方'],
};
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
  opacity: '背景遮罩 %',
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
      return `<label class="range"><span>${labels[k]}</span><input type="range" min="${a}" max="${b}" step="${c}" data-key="${k}"><output data-num="${k}"></output></label>`;
    })
    .join('');
const preview = `<div class="sample"><div><strong>林汐</strong><small>21:06</small></div><p>暮色落在港湾，风吹过来。<br><q>我们明天再出发吧。</q></p></div>`;
const group = (title, content) => `<h4>${title}</h4><section>${content}</section>`;
const note = (t) => `<p class="note">${t}</p>`;
const views = [
  () =>
    group('体验方案', editionCards()) +
    note('方案带有默认配色，不会覆盖手选的对话显示。下方可单独换色。') +
    '<h4>主题</h4>' +
    `<div class="swatches">${Object.entries(themes)
      .map(
        ([id, [name, en, icon]]) =>
          `<div><button data-theme="${id}"><b>${name}</b><small>${en}</small></button><button data-star="${id}" aria-label="收藏${name}"></button></div>`,
      )
      .join('')}</div>` +
    preview +
    select('mode', '明暗模式', { native: '主题原色', system: '跟随系统', light: '浅色', dark: '深色' }) +
    `<p id="tui-ratio"></p><details><summary>调色与材质</summary><div class="colors">${Object.entries(
      colorLabels,
    )
      .map(([k, l]) => `<label>${l}<input type="color" data-color="${k}"></label>`)
      .join(
        '',
      )}</div>${button('clearColors', '还原调色')}${toggle('roundOverride', '自定义圆角')}${ranges(['radius'])}${toggle('shadow', '轻阴影')}</details>
 <details><summary>本地背景图片</summary>${note('图片会缩小后保存在当前账号设置，不包含在导出文件中。选择图片后可调低遮罩。')}<input type="file" id="tui-pic" accept="image/png,image/jpeg,image/webp">${ranges(['opacity'])}${button('clearPic', '移除图片')}</details>` +
    group(
      '我的方案',
      `<input id="tui-name" maxlength="28" placeholder="方案名称" aria-label="方案名称">${button('save', '另存当前方案')}<div id="tui-saved"></div>${note('方案同时保留排版与页面开关。重命名或复制时，先在上面填写新名称。')}`,
    ),
  () =>
    select('navigation', '导航方式', navigations) +
    note('原生顶栏常驻时，通过扩展 → 拾光 → 布局切换回来。双入口左侧为原生工具，右侧为侧栏。') +
    group('对话显示', options('format', formats)) +
    group('净读翻页', options('turn', turns)) +
    note('聊天始终上下滚动。点手机顶栏的会话名进入净读，按屏翻阅仅在净读中生效。') +
    toggle('chat', '聊天界面适配') +
    select('composer', '手机输入栏', { fold: '收进 ＋', strip: '单行快捷栏', native: '原生排列' }) +
    note(
      '点输入框左边的 ＋ 展开聊天菜单、魔法棒和插件。点输入框或按 Esc 收起。单行模式可左右滑动快捷按钮。',
    ) +
    toggle('simple', '收起世界书低频管理项') +
    toggle('illustration', '主题风景插画') +
    `<div class="layouts">${Object.entries(layouts)
      .map(
        ([k, [name, desc]]) =>
          `<button data-layout="${k}"><span class="mock"><i></i><b></b><b></b></span><strong>${name}</strong><small>${desc}</small></button>`,
      )
      .join('')}</div>` +
    group(
      '消息与留白',
      select('avatar', '头像位置', { auto: '跟随布局', top: '顶部', side: '侧边', none: '隐藏' }) +
        ranges(['avatarSize', 'gutter']) +
        select('density', '消息密度', { tight: '紧凑', normal: '标准', loose: '宽松' }) +
        select('tools', '消息按钮', { normal: '原生策略', always: '常亮', quiet: '折叠到更多' }),
    ) +
    note(
      '轻触顶部风景进入临时净读，点「写消息」恢复输入，或点「返回」。点消息右侧的 ··· 可展开编辑和时间。点顶部菜单唤出酒馆原生工具栏。沉浸阅读不隐藏发送栏。点击输入栏左侧「退出」即可恢复满幅阅读。',
    ),
  () =>
    toggle('typography', '独立正文排版') +
    preview +
    group(
      '字体分配',
      ['uiFont', 'bodyFont', 'speechFont', 'titleFont', 'codeFont']
        .map((k) => select(k, labels[k], typefaces))
        .join('') +
        `<input id="tui-family" aria-label="本地字体名称" maxlength="28" placeholder="本机字体名，如 宋体">` +
        note(
          '输入已安装字体名，再在上方选择「自定义」。文楷仅在选用时从本地加载。缺字由系统回退，不联网。',
        ),
    ) +
    group(
      '阅读节奏',
      ranges(['size', 'uiSize', 'weight', 'line', 'paragraph', 'spacing', 'indent', 'scale']),
    ),
  () =>
    `<div class="page-sample"><b>世界书</b><span>⌕　搜索条目</span><div>⌄　北岸灯塔　 ·　优先级 100</div></div>` +
    group(
      '原生页面',
      Object.keys(areas)
        .slice(0, 10)
        .map((k) => toggle(k, areas[k]))
        .join('') + toggle('expand', '加高世界书正文编辑框'),
    ) +
    note('展开条目显示插入参数和操作。使用内容旁的原生放大按钮编辑。'),
  () =>
    group(
      '组件适配',
      Object.keys(areas)
        .slice(10)
        .map((k) => toggle(k, areas[k]))
        .join(''),
    ) +
    group(
      '可读性',
      toggle('repair', '检查时修正冲突的行内字色') +
        note(
          '仅检查最近可用的 12 条，修正限定为普通段落内、背景可计算、无子元素的实体字色。复杂背景与嵌入内容需人工复核。',
        ) +
        button('scan', '立即检查') +
        button('undo', '撤销字色修正'),
    ),
  () =>
    group(
      '渲染',
      select('speed', '效果', { balanced: '均衡', reduced: '轻量 · 无动效', fine: '精致' }) +
        toggle('watch', '生命周期记录') +
        note('只维护最近 40 条事件的类型、序号与相对时间，不记录正文，不逐字扫描。系统减少动效设置优先。'),
    ),
  () =>
    note('只检查当前视图附近的末尾消息。空白不等于正则错误；无原始正文时无法恢复。') +
    `<div class="actions">${button('scan', '运行检查')}${button('report', '导出诊断')}${button('plain', '末条可见纯文本')}</div><pre id="tui-result" tabindex="0"></pre>`,
  () =>
    group(
      '本账号配置',
      note('备份包含当前设置、收藏和自定义方案，不含图片、正文或诊断。导入会替换当前设置。') +
        button('export', '导出 JSON') +
        button('copy', '显示备份文本') +
        `<input id="tui-file" type="file" accept="application/json,.json" aria-label="选择备份"><textarea id="tui-import" rows="4" aria-label="配置 JSON" placeholder="粘贴 JSON 或选择文件"></textarea>` +
        button('import', '校验并导入'),
    ) +
    group(
      '重置',
      button('reset', '仅恢复当前方案') +
        button('wipe', '清除全部并恢复默认') +
        note('关闭总开关即可还原宿主界面。彻底移除请在酒馆扩展管理内停用或卸载。'),
    ),
];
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
export function studio(api) {
  const d = document.createElement('dialog');
  d.id = 'tui-studio';
  d.setAttribute('aria-label', '拾光界面工作室');
  d.innerHTML = `<header><span class="brand">◈</span><div><strong>拾光</strong><small>UI STUDIO　/　1.1</small></div>${toggle('enabled', '启用')}${button('close', '完成')}</header><nav>${tabs.map((x, i) => `<button data-tab="${i}">${x}</button>`).join('')}</nav><main></main><footer><span role="status"></span>${button('native', '还原原生')}</footer>`;
  const $ = (s) => d.querySelector(s),
    all = (s) => Array.from(d.querySelectorAll(s)),
    say = (x) => ($('[role=status]').textContent = x);
  let tab = 0,
    report,
    version = 0;
  const night = () => matchMedia('(prefers-color-scheme:dark)').matches;
  function refresh() {
    const { current: s, stars } = api.get(),
      p = palette(s, night());
    for (const [k, v] of Object.entries(tokens(s, night()))) d.style.setProperty('--tui-' + k, v);
    d.style.colorScheme = p.dark ? 'dark' : 'light';
    d.dataset.speed = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'reduced' : s.speed;
    for (const input of all('[data-key]')) {
      const v = s[input.dataset.key];
      if (input.type === 'checkbox') input.checked = v;
      else if (document.activeElement !== input) input.value = v;
    }
    for (const o of all('[data-num]')) o.value = s[o.dataset.num];
    for (const b of all('[data-theme]')) {
      const id = b.dataset.theme,
        c = palette({ ...s, theme: id, overrides: {} }, night());
      b.style.cssText = `--art:url("${new URL(`art/${id === 'plain' ? 'chronicle' : id === 'neon' ? 'aurora' : id}.svg`, import.meta.url).href}");--paper:${c.bg};--text:${c.ink};--paint:${c.accent};--tone:${c.surface}`;
      b.setAttribute('aria-pressed', id === s.theme);
      let star = b.nextElementSibling;
      star.style.color = c.accent;
      star.textContent = stars.includes(id) ? '★' : '☆';
      star.setAttribute('aria-pressed', stars.includes(id));
    }
    for (const key of ['edition', 'format', 'turn'])
      for (const b of all('[data-' + key + ']'))
        b.setAttribute('aria-pressed', String(s[key] === b.dataset[key]));
    for (const b of all('[data-layout]')) b.setAttribute('aria-pressed', s.layout === b.dataset.layout);
    for (const c of all('[data-color]')) c.value = p[c.dataset.color];
    if ($('#tui-family') && document.activeElement !== $('#tui-family')) $('#tui-family').value = s.custom;
    const scores = ['ink', 'speech', 'accent', 'quote', 'muted'].map((k) =>
      Math.min(ratio(p[k], p.bg), ratio(p[k], p.surface)),
    );
    if ($('#tui-ratio'))
      $('#tui-ratio').textContent =
        `正文 ${scores[0].toFixed(1)} : 1　·　对白 ${scores[1].toFixed(1)} : 1${api.hasPhoto() ? '　图片需复核' : ''}`;
    if (Math.min(...scores) < 4.5) say('有文字对比度低于 4.5 : 1');
  }
  function show(i) {
    tab = i;
    version++;
    for (const b of all('[data-tab]')) b.setAttribute('aria-pressed', Number(b.dataset.tab) === tab);
    const body = $('main');
    body.innerHTML = views[tab]();
    body.scrollTop = 0;
    refresh();
    if ($('#tui-saved'))
      api.get().saved.forEach(({ name }, j) => {
        const row = document.createElement('div');
        row.className = 'saved';
        row.dataset.index = j;
        row.innerHTML =
          button('use', '') + button('rename', '改名') + button('clone', '复制') + button('remove', '删除');
        row.firstChild.textContent = name;
        $('#tui-saved').append(row);
      });
  }
  function commit(book, rerender = false) {
    api.change(book);
    say(book.current.enabled ? '即时预览 · 已请求保存' : '已还原原生界面');
    if (rerender) show(tab);
    else refresh();
  }
  function result(text) {
    if (tab !== 6) show(6);
    $('#tui-result').textContent = text;
  }
  d.addEventListener('input', (e) => {
    const t = e.target,
      b = api.get(),
      k = t.dataset.key;
    if (t.dataset.color) b.current.overrides[t.dataset.color] = t.value;
    else if (k)
      b.current[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? Number(t.value) : t.value;
    else return;
    commit(b);
    if (k === 'enabled' && !t.checked) d.close();
  });
  d.addEventListener('change', async (e) => {
    const t = e.target,
      v = version;
    try {
      if (t.id === 'tui-family') {
        const b = api.get();
        b.current.custom = t.value.trim();
        commit(b);
      }
      if (t.id === 'tui-file' && t.files[0]) {
        if (t.files[0].size > 130000) throw Error();
        const text = await t.files[0].text();
        if (v === version && d.open) $('#tui-import').value = text;
      }
      if (t.id === 'tui-pic' && t.files[0]) {
        const data = await picture(t.files[0]);
        if (v === version && d.open) {
          api.setPhoto(data);
          say('图片已保存，可降低遮罩查看');
          refresh();
        }
      }
    } catch {
      say('文件、大小或字体名不符合要求');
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
      if (a.tab) return show(+a.tab);
      if (a.edition) {
        useEdition(s, a.edition);
        return commit(b);
      }
      if (a.format || a.turn) {
        if (a.format) s.format = a.format;
        else s.turn = a.turn;
        return commit(b);
      }
      if (a.theme) {
        if (a.theme === s.theme) return;
        s.theme = a.theme;
        s.overrides = {};
        s.roundOverride = false;
        return commit(b);
      }
      if (a.star) {
        b.stars = b.stars.includes(a.star) ? b.stars.filter((x) => x !== a.star) : [...b.stars, a.star];
        return commit(b);
      }
      if (a.layout) {
        if (a.layout === 'bubble') s.format = 'auto';
        if (a.layout === 'full' && s.format === 'bubble') s.format = 'novel';
        s.layout = a.layout;
        s.chat = true;
        return commit(b);
      }
      switch (a.act) {
        case 'close':
          return d.close();
        case 'native':
          s.enabled = false;
          commit(b);
          return d.close();
        case 'clearColors':
          s.overrides = {};
          return commit(b);
        case 'clearPic':
          api.setPhoto('');
          say('图片已移除');
          return refresh();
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
          if (confirm('删除这个方案？')) {
            b.saved.splice(j, 1);
            commit(b, true);
          }
          return;
        case 'use':
          b.current = { ...item.value, enabled: true };
          return commit(b, true);
        case 'scan':
        case 'report': {
          report = inspect(api.logs, s.enabled && s.chat && s.repair);
          const text =
            `阶段：${report.phase}　监听 ${report.listeners}　修正 ${report.adjusted}\n已识别：${report.detected.join('、') || '暂无已挂载组件'}\n` +
            report.messages
              .map(
                (m) =>
                  `\n#${m.id}　源 ${m.sourceLength ?? '?'} / 显示 ${m.renderedLength}　最低 ${m.minContrast ?? '—'}\n${m.flags.join('；') || '抽查未发现异常'}`,
              )
              .join('\n');
          result(text);
          if (a.act === 'report') download('studio-check', report);
          return;
        }
        case 'undo':
          unfix();
          say('已撤销');
          return;
        case 'plain':
          return result(visibleText() || '没有符合条件的可见普通段落。不会展示隐藏内容或原始消息。');
        case 'export':
          return download('studio-settings', b);
        case 'copy':
          $('#tui-import').value = JSON.stringify(b, null, 2);
          $('#tui-import').select();
          return;
        case 'import': {
          const str = $('#tui-import').value;
          if (str.length > 130000) throw Error();
          const raw = JSON.parse(str);
          if (!raw?.current && raw?.version !== 0) throw Error();
          const next = config(raw);
          if (confirm('替换当前配置和已存方案？')) commit(next, true);
          return;
        }
        case 'reset':
          b.current = settings({});
          return commit(b, true);
        case 'wipe':
          if (confirm('清空收藏、背景与自定义方案？')) {
            api.setPhoto('');
            commit(config(), true);
          }
          return;
      }
    } catch {
      say('未应用：请检查版本、字段、数值或方案数量');
    }
  });
  document.body.append(d);
  show(api.tab || 0);
  say(api.warning || '本地字体 · 不联网');
  d.addEventListener(
    'close',
    () => {
      version++;
      d.remove();
      api.close();
    },
    { once: true },
  );
  d.showModal();
}
