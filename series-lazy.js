/* 重页懒加载运行时（models 系列页 B/D/E 区块）。由 _audit/build-models-series-lazy.mjs 部署为 /series-lazy.js。
 * 页面 <head> 之前不会直接内联大段 HTML；本脚本在 defer 阶段把 window.__SERIES_LAZY 中的区块 HTML
 * 注入 .lazy-slot，并派发 specul:series-hydrated 让 series.js 初始化筛选器/显存工具。 */
(function () {
  'use strict';
  var DATA = window.__SERIES_LAZY;
  if (!DATA) return;
  function hydrate(slot) {
    if (!slot || slot.getAttribute('data-loaded') === '1') return;
    var key = slot.getAttribute('data-lazy-key');
    var html = key ? DATA[key] : '';
    if (typeof html !== 'string') return;
    slot.innerHTML = html;
    slot.setAttribute('data-loaded', '1');
    slot.classList.add('is-loaded');
    slot.removeAttribute('data-lazy-key');
    try {
      document.dispatchEvent(new CustomEvent('specul:series-hydrated', { detail: { node: slot, key: key } }));
    } catch (_) {}
  }
  function hydrateAll() {
    var slots = Array.prototype.slice.call(document.querySelectorAll('.lazy-slot[data-lazy-key]'));
    slots.forEach(hydrate);
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-lazy-hydrate]') : null;
    if (!btn) return;
    var slot = btn.closest('.lazy-slot');
    if (slot) hydrate(slot);
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateAll, { once: true });
  } else {
    hydrateAll();
  }
  window.addEventListener('load', hydrateAll);
  if (window.Specul && typeof window.Specul.onReady === 'function') {
    try { window.Specul.onReady(hydrateAll); } catch (_) {}
  }
})();