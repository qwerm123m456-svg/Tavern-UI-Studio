// Arrangement, visual theme and text flow are independent preferences.
export const editions = {
  paper: ['素页', '安静长读', 'plain', 'novel'],
  clear: ['明窗', '单手操作', 'porcelain', 'bubble'],
  story: ['书卷', '插画开篇', 'chronicle', 'novel'],
  scene: ['对白', '轻盈对话', 'reverie', 'bubble'],
  notes: ['编织', '设定速查', 'nocturne', 'novel'],
  lanes: ['航线', '多会话切换', 'aurora', 'compact'],
};
export const formats = { auto: '随方案', novel: '小说式', bubble: '气泡', compact: '紧凑' };
export const turns = { scroll: '上下滚动', vertical: '上下翻页', horizontal: '左右翻页' };
export const resolveFormat = (s) =>
  s.format !== 'auto' ? s.format : s.layout === 'bubble' ? 'bubble' : editions[s.edition][3];
export function useEdition(s, id) {
  Object.assign(s, {
    edition: id,
    theme: editions[id][2],
    layout: 'full',
    mode: 'native',
    chat: true,
    enabled: true,
    simple: true,
    overrides: {},
    roundOverride: false,
  });
}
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
  const el = document
    .elementsFromPoint(rect.left + rect.width * 0.5, rect.top + 10)
    .map((x) => x.closest('#chat>.mes'))
    .find(Boolean);
  const y = el?.getBoundingClientRect().top;
  return () => {
    if (!c.isConnected || !c.clientHeight) return;
    if (end) c.scrollTop = c.scrollHeight;
    else if (el?.isConnected) c.scrollTop += el.getBoundingClientRect().top - y;
  };
}
