#!/usr/bin/env node
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';

const LANGUAGES = [{id: 'vi', castIndex: 1}, {id: 'en', castIndex: 2}, {id: 'zh-TW', castIndex: 0}];
const VIEWPORTS = [
  {name: 'desktop', width: 1440, height: 900},
  {name: 'mobile', width: 390, height: 844},
];
const CHAPTERS = ['worlds', 'class', 'family', 'romance', 'silver'];
const CHAPTER_MEDIA = {class: 'gold-ensemble', family: 'iron-ensemble', silver: 'silver-ensemble'};
const ENDINGS = {class: 'black-dragon', family: 'end'};
const ACTORS = ['jiro', 'calvin', 'aaron', 'xiu', 'tsai-han-cen', 'tsai-yi-chen', 'pets'];
const REQUIRE = createRequire(import.meta.url);
const clean = value => value.normalize('NFC').replace(/\s+/g, ' ').trim();
const contents = name => readFile(new URL(`../web/content/${name}.json`, import.meta.url), 'utf8').then(JSON.parse);

function loadPlaywright() {
  const bundled = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
  const candidates = process.env.PLAYWRIGHT_MODULE ? [process.env.PLAYWRIGHT_MODULE] : ['playwright', bundled];
  for (const candidate of candidates) {
    let location;
    try {
      location = REQUIRE.resolve(candidate);
    } catch (error) {
      if (error.code === 'MODULE_NOT_FOUND') continue;
      throw error;
    }
    return {module: REQUIRE(location), version: REQUIRE(join(location, '../package.json')).version};
  }
  throw new Error('Playwright is unavailable. Install the local npm dependency or set PLAYWRIGHT_MODULE.');
}

function at(base, lang, chapter) {
  const url = new URL(base);
  if (lang) url.searchParams.set('lang', lang);
  else url.searchParams.delete('lang');
  url.hash = chapter || '';
  return url.href;
}

async function route(page, lang, chapter, query = true) {
  await page.waitForFunction(({lang, chapter, query}) => {
    const url = new URL(location.href);
    return document.documentElement.lang === lang && (!query || url.searchParams.get('lang') === lang)
      && decodeURIComponent(url.hash.slice(1)) === chapter
      && document.querySelector('#reader')?.dataset.current === chapter;
  }, {lang, chapter, query});
  assert.equal(await page.locator(`#reader[data-current="${chapter}"]`).count(), 1);
  assert.equal(await page.locator(`[data-lang="${lang}"][aria-current="true"]`).count(), 1,
    `Active language selector must identify ${lang}`);
}

async function clickChapter(page, viewport, chapter) {
  if (viewport.name === 'mobile') {
    const details = page.locator('#mobile-contents');
    await details.waitFor({state: 'visible'});
    if (!await details.evaluate(element => element.open)) await details.locator('summary').click();
    assert.equal(await details.evaluate(element => element.open), true, 'Mobile table of contents did not open');
    await details.locator(`[data-chapter="${chapter}"]`).click();
  } else {
    await page.locator(`.sidebar [data-chapter="${chapter}"]`).click();
  }
}

async function textIncludes(locator, text, description) {
  const actual = clean(await locator.innerText());
  assert.ok(actual.includes(clean(text)), `${description}: expected ${JSON.stringify(text)}, got ${JSON.stringify(actual.slice(0, 180))}`);
  return actual;
}

async function loadedImage(locator, expected, description) {
  const actual = await locator.evaluate(async image => {
    await image.decode();
    return {src: image.currentSrc, width: image.naturalWidth, height: image.naturalHeight, alt: image.alt};
  });
  const file = new URL(actual.src, 'https://placeholder.invalid/').pathname;
  assert.ok(file.endsWith(`/${expected.file}`), `${description}: unexpected image URL ${actual.src}`);
  assert.equal(actual.width, expected.width, `${description}: decoded width`);
  assert.equal(actual.height, expected.height, `${description}: decoded height`);
  assert.ok(actual.alt.trim(), `${description}: missing alternative text`);
  return actual;
}

async function visibleMedia(page) {
  return page.evaluate(async () => {
    const images = Array.from(document.images).filter(image => image.getClientRects().length && image.checkVisibility());
    return Promise.all(images.map(async image => {
      let decodeError;
      let timer;
      try {
        await Promise.race([image.decode(), new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Image decode timed out')), 6000);
        })]);
      } catch (error) {
        decodeError = error.message;
      } finally {
        clearTimeout(timer);
      }
      const {width, height} = image.getBoundingClientRect();
      const fit = getComputedStyle(image).objectFit;
      const sourceRatio = image.naturalWidth / image.naturalHeight;
      const renderedRatio = width / height;
      const x = image.naturalWidth ? width / image.naturalWidth : 0;
      const y = image.naturalHeight ? height / image.naturalHeight : 0;
      const scale = {contain: Math.min(x, y), 'scale-down': Math.min(1, x, y), none: 1}[fit] ?? Math.max(x, y);
      return {
        src: image.currentSrc || image.src, alt: image.alt, width: image.naturalWidth, height: image.naturalHeight,
        renderedWidth: Math.round(width), renderedHeight: Math.round(height), fit, decodeError, upscale: Number(scale.toFixed(3)),
        coverCrop: fit === 'cover' && sourceRatio && renderedRatio
          ? Number((1 - Math.min(sourceRatio / renderedRatio, renderedRatio / sourceRatio)).toFixed(3)) : 0,
      };
    }));
  });
}

async function layout(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const viewport = root.clientWidth;
    const scrollWidth = Math.max(root.scrollWidth, document.body.scrollWidth);
    const labels = 'h1,h2,h3,h4,p,summary,figcaption,[data-lang],[data-chapter],[data-actor],[data-world]';
    const controls = [...document.querySelectorAll(labels)].filter(element =>
      element.getClientRects().length && element.checkVisibility({contentVisibilityAuto: true})
      && !element.closest('[aria-hidden="true"], details:not([open]) > :not(summary)'));
    const clipped = [];
    const clippedModes = new Set(['hidden', 'clip']);
    const tolerance = 2;
    for (const element of controls) {
      if (!element.innerText?.trim()) continue;
      const title = element.innerText.trim().replace(/\s+/g, ' ').slice(0, 68);
      const range = document.createRange();
      range.selectNodeContents(element);
      const textRects = [...range.getClientRects()].filter(rect => rect.width && rect.height);
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        const x = clippedModes.has(style.overflowX);
        const y = clippedModes.has(style.overflowY);
        if ((!x && !y) || (!node.clientWidth || !node.clientHeight)) continue;
        const box = node.getBoundingClientRect();
        const left = box.left + node.clientLeft;
        const top = box.top + node.clientTop;
        const outside = textRects.some(rect =>
          (x && (rect.left < left - tolerance || rect.right > left + node.clientWidth + tolerance))
          || (y && (rect.top < top - tolerance || rect.bottom > top + node.clientHeight + tolerance)));
        if (outside) {
          clipped.push({text: title, selector: node.id ? `#${node.id}` : `${node.tagName.toLowerCase()}.${[...node.classList].join('.')}`});
          break;
        }
      }
    }
    const overlaps = [];
    const groups = [
      '.header-inner > *', '.header-tools > *', '.languages > a', '.poster-type > *',
      '.reading-layout > *', '.toc-list > li', '#reader > *', '.story-section > *',
      '.world-buttons > button', '.cast-picker > button', '.role-grid > figure',
      '.atlas-heading > *', '.role-card figcaption > *',
    ];
    for (const selector of groups) {
      const siblings = new Map();
      for (const element of document.querySelectorAll(selector)) {
        if (!element.checkVisibility() || !element.getClientRects().length) continue;
        const group = siblings.get(element.parentElement) ?? [];
        group.push(element);
        siblings.set(element.parentElement, group);
      }
      for (const elements of siblings.values()) {
        for (const [index, a] of elements.entries()) {
          const r = a.getBoundingClientRect();
          for (const b of elements.slice(index + 1)) {
            const s = b.getBoundingClientRect();
            const width = Math.min(r.right, s.right) - Math.max(r.left, s.left);
            const height = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
            if (width > tolerance && height > tolerance) overlaps.push({selector, width, height});
          }
        }
      }
    }
    return {viewport, scrollWidth, horizontalOverflow: Math.max(0, scrollWidth - viewport), clipped, overlaps};
  });
}

async function audit(page, viewport, entry) {
  await page.evaluate(() => document.fonts.ready);
  entry.geometry = await layout(page);
  entry.images = await visibleMedia(page);
  entry.imageConcerns = entry.images.filter(image => image.coverCrop > 0.35 || image.upscale > 1.5
    || Math.min(image.width, image.height) < 200);
  const failures = [];
  const geometry = entry.geometry;
  if (Math.abs(geometry.viewport - viewport.width) > 2) failures.push(`Layout viewport is ${geometry.viewport}, expected ${viewport.width}`);
  if (geometry.horizontalOverflow > 2) failures.push(`Page overflows horizontally by ${geometry.horizontalOverflow}px`);
  if (geometry.clipped.length) failures.push(`CSS clips text: ${geometry.clipped.map(issue => `${issue.selector} (${issue.text})`).join('; ')}`);
  if (geometry.overlaps.length) failures.push(`Overlapping reader or navigation elements: ${geometry.overlaps.map(issue => issue.selector).join(', ')}`);
  for (const image of entry.images) {
    if (!image.width || !image.height || image.decodeError) failures.push(`Image did not decode: ${image.src}`);
    if (!image.alt.trim()) failures.push(`Image lacks alternative text: ${image.src}`);
  }
  assert.equal(failures.length, 0, failures.join('\n'));
}

async function capture(page, locator, out, entry, filename) {
  await locator.evaluate(element => element.scrollIntoView({block: 'start', behavior: 'instant'}));
  await page.screenshot({path: join(out, `${filename}.png`), animations: 'disabled', timeout: 18000});
  entry.screenshot = `${filename}.png`;
}

async function inspectEnding(page, article, id, ui, viewport, entry) {
  const ending = article.locator('details.ending');
  assert.equal(await ending.count(), 1, `Expected one spoiler control for ${id}`);
  const paragraphs = article.locator(`[data-location="${id}"] p`);
  const open = () => ending.evaluate(details => details.open);
  const visible = () => paragraphs.first().isVisible();
  assert.equal(await open(), false, `${id}: defaults to collapsed`);
  assert.equal(await visible(), false, `${id}: details leak text while collapsed`);
  const summary = ending.locator('summary');
  const label = clean(await summary.innerText());
  assert.equal(label, clean(ui.ending), `${id}: incorrect localized spoiler label`);
  await summary.click();
  assert.equal(await open(), true, `${id}: click opens spoiler control`);
  for (const paragraph of await paragraphs.all()) await paragraph.waitFor({state: 'visible'});
  const revealed = {};
  await audit(page, viewport, revealed);
  await summary.click();
  assert.equal(await open(), false, `${id}: second click closes spoiler control`);
  assert.equal(await visible(), false, `${id}: details keep text hidden when closed again`);
  entry.ending = {id, label, paragraphs: await paragraphs.count(), defaultCollapsed: true, reclosed: true, revealed};
}

async function inspectWorlds(page, ui, entry) {
  entry.worlds = [];
  for (const index of [0, 1, 2]) {
    const button = page.locator(`[data-world="${index}"]`);
    await button.click();
    await page.waitForFunction(({index, place}) => document.querySelector(`[data-world="${index}"]`)?.getAttribute('aria-pressed') === 'true'
      && document.querySelector('#world-info')?.textContent.includes(place), {index, place: ui.places[index]});
    assert.equal(await page.locator('[data-world][aria-pressed="true"]').count(), 1);
    const note = await textIncludes(page.locator('#world-info'), ui.worldNotes[index], `World ${index}`);
    entry.worlds.push({index, label: await button.innerText(), note});
  }
}

async function inspectActor(page, actor, index, ui, media, entry) {
  const picker = page.locator(`[data-actor="${actor.id}"]`);
  await picker.click();
  await page.waitForFunction(id => document.querySelector(`[data-actor="${id}"]`)?.getAttribute('aria-pressed') === 'true', actor.id);
  assert.equal(await page.locator('[data-actor][aria-pressed="true"]').count(), 1);
  const result = page.locator('#cast-result');
  await textIncludes(result.locator('h3'), actor.names[index], `Actor ${actor.id}`);
  await textIncludes(result, actor.note[index], `Note for ${actor.id}`);
  const ids = await result.locator('[data-role]').evaluateAll(cards => cards.map(card => card.dataset.role));
  assert.deepEqual(ids, actor.roles.map(role => role[0]), `Incorrect identities for ${actor.id}`);
  entry.roles = [];
  for (const [id, world, ...names] of actor.roles) {
    const card = result.locator(`[data-role="${id}"]`);
    await card.waitFor({state: 'visible'});
    await textIncludes(card.locator('h4'), names[index], id);
    await textIncludes(card, ui.worlds[world], `${id} dimension label`);
    const asset = media[id];
    assert.ok(asset, `Missing manifest entry ${id}`);
    if (asset.status === 'verified') {
      const image = await loadedImage(card.locator('img'), asset, id);
      assert.ok(clean(image.alt).includes(clean(names[index])), `Role is missing from ${id} alternative text`);
      assert.equal(await card.locator('.credit').getAttribute('href'), asset.publicSourcePage || asset.sourcePage,
        `Incorrect public source credit for ${id}`);
      entry.roles.push({id, name: names[index], image});
    } else {
      assert.equal(asset.status, 'unavailable', `Unknown asset status for ${id}`);
      assert.equal(await card.locator('img').count(), 0, `Unexpected image in text-only role ${id}`);
      await textIncludes(card, ui.card, `${id} text fallback`);
      entry.roles.push({id, name: names[index], fallback: asset.identityEvidence});
    }
  }
}

async function runViewport(browser, viewport, data, base, out, report, verify) {
  const context = await browser.newContext({viewport: {width: viewport.width, height: viewport.height},
    isMobile: viewport.name === 'mobile', hasTouch: viewport.name === 'mobile', deviceScaleFactor: 1, reducedMotion: 'reduce'});
  const page = await context.newPage();
  page.setDefaultTimeout(6500);
  page.setDefaultNavigationTimeout(22000);
  const resources = new Map();
  const errors = [];
  const warnings = [];
  page.on('response', response => {
    const key = `${response.status()} ${response.url()}`;
    const count = resources.get(key)?.count || 0;
    resources.set(key, {url: response.url(), status: response.status(), resource: response.request().resourceType(), count: count + 1});
  });
  page.on('requestfailed', request => {
    const detail = {type: 'requestfailed', url: request.url(), text: request.failure()?.errorText || 'Unknown request failure'};
    (detail.text === 'net::ERR_ABORTED' ? warnings : errors).push(detail);
  });
  page.on('console', message => {
    const detail = {type: message.type(), text: message.text(), location: message.location()};
    if (message.type() === 'error') errors.push(detail);
    if (message.type() === 'warning') warnings.push(detail);
  });
  page.on('pageerror', error => errors.push({type: 'pageerror', text: error.message}));

  try {
    await verify(`${viewport.name}: direct query and chapter deep link`, async entry => {
      const shortLink = new URL(at(base, 'en', 'family'));
      shortLink.pathname = shortLink.pathname.replace(/\/$/, '');
      const response = await page.goto(shortLink.href, {waitUntil: 'load'});
      assert.equal(response.status(), 200);
      await route(page, 'en', 'family');
      entry.shared = shortLink.href;
      entry.url = page.url();
      entry.release = await page.locator('meta[name="guide-release"]').getAttribute('content');
    });
    for (const {id: lang, castIndex} of LANGUAGES) {
      const ui = data.interface[lang];
      await verify(`${viewport.name}/${lang}: language switch and persistence`, async entry => {
        const before = 'family';
        await clickChapter(page, viewport, before);
        await page.locator(`[data-lang="${lang}"]`).click();
        await route(page, lang, before);
        await page.reload({waitUntil: 'load'});
        await route(page, lang, before);
        const persisted = at(base, null, before);
        await page.goto(persisted, {waitUntil: 'load'});
        await route(page, lang, before, false);
        entry.url = page.url();
        entry.chapter = before;
      });
      await verify(`${viewport.name}/${lang}: hero`, async entry => {
        await page.goto(at(base, lang, null), {waitUntil: 'load'});
        await page.waitForFunction(lang => document.documentElement.lang === lang, lang);
        const heading = page.locator('#hero-title');
        await heading.waitFor({state: 'visible'});
        const title = await heading.locator('span').evaluateAll(spans => spans.map(span => span.textContent));
        assert.deepEqual(title.map(clean), ui.heroTitle.map(clean));
        entry.featured = await loadedImage(page.locator('.hero-photo img'), data.media['silver-ensemble'], 'Hero');
        await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
        await page.screenshot({path: join(out, `${viewport.name}-${lang}-hero.png`), animations: 'disabled'});
        entry.screenshot = `${viewport.name}-${lang}-hero.png`;
        await audit(page, viewport, entry);
      });
      for (const chapter of CHAPTERS) {
        await verify(`${viewport.name}/${lang}: chapter ${chapter}`, async entry => {
          await clickChapter(page, viewport, chapter);
          await route(page, lang, chapter);
          entry.url = page.url();
          const article = page.locator('#reader');
          const guide = data.guides[lang].find(candidate => candidate.id === chapter);
          await textIncludes(article.locator('h2'), guide.title, chapter);
          await textIncludes(article, guide.lead, `${chapter} opening sentence`);
          assert.deepEqual((await article.locator('.story-section h3').allTextContents()).map(clean),
            guide.sections.map(section => clean(section.title)), `${chapter}: localized section order`);
          for (const section of guide.sections) {
            const body = article.locator(`[data-location="${section.id}"] p`);
            assert.deepEqual((await body.allTextContents()).map(clean), section.paragraphs.map(clean), `${chapter}/${section.id}: localized text`);
            if (section.id !== ENDINGS[chapter]) {
              const visible = await body.evaluateAll(paragraphs => paragraphs.every(paragraph => paragraph.checkVisibility()));
              assert.ok(visible, `${chapter}/${section.id}: content is visually hidden`);
            }
          }
          if (CHAPTER_MEDIA[chapter]) {
            entry.featured = await loadedImage(article.locator('.chapter-figure img'), data.media[CHAPTER_MEDIA[chapter]], chapter);
          }
          await capture(page, article, out, entry, `${viewport.name}-${lang}-${chapter}`);
          if (chapter === 'worlds') await inspectWorlds(page, ui, entry);
          if (ENDINGS[chapter]) await inspectEnding(page, article, ENDINGS[chapter], ui, viewport, entry);
          await audit(page, viewport, entry);
        });
      }
      await verify(`${viewport.name}/${lang}: back and forward preserve chapter`, async entry => {
        await page.goBack();
        await route(page, lang, 'romance');
        entry.back = page.url();
        await page.goForward();
        await route(page, lang, 'silver');
        entry.forward = page.url();
      });
      await verify(`${viewport.name}/${lang}: reading progress`, async entry => {
        await route(page, lang, 'silver');
        const progress = page.locator('#progress');
        await progress.waitFor({state: 'attached'});
        await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const initial = await progress.evaluate(element => ({value: element.value, max: element.max}));
        assert.ok(initial.max === 100 && initial.value >= 0 && initial.value < 100, 'Invalid initial reading progress');
        entry.start = initial.value;
        await page.evaluate(() => window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'}));
        await page.waitForFunction(start => {
          const element = document.querySelector('#progress');
          return element?.max === 100 && element.value > start && element.value <= 100;
        }, entry.start);
        entry.end = await progress.evaluate(element => element.value);
      });
      await verify(`${viewport.name}/${lang}: atlas opening`, async entry => {
        const next = page.locator('#reader [data-jump="atlas"]');
        await next.click();
        await page.waitForFunction(() => location.hash === '#atlas' && document.querySelector('#atlas'));
        await textIncludes(page.locator('#atlas h2'), ui.atlasTitle, 'Atlas heading');
        assert.deepEqual(await page.locator('#atlas [data-actor]').evaluateAll(buttons => buttons.map(button => button.dataset.actor)), ACTORS);
        const actor = data.cast.find(actor => actor.id === 'xiu');
        await inspectActor(page, actor, castIndex, ui, data.media, entry);
        await capture(page, page.locator('#atlas'), out, entry, `${viewport.name}-${lang}-atlas`);
        await audit(page, viewport, entry);
      });
      for (const actor of data.cast) {
        await verify(`${viewport.name}/${lang}: actor ${actor.id}`, async entry => {
          await inspectActor(page, actor, castIndex, ui, data.media, entry);
          await audit(page, viewport, entry);
        });
      }
    }
  } finally {
    await context.close();
    const responses = [...resources.values()];
    report.network[viewport.name] = {responses, warnings, errors};
    const bad = responses.filter(response => response.status >= 400);
    await verify(`${viewport.name}: resource responses and console`, entry => {
      entry.responses = responses.length;
      assert.ok(responses.length, 'No network responses observed');
      assert.equal(bad.length + errors.length, 0, JSON.stringify({bad, errors}, null, 2));
    });
  }
}

async function main() {
  const {values} = parseArgs({options: {base: {type: 'string'}, out: {type: 'string'}, help: {type: 'boolean', short: 'h'}}});
  if (values.help) {
    console.log('Usage: node scripts/inspect-site.mjs --base https://example.com/guide/ --out artifacts/inspect/live');
    return;
  }
  assert.ok(values.base && values.out, 'Both --base URL and --out directory are required');
  const base = new URL(values.base);
  assert.ok(['https:', 'http:'].includes(base.protocol) && !base.username && !base.password, 'Use an HTTP or HTTPS base URL');
  const out = resolve(values.out);
  await mkdir(out, {recursive: true});
  const report = {base: base.href, startedAt: new Date().toISOString(), viewports: VIEWPORTS, cases: [], network: {}};
  const verify = async (name, action) => {
    const entry = {name};
    report.cases.push(entry);
    try {
      await action(entry);
      entry.passed = true;
    } catch (error) {
      entry.passed = false;
      entry.error = error.message;
      console.error(`FAIL ${name}\n${entry.error}`);
    }
  };
  let browser;
  try {
    const [interfaceData, guides, cast, prequels, silver] = await Promise.all(
      ['interface', 'guides', 'cast', 'media-prequels', 'media-silver'].map(contents));
    const data = {interface: interfaceData, guides, cast, media: {...prequels, ...silver}};
    const {module, version} = loadPlaywright();
    report.playwright = version;
    browser = await module.chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
    report.browser = browser.version();
    const request = await module.request.newContext();
    try {
      await verify('Missing public subpath returns real 404', async entry => {
        const nonce = Date.now().toString(36);
        entry.paths = [];
        for (const path of [`__inspect-missing-${nonce}/`, `media/__inspect-missing-${nonce}.webp`]) {
          const url = new URL(path, base).href;
          const response = await request.get(url, {maxRedirects: 0, timeout: 15000});
          entry.paths.push({url, status: response.status()});
        }
        assert.ok(entry.paths.every(path => path.status === 404), `Expected two real 404s: ${JSON.stringify(entry.paths)}`);
      });
    } finally {
      await request.dispose();
    }
    for (const viewport of VIEWPORTS) await runViewport(browser, viewport, data, base, out, report, verify);
  } catch (error) {
    await verify('Inspection could start and finish', () => { throw error; });
  } finally {
    if (browser) await browser.close();
    report.finishedAt = new Date().toISOString();
    report.passed = report.cases.length > 0 && report.cases.every(entry => entry.passed);
    const path = join(out, 'site-report.json');
    await writeFile(path, `${JSON.stringify(report, null, 2)}\n`);
    const failures = report.cases.filter(entry => !entry.passed).length;
    console.log(`${report.passed ? 'PASS' : 'FAIL'} ${report.cases.length - failures}/${report.cases.length} cases, ${path}`);
    if (!report.passed) process.exitCode = 1;
  }
}

await main();
