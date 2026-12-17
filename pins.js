// Keep executable elements in the host. Persist only an opaque key, never a script or its text.
function fingerprint(value) {
  let a = 2166136261,
    b = 5381;
  for (const ch of value) {
    const n = ch.codePointAt(0);
    a = Math.imul(a ^ n, 16777619);
    b = Math.imul(b, 33) ^ n;
  }
  return 'p' + [a, b].map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export function toolItems() {
  const root = document.querySelector('#send_form > [data-tui-shelf=main]');
  if (!root) return [];
  const rows = Array.from(root.querySelectorAll('.qr--button'))
    .filter((n) => !n.closest('.displayNone,[hidden],.qr--hidden') && n.style.display !== 'none')
    .map((n) => {
      const name = (n.querySelector('.qr--button-label') || n).textContent.trim().slice(0, 80);
      const source = n.closest('[id^=script_container_]')?.id;
      const identity = n.id || n.dataset.buttonId || (source && name ? source + '|' + name : '');
      const key = identity && !n.closest('.qr--color,.qr--borderColor') ? fingerprint(identity) : '';
      return { n, key, name: name || '未命名入口' };
    });
  const counts = new Map();
  for (const x of rows) counts.set(x.key, (counts.get(x.key) || 0) + 1);
  for (const x of rows) if (counts.get(x.key) > 1) x.key = '';
  return rows;
}
export function paintPins(container, draft) {
  container.replaceChildren();
  const items = toolItems();
  const lookup = new Map(items.filter((x) => x.key).map((x) => [x.key, x]));
  const rows = [
    ...draft.map((key) => lookup.get(key) || { key, name: '暂未挂载的入口' }),
    ...items.filter((x) => !draft.includes(x.key)),
  ];
  for (const { key, name } of rows) {
    const row = document.createElement('div');
    row.className = 'pin-row';
    const label = document.createElement('span');
    label.textContent = name;
    row.append(label);
    const i = draft.indexOf(key);
    function add(op, text, disabled = false) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.disabled = disabled;
      b.dataset.pin = key;
      b.dataset.op = op;
      b.setAttribute('aria-label', name + ' ' + text);
      row.append(b);
    }
    if (!key) add('none', '原插件管理', true);
    else if (i < 0) add('add', '固定', draft.length >= 32);
    else {
      add('up', '上移', !i);
      add('down', '下移', i === draft.length - 1);
      add('remove', '取消固定');
    }
    container.append(row);
  }
  if (!rows.length)
    container.textContent =
      '当前没有可整理的主快捷栏。请在手机的收纳或单行模式下打开已加载快捷工具的会话。';
}
