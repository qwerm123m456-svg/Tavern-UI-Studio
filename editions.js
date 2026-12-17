// Arrangement, visual theme and text flow are independent preferences.
export const editions = {
  paper: ['素页', '安静长读', 'plain', 'novel'],
  clear: ['明窗', '单手操作', 'porcelain', 'bubble'],
  story: ['书卷', '插画开篇', 'chronicle', 'novel'],
  scene: ['对白', '轻盈对话', 'reverie', 'bubble'],
  notes: ['编织', '设定速查', 'nocturne', 'novel'],
  lanes: ['航线', '多会话切换', 'aurora', 'novel'],
};
export const formats = { auto: '随搭配', novel: '小说', bubble: '气泡' };
export const turns = { scroll: '上下滚动', vertical: '上下翻页', horizontal: '左右翻页' };
export const resolveFormat = (s) =>
  s.format === 'auto' ? editions[s.edition][3] : s.format === 'compact' ? 'novel' : s.format;
export function useEdition(s, id) {
  s.edition = id;
  s.theme = editions[id][2];
}
export const layouts = {
  full: ['满幅阅读', '头像置顶，正文通栏', { layout: 'full', avatar: 'top', format: 'novel' }],
  compact: ['紧凑经典', '侧置头像，缩小消息间距', { layout: 'compact', avatar: 'side', density: 'tight' }],
  focus: ['沉浸阅读', '只隐藏顶部导航', { layout: 'focus' }],
  bubble: ['聊天气泡', '保留当前头像位置', { layout: 'bubble', format: 'bubble' }],
};
export function options(key, items) {
  return (
    '<div class="tui-picks" role="group" aria-label="' +
    (key === 'format' ? '对话显示' : '净读翻页') +
    '">' +
    Object.entries(items)
      .map(
        ([id, name]) =>
          `<button type="button" data-${key}="${id}"><i aria-hidden="true"><u></u><u></u><u></u></i>${name}</button>`,
      )
      .join('') +
    '</div>'
  );
}
export const editionCards = () =>
  '<div class="tui-editions">' +
  Object.entries(editions)
    .map(
      ([id, [name, desc]]) =>
        `<button type="button" data-edition="${id}"><b>${name}</b><small>${desc}</small></button>`,
    )
    .join('') +
  '</div>';
// Only track the closest visible message during explicit layout changes. Never track each token.
export function holdPosition() {
  const c = document.getElementById('chat');
  if (!c || !c.clientHeight) return () => {};
  const rect = c.getBoundingClientRect(),
    end = c.scrollHeight - c.clientHeight - c.scrollTop < 4;
  let el = document
    .elementsFromPoint(rect.left + rect.width * 0.5, rect.top + 10)
    .map((x) => x.closest('#chat>.mes'))
    .find(Boolean);
  if (!el && !end) {
    // A modal masks hit-testing. Find the visible message without scanning the entire chat.
    const rows = c.children;
    let lo = 0,
      hi = rows.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (rows[mid].getBoundingClientRect().bottom <= rect.top + 8) lo = mid + 1;
      else hi = mid;
    }
    if (rows[lo]?.matches('.mes')) el = rows[lo];
  }
  const y = el?.getBoundingClientRect().top;
  return () => {
    if (!c.isConnected || !c.clientHeight) return;
    if (end) c.scrollTop = c.scrollHeight;
    else if (el?.isConnected) c.scrollTop += el.getBoundingClientRect().top - y;
  };
}
