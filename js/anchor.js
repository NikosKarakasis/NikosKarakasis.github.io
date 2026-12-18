// Keeps a #section link (e.g. index.html#contact from another page) on target.
// The browser jumps to the section before projects and posts finish loading; when they
// appear above it, the section is pushed down. While the page is still settling, this
// re-aligns the section each time the page height changes, and stops once the visitor
// scrolls, clicks or types, or after a few seconds.
const id = decodeURIComponent(location.hash.slice(1));
const target = id ? document.getElementById(id) : null;

if (target && 'ResizeObserver' in window) {
  const realign = () => target.scrollIntoView({ behavior: 'instant', block: 'start' });
  const observer = new ResizeObserver(realign);
  const stop = () => observer.disconnect();
  for (const type of ['wheel', 'touchstart', 'keydown', 'mousedown']) {
    addEventListener(type, stop, { once: true, passive: true });
  }
  observer.observe(document.body);
  setTimeout(stop, 5000);
}
