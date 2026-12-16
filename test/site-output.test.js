const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");

const projectRoot = path.resolve(__dirname, "..");

test("site scripts run without an external task runner", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "package.json"), "utf8")
  );

  for (const script of ["dev", "build"]) {
    assert.doesNotMatch(packageJson.scripts[script], /\b(npx|npm-run-all|run-s)\b/);
  }
  assert.doesNotMatch(packageJson.scripts.clean, /\brimraf\b/);
  assert.match(packageJson.scripts.clean, /rmSync/);
});

test("the production build includes the complete posts feed", () => {
  const build = spawnSync("npm", ["run", "build"], {
    cwd: projectRoot,
    encoding: "utf8",
  });

  const buildOutput = `${build.stdout}\n${build.stderr}`;
  assert.equal(build.status, 0, buildOutput);
  assert.doesNotMatch(buildOutput, /matching all of `node_modules`/);

  const stylesheet = fs.readFileSync(
    path.join(projectRoot, "_site", "base.css"),
    "utf8"
  );
  assert.match(stylesheet, /@font-face/);
  // Some browsers support :has() but cannot parse nested CSS rules.
  assert.match(stylesheet, /body:has\(#headings-only:not\(:checked\)\) main\s*\{[^}]*font-family: var\(--hand\)/);
  assert.match(stylesheet, /@media/);
  assert.equal(stylesheet, fs.readFileSync(path.join(projectRoot, "styles/base.css"), "utf8"));
  const home = fs.readFileSync(path.join(projectRoot, "_site/index.html"), "utf8");
  assert.match(home, /rel="stylesheet" href="\/base.css"/);

  assert.doesNotMatch(home, /href="\/now\/?"|apple-touch-startup-image/);
  assert.ok(fs.existsSync(path.join(projectRoot, "_site/fonts/rubik-v14-latin-regular.woff2")));
  assert.doesNotMatch(stylesheet, /\.woff["']/);

  const siteFont = "puno-y-letra-site.woff2";
  const fonts = path.join(projectRoot, "_site/fonts");
  assert.deepEqual(fs.readdirSync(fonts).sort(), [siteFont, "rubik-v14-latin-regular.woff2"]);
  assert.equal(fs.readFileSync(path.join(fonts, siteFont)).toString("ascii", 0, 4), "wOF2");
  assert.ok(stylesheet.includes(`/fonts/${siteFont}`));
  assert.ok(home.includes(`rel="preload" href="/fonts/${siteFont}"`));
  const post = fs.readFileSync(path.join(projectRoot, "_site/enough/index.html"), "utf8");
  assert.equal(
    fs.readFileSync(path.join(projectRoot, "_site/long-swell.js"), "utf8"),
    fs.readFileSync(path.join(projectRoot, "long-swell.js"), "utf8")
  );
  for (const page of [home, post]) {
    assert.match(page, /<script defer src="\/long-swell\.js"><\/script>/);
    assert.match(page, /<input type="checkbox" id="headings-only"[^>]*>/);
    assert.doesNotMatch(page, /id="headings-only"[^>]*checked/);
    assert.match(page, /<label class="bookmark"/);
    assert.match(page, /id="headings-only"[^>]*aria-label="Use typed body text"/);
    assert.match(page, /<span aria-hidden="true">Aa<\/span>/);
    assert.doesNotMatch(page, /Handwriting for headings only/);
  }

  for (const output of [
    "index.html",
    "about/index.html",
    "books/index.html",
    "archive/index.html",
    "cant-stop-playing/index.html",
    "the-beginning-of-infinity/index.html",
  ]) {
    assert.ok(
      fs.existsSync(path.join(projectRoot, "_site", output)),
      `expected _site/${output} to exist`
    );
  }
  for (const privatePath of [
    ".agents",
    ".codex",
    ".github",
    ".hermes",
    ".impeccable",
    "DESIGN.md",
  ]) {
    assert.ok(
      !fs.existsSync(path.join(projectRoot, "_site", privatePath)),
      `${privatePath} must not be published`
    );
  }

  const about = fs.readFileSync(
    path.join(projectRoot, "_site", "about", "index.html"),
    "utf8"
  );
  assert.match(about, /Moved to Rio de Janeiro, Brazil\./);

  const book = fs.readFileSync(
    path.join(projectRoot, "_site", "the-beginning-of-infinity", "index.html"),
    "utf8"
  );
  assert.match(book, /No man ever steps in the same river twice/);

  const booksDir = path.join(projectRoot, "books");
  const index = fs.readFileSync(path.join(projectRoot, "_site/books/index.html"), "utf8");
  for (const name of fs.readdirSync(booksDir).filter((name) => name.endsWith(".md"))) {
    const slug = path.basename(name, ".md");
    const source = fs.readFileSync(path.join(booksDir, name), "utf8");
    assert.match(source, /^quotes:/m, `missing highlights: ${slug}`);
    assert.ok(index.includes(`href="/${slug}/"`), `missing index link: ${slug}`);
    const page = fs.readFileSync(path.join(projectRoot, "_site", slug, "index.html"), "utf8");
    assert.match(page, /id="headings-only"/);
    assert.match(page, /href="#top"/);
    assert.match(page, /id="top"/);
    assert.match(page, /id="quote-1"/, `missing rendered quotes: ${slug}`);
  }

  const feedPath = path.join(projectRoot, "_site", "feed.xml");
  assert.ok(fs.existsSync(feedPath), "expected _site/feed.xml to exist");

  const feed = fs.readFileSync(feedPath, "utf8");
  assert.match(feed, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(feed, /<title>David Ojeda López<\/title>/);
  assert.match(feed, /<link href="https:\/\/davidojeda\.dev\/cant-stop-playing\/"/);
  assert.match(feed, /<content type="html">&lt;p&gt;/);
  assert.doesNotMatch(feed, /<!\[CDATA\[/);
  assert.equal((feed.match(/<entry>/g) || []).length, 6);
});
