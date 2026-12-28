(() => {
  const within = (el) => {
    for (let box = el.parentElement; box && box !== document.documentElement; box = box.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(box).overflowY + getComputedStyle(box).overflowX)) continue;
      const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (a.top < b.top) box.scrollTop -= b.top - a.top; else if (a.bottom > b.bottom) box.scrollTop += Math.min(a.bottom - b.bottom, a.top - b.top);
      if (a.left < b.left) box.scrollLeft -= b.left - a.left; else if (a.right > b.right) box.scrollLeft += Math.min(a.right - b.right, a.left - b.left);
    }
  };
  for (const type of [HTMLElement, SVGElement]) { const focus = type.prototype.focus; type.prototype.focus = function (o) { focus.call(this, { ...o, preventScroll: true }); if (!o?.preventScroll) within(this); }; }
  addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !e.isTrusted || !document.querySelector('[aria-label="Practice"], .practice')) return; e.preventDefault(); e.stopImmediatePropagation(); parent.postMessage({ from: 'tickr', escape: true }, '*'); }, true);
  Element.prototype.scrollIntoView = function () { within(this); };
})();
