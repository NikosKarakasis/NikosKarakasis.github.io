// Shared test helpers.
/** Start collecting console errors and uncaught page errors. Returns the live array. */
function collectErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}
module.exports = { collectErrors };
