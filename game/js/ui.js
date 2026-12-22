'use strict';
// Shared pieces of the interface: the pop-up box, toasts and small DOM helpers.
const $ = id => document.getElementById(id);
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : String(kid));
  return n;
}

const UI = (() => {
  let current = null;   // { pause, refresh, onClose }
  function open(title, build, opts = {}) {
    close();
    current = { pause: !!opts.pause, slow: !!opts.slow, build, onClose: opts.onClose, live: !!opts.live, id: opts.id };
    $('box-title').textContent = title;
    $('modal').hidden = false;
    refresh();
  }
  function refresh() {
    if (!current || !current.build) return;
    const body = $('box-body'), top = body.scrollTop;
    body.replaceChildren();
    current.build(body);
    body.scrollTop = top;
  }
  function close() {
    if (!current) return;
    const c = current; current = null;
    $('modal').hidden = true; $('box-body').replaceChildren();
    if (c.onClose) c.onClose();
  }
  function toast(text, kind = '') {
    const t = el('div', { class: 'toast ' + kind }, text);
    $('toasts').append(t);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
    setTimeout(() => t.remove(), 3800);
  }
  const stars = r => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));
  const needList = need => el('div', { class: 'row' }, Object.entries(need).map(([id, n]) =>
    el('span', { class: 'need' + (count(id) < n ? ' no' : '') }, `${ITEMS[id].i} ${ITEMS[id].n} ${count(id)}/${n}`)));
  const grade = q => q >= 0.9 ? 'Perfect' : q >= 0.75 ? 'Great' : q >= 0.55 ? 'Good' : q >= 0.35 ? 'Rough' : 'Poor';
  return { open, close, refresh, toast, stars, needList, grade, get current() { return current; } };
})();
