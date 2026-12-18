# Nikos Karakasis: Data Science Portfolio

My portfolio site: projects, a blog and my CV. Aspiring data scientist → machine learning engineer.

**Live:** https://nikoskarakasis.github.io

It's plain HTML, CSS and JavaScript with **no build step**. The empty `.nojekyll` file tells GitHub Pages to serve the files exactly as they are. Don't delete it, or the blog posts break. Projects and blog posts live in small data files, so updating the site never means touching HTML.

## Add a project

1. Open `projects.json` and copy an existing entry (from one `{` to its matching `}`), pasting it after a comma.
2. Change `id` (unique, lowercase-with-dashes), `title`, `summary`, `tags` and `repo`.
3. Optional: change or delete `kind`, `stats` and `figure` (see the field guide below). Every field except `id`, `title` and `summary` can be removed.
4. Optional: add a screenshot to `assets/img/projects/` and set `"image": "assets/img/projects/your-file.png"`.
5. Commit and push. The card shows up on the site, and on the CV after `npm run cv`.

## Write a blog post

1. Create `posts/your-post-slug.md` and write the post in Markdown. Start with `# Title`.
2. Add an entry at the **top** of `posts.json`: `{ "slug": "your-post-slug", "title": "…", "date": "YYYY-MM-DD", "summary": "…" }`.
3. Commit and push. The newest 3 posts appear on the home page, and all of them on `blog.html`.

To remove the sample post, delete `posts/hello-world.md` and its entry in `posts.json`.

## Update the year dots on the home chart

Each dot on the chart at the top of the home page is one entry in `timeline.json`: `{ "year": "2027", "title": "…", "classes": [], "projects": [], "milestones": [] }`. Add a new year at the **end**: the last entry sits on the "now" point, and the others spread out along the line by themselves. Empty lists are skipped.

## Update the CV

Edit the text in `cv.html` (between the "EDIT YOUR CV BELOW" comment and `</article>`), then run `npm run cv` to rebuild `cv.pdf`. The Projects section fills itself from `projects.json`.

## projects.json field guide

| Field | Required | What it does |
|---|---|---|
| `id` | yes | Unique name, lowercase-with-dashes |
| `title`, `summary` | yes | Card heading and description |
| `kind` | no | Small grey line under the title, e.g. `"hackathon project"` |
| `tags` | no | List of technologies |
| `repo`, `demo` | no | Links. Leave them out for private repos and the button just disappears |
| `image` | no | Screenshot path. `imageAlt` describes it for screen readers |
| `stats` | no | Up to 3 `{ "value": "0.967", "label": "R² on test week" }`. Add `"tone": "delta"` for green |
| `figure` | no | The small chart at the top of the card, one of these 3 types: |

- **bars:** `{ "type": "bars", "caption": "fig. 1, …", "note": "shorter bar = better", "bars": [ { "label": "Simple rule", "value": "off by 190", "width": 100, "tone": "c2" }, { "label": "My model", "value": "off by 87", "width": 46, "tone": "c1" } ], "takeaway": "One plain sentence saying what the bars show." }`. `width` is 0–100 (% of the bar), and `tone` is `c1` (blue), `c2` (pink) or `ghost` (dashed). Put real numbers with units in `value` and keep `takeaway` to one sentence a non-expert understands.
- **flow:** `{ "type": "flow", "caption": "…", "steps": ["raw data", "clean", "model"], "finding": "One-line result." }`. The last step is highlighted.
- **points:** `{ "type": "points", "caption": "…", "image": "assets/img/pose.svg", "points": ["…", "…"] }`.

## Run it locally

```bash
python3 -m http.server 8000      # then open http://localhost:8000
```

Opening `index.html` by double-clicking won't load the projects, because browsers block `fetch` from `file://`. Use the command above.

## Tests

```bash
npm install                      # first time only
npx playwright install chromium  # first time only
npm test                         # every check in brief/05-the-check.md
```

## Layout

```
index.html blog.html post.html cv.html   pages (the header/nav is repeated in each)
css/  js/  assets/img/                    styles, scripts, images
projects.json posts.json posts/           your content
timeline.json                             the year dots on the home chart
scripts/build-cv-pdf.mjs                  cv.html → cv.pdf
tests/                                    Playwright checks
```
