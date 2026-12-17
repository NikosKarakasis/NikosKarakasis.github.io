// brief/05-the-check.md line 11: README explains adding a project and a post in 5 steps or fewer each.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const readme = fs.existsSync(path.join(__dirname, '..', 'README.md'))
  ? fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8') : '';

/** Numbered steps (lines starting "1." etc.) directly under the given "## heading". */
function steps(heading) {
  const section = readme.split(/^## /m).find((s) => s.startsWith(heading));
  if (!section) return null;
  return section.split('\n').filter((l) => /^\d+\. /.test(l)).length;
}

for (const heading of ['Add a project', 'Write a blog post']) {
  test(`README "${heading}" has 1-5 numbered steps`, () => {
    const n = steps(heading);
    expect(n).not.toBeNull();
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(5);
  });
}
