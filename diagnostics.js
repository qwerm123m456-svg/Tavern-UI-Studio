// Only bounded, explicit inspection. No HTML serialization or raw message export.
import { ratio } from './design.js';
const names = {
  parallel: '#pt-panel',
  helper: '#tavern_helper',
  white: '#lwb-settings-body',
  twin: '.ufi-view,.ufi-item',
  TG: '.feat-grid,.tg-corner',
  Kemini: '.oracle-panel,.st_custom_reasoning',
  Ny: '.ny-pill,.ny-field-row',
};
export function history(ctx) {
  const subscriptions = [],
    log = [];
  let epoch = 0,
    run = 0,
    phase = 'idle';
  const clear = () => {
    for (const [e, f] of subscriptions) ctx.eventSource.removeListener(e, f);
    subscriptions.length = 0;
    log.length = 0;
    phase = 'idle';
  };
  function start() {
    if (subscriptions.length || !ctx.eventSource?.removeListener) return;
    for (const key of [
      'CHAT_CHANGED',
      'GENERATION_STARTED',
      'GENERATION_STOPPED',
      'GENERATION_ENDED',
      'MESSAGE_RECEIVED',
      'USER_MESSAGE_RENDERED',
      'CHARACTER_MESSAGE_RENDERED',
      'MESSAGE_EDITED',
      'MESSAGE_UPDATED',
      'MESSAGE_SWIPED',
      'MESSAGE_DELETED',
      'MORE_MESSAGES_LOADED',
    ]) {
      const e = ctx.eventTypes?.[key];
      if (!e) continue;
      const f = (id) => {
        if (key === 'CHAT_CHANGED') {
          epoch++;
          phase = 'idle';
        }
        if (key === 'GENERATION_STARTED') {
          run++;
          phase = 'pending';
        }
        if (key === 'GENERATION_STOPPED') phase = 'stopped';
        if (key === 'GENERATION_ENDED' && phase !== 'stopped') phase = 'ended';
        if (log.length >= 40) log.shift();
        log.push({
          t: Math.round(performance.now()),
          epoch,
          run,
          event: key,
          index: /MESSAGE/.test(key) && Number.isSafeInteger(id) ? id : null,
        });
      };
      ctx.eventSource.on(e, f);
      subscriptions.push([e, f]);
    }
  }
  return {
    start,
    clear,
    log,
    get phase() {
      return phase;
    },
    get count() {
      return subscriptions.length;
    },
  };
}
function rgb(v) {
  if (!/^rgba?\(/.test(v)) return null;
  const [r, g, b, a = 1] = v.match(/[\d.]+/g).map(Number);
  return [r, g, b, a];
}
const blend = (a, b) => a.slice(0, 3).map((c, i) => c * a[3] + b[i] * (1 - a[3]));
function contrast(node) {
  const layers = [];
  let bg,
    ink = rgb(getComputedStyle(node).color);
  if (!ink) return;
  for (let n = node; n; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (
      s.backgroundImage !== 'none' ||
      +s.opacity < 1 ||
      s.filter !== 'none' ||
      s.mixBlendMode !== 'normal'
    )
      return;
    const c = rgb(s.backgroundColor);
    if (!c) return;
    if (c[3] === 1) {
      bg = c;
      break;
    }
    if (c[3]) layers.push(c);
  }
  if (!bg) return;
  for (const layer of layers.reverse()) bg = blend(layer, bg);
  return {
    score: ratio(blend(ink, bg), bg),
    fix: ratio('#ffffff', bg) > ratio('#000000', bg) ? 'light' : 'dark',
  };
}
export function unfix() {
  document.querySelectorAll('#chat [data-tui-fix]').forEach((el) => el.removeAttribute('data-tui-fix'));
}
const ordinary =
  ':scope > p, :scope > p > :is(span,q,em,strong), :scope > blockquote, :scope > details > summary, :scope > table td';
export function inspect(h, repair = false) {
  const ctx = SillyTavern.getContext(),
    chat = document.querySelector('#chat');
  const result = {
    phase: h.phase,
    events: h.log.slice(),
    listeners: h.count,
    viewport: [innerWidth, innerHeight],
    detected: Object.keys(names).filter((k) => document.querySelector(names[k])),
    messages: [],
  };
  if (!chat) return result;
  const edits = [];
  let cursor = chat.lastElementChild;
  for (let i = 0; cursor && i < 12; cursor = cursor.previousElementSibling, i++) {
    const el = cursor.querySelector('.mes_block > .mes_text');
    if (!el) continue;
    const id = Number(cursor.getAttribute('mesid')),
      m = ctx.chat?.[id];
    const count = typeof m?.mes === 'string' ? m.mes.length : null;
    const len = el.innerText.trim().length,
      flags = new Set(),
      frame = el.querySelectorAll('iframe').length;
    const rich = el.querySelector('iframe,img,svg,video,canvas,audio,details,button,table');
    if (!len && !rich)
      flags.add(
        i === 0 && h.phase === 'pending'
          ? '生成中，暂不判断'
          : i === 0 && h.phase === 'stopped'
            ? '生成中止'
            : count === 0
              ? '消息无正文，界面无法恢复'
              : count
                ? '源非空：排查正则、格式化、净化或隐藏'
                : '缺少来源信息',
      );
    if (frame) flags.add('嵌入内容未穿透检查');
    if (
      el.querySelector('img:is([src])') &&
      [...el.querySelectorAll('img[src]')].some((n) => n.complete && !n.naturalWidth)
    )
      flags.add('图像未加载');
    for (const marker of ['.oracle-panel', '.st_custom_reasoning', '.feat-grid', '[data-tui-scene]'])
      if (el.querySelectorAll(marker).length > 1) flags.add('同类组件多次出现，需核对来源');
    let min = Infinity;
    for (const n of [el, ...Array.from(el.querySelectorAll(ordinary)).slice(0, 40)]) {
      const cs = getComputedStyle(n);
      if (
        n !== el &&
        n.closest(
          '[hidden],[aria-hidden=true],.mes_reasoning,.st_custom_reasoning,details:not([open]) :not(summary)',
        )
      )
        continue;
      if (
        !n.getClientRects().length ||
        (!n.offsetHeight && n.textContent) ||
        +cs.opacity < 0.15 ||
        cs.visibility !== 'visible'
      )
        flags.add('不可见或零高度，可能是主动隐藏');
      if (parseFloat(cs.fontSize) < 12) flags.add('字号小于 12px');
      if (n.scrollWidth > n.clientWidth + 2 && cs.display !== 'inline') flags.add('横向溢出');
      if (n.scrollHeight > n.clientHeight + 2 && ['clip', 'hidden'].includes(cs.overflowY))
        flags.add('纵向裁剪');
      const c = contrast(n);
      if (!c) {
        flags.add('背景或叠层需人工复核');
        continue;
      }
      min = Math.min(min, c.score);
      if (c.score < (parseFloat(cs.fontSize) >= 24 ? 3 : 4.5)) {
        flags.add('低对比度');
        if (
          repair &&
          c.score > 1.05 &&
          !n.closest('[inert],[hidden],[aria-hidden=true],details,.mes_reasoning,.st_custom_reasoning') &&
          n.matches('p[style],span[style]') &&
          !n.children.length &&
          !n.className &&
          n.style.color &&
          cs.visibility === 'visible' &&
          +cs.opacity === 1 &&
          rgb(cs.color)?.[3] === 1 &&
          n.getClientRects().length
        )
          edits.push([n, c.fix]);
      }
    }
    result.messages.push({
      id,
      sourceLength: count,
      renderedLength: len,
      frames: frame,
      minContrast: min === Infinity ? null : +min.toFixed(2),
      flags: [...flags],
    });
  }
  for (const [el, fix] of edits) el.dataset.tuiFix = fix;
  result.adjusted = edits.length;
  return result;
}
export function visibleText() {
  const el =
    document.querySelector('#chat > .mes:last-of-type .mes_block > .mes_text') ||
    Array.from(document.querySelectorAll('#chat > .mes .mes_block > .mes_text')).pop();
  if (!el) return '';
  // Whitelist already visible, ordinary paragraphs only. No fall-through to raw mes.
  return Array.from(el.querySelectorAll(':scope > p:not([class]):not([style])'))
    .filter((p) => {
      if (
        !p.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ||
        !p.offsetHeight ||
        p.closest('[inert],[hidden],[aria-hidden=true]')
      )
        return false;
      if ([...p.querySelectorAll('*')].some((t) => !t.matches('b,i,em,strong,q,br') || t.attributes.length))
        return false;
      for (const part of [p, ...p.querySelectorAll('*')]) {
        const css = getComputedStyle(part);
        if (
          !part.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ||
          css.visibility !== 'visible' ||
          css.color !== css.webkitTextFillColor ||
          css.position !== 'static' ||
          css.transform !== 'none' ||
          +css.opacity !== 1 ||
          parseFloat(css.fontSize) < 10 ||
          css.clipPath !== 'none' ||
          css.filter !== 'none' ||
          rgb(css.color)?.[3] !== 1
        )
          return false;
        const measured = contrast(part);
        if (
          measured
            ? measured.score < 1.1
            : ratio(
                rgb(css.color).slice(0, 3),
                getComputedStyle(document.documentElement).getPropertyValue('--tui-bg').trim() || '#ffffff',
              ) < 1.1
        )
          return false;
      }
      for (let n = p; n && n.id !== 'chat'; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (
          +s.opacity < 1 ||
          s.clipPath !== 'none' ||
          parseFloat(s.fontSize) < 10 ||
          rgb(s.color)?.[3] !== 1 ||
          s.filter !== 'none' ||
          (n.scrollHeight > n.clientHeight + 2 && ['hidden', 'clip'].includes(s.overflowY))
        )
          return false;
      }
      return true;
    })
    .map((p) => p.innerText)
    .join('\n\n')
    .slice(0, 16000);
}
