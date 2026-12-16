const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const stylesheet = 'assets/css/style.css';
const requiredFiles = [
  'index.html', 'favicon.svg', 'robots.txt', 'sitemap.xml',
  stylesheet, 'assets/js/main.js',
  ...[
    'hero-desktop.webp', 'atelier-workshop.webp', 'gallery-jaguar-e-type.webp',
    'gallery-pre-war-coupe.webp', 'gallery-racing-roadster.webp',
    'gallery-ford-model-t.webp', 'gallery-classic-convertible.webp', 'og-image.jpg',
  ].map((name) => `assets/images/${name}`),
];

let passed = 0;
let failed = 0;

// Каждая проверка сообщает результат и причины всех найденных ошибок.
function report(title, errors) {
  if (errors.length === 0) {
    passed++;
    console.log(`[PASS] ${title}`);
    return;
  }
  failed++;
  console.log(`[FAIL] ${title}`);
  for (const error of errors) console.log(`  - ${error}`);
}

function fileInfo(file) {
  return fs.statSync(path.join(root, file), { throwIfNoEntry: false });
}

function readText(file) {
  if (!fileInfo(file)?.isFile()) return null;
  return fs.readFileSync(path.join(root, file), 'utf8');
}

// Разбирает обычные атрибуты HTML с кавычками и без них.
function attributes(source) {
  const result = new Map();
  for (const [, name, double, single, bare] of source.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    result.set(name.toLowerCase(), double ?? single ?? bare ?? '');
  }
  return result;
}

// Относительные ссылки разрешаются от файла, где они объявлены.
function localFile(reference, source) {
  const value = reference.trim();
  if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#|\?)/i.test(value)) return null;
  const pathname = decodeURIComponent(value.split(/[?#]/, 1)[0]);
  const file = pathname.startsWith('/')
    ? path.resolve(root, `.${pathname}`)
    : path.resolve(root, path.dirname(source), pathname);
  const relative = path.relative(root, file);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error('путь выходит за пределы проекта');
  }
  return relative.split(path.sep).join('/');
}

function checkReference(reference, source, errors, allowDirectoryIndex = false) {
  try {
    const file = localFile(reference, source);
    if (file === null || fileInfo(file)?.isFile()) return file;
    if (allowDirectoryIndex && fileInfo(path.join(file, 'index.html'))?.isFile()) return file;
    errors.push(`${source}: «${reference}» → файл не найден (${file})`);
  } catch (error) {
    errors.push(`${source}: «${reference}» → ${error.message}`);
  }
  return null;
}

// Извлекает url() из таблицы стилей или встроенного CSS.
function checkCss(css, source, errors) {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, double, single, bare] of withoutComments.matchAll(/\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)) {
    checkReference(double ?? single ?? bare, source, errors);
  }
}

function httpUrl(value) {
  if (!/^https?:\/\//i.test(value ?? '')) return null;
  try {
    const url = new URL(value);
    return url.hash ? null : url;
  } catch {
    return null;
  }
}

const missing = [];
const empty = [];
for (const file of requiredFiles) {
  const info = fileInfo(file);
  if (!info?.isFile()) {
    missing.push(`Отсутствует обычный файл ${file}`);
  } else if (info.size === 0) {
    empty.push(`Пустой файл ${file}`);
  }
}
report('Обязательные публичные файлы и изображения', missing);
report('Размер обязательных файлов', [
  ...empty,
  ...(missing.length ? ['Проверка размера отсутствующих файлов невозможна'] : []),
]);

const html = readText('index.html');
const meta = [];
const canonicalLinks = [];
const htmlErrors = [];
const cssErrors = [];
const jsonErrors = [];
const cssFiles = new Set([stylesheet]);
let headings = 0;
let titles = 0;
let nonemptyTitle = false;
let jsonBlocks = 0;

// Один проход по разметке. Комментарии и содержимое script/style/title
// обрабатываются отдельно, чтобы текст внутри них не считался HTML-тегами.
if (html === null) {
  htmlErrors.push('Невозможно прочитать index.html');
} else {
  const tags = /<!--[\s\S]*?(?:-->|$)|<(script|style|title)\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/\1\s*>|<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  for (const [, rawTag, rawAttrs, body, startTag, startAttrs] of html.matchAll(tags)) {
    if (!rawTag && !startTag) continue;
    const tag = (rawTag ?? startTag).toLowerCase();
    const attrs = attributes(rawAttrs ?? startAttrs);
    const rel = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/);
    if (tag === 'h1') headings++;
    if (tag === 'title' && body !== undefined) {
      titles++;
      nonemptyTitle = Boolean(body.replace(/&(?:nbsp|#160|#x0*a0);/gi, ' ').trim());
    }
    if (tag === 'meta') meta.push(attrs);
    if (tag === 'link' && rel.includes('canonical')) canonicalLinks.push(attrs.get('href')?.trim());
    if (tag === 'script' && attrs.get('type')?.trim().toLowerCase() === 'application/ld+json') {
      jsonBlocks++;
      try {
        JSON.parse(body ?? '');
      } catch (error) {
        jsonErrors.push(`Блок JSON-LD №${jsonBlocks}: ${error.message}`);
      }
    }
    for (const name of ['src', 'href', 'poster', ...(tag === 'object' ? ['data'] : [])]) {
      if (!attrs.has(name)) continue;
      const file = checkReference(attrs.get(name), 'index.html', htmlErrors, tag === 'a');
      if (file && tag === 'link' && name === 'href' && rel.includes('stylesheet')) cssFiles.add(file);
    }
    // URL в srcset читается до пробела, чтобы запятая внутри data URI сохранилась.
    for (const name of ['srcset', 'imagesrcset']) {
      const candidates = /(?:^|,)\s*([^\s,]+(?:,[^\s,]*)*)(?:\s+[^,]*)?/g;
      for (const [, url] of (attrs.get(name) ?? '').matchAll(candidates)) {
        const urls = /^data:/i.test(url) ? [url] : url.split(',');
        for (const item of urls) checkReference(item, 'index.html', htmlErrors);
      }
    }
    if (tag === 'style' && body !== undefined) checkCss(body, 'index.html', cssErrors);
    if (attrs.has('style')) checkCss(attrs.get('style'), 'index.html', cssErrors);
  }
}

for (const file of cssFiles) {
  const css = readText(file);
  if (css === null) cssErrors.push(`Невозможно прочитать ${file}`);
  else checkCss(css, file, cssErrors);
}
report('Локальные ресурсы HTML', htmlErrors);
report('Локальные ресурсы CSS url()', cssErrors);
report('Ровно один H1', headings === 1 ? [] : [`Найдено H1: ${headings}`]);
report('Непустые Title и Description', [
  ...(titles === 1 && nonemptyTitle ? [] : ['Нужен один непустой элемент <title>']),
  ...(meta.some((attrs) => attrs.get('name')?.toLowerCase() === 'description' && attrs.get('content')?.trim())
    ? [] : ['Отсутствует непустой meta name="description"']),
]);

const ogFields = [
  'type', 'locale', 'site_name', 'title', 'description', 'url', 'image',
  'image:type', 'image:width', 'image:height', 'image:alt',
];
const missingOg = ogFields.filter((field) => !meta.some((attrs) =>
  attrs.get('property')?.toLowerCase() === `og:${field}` && attrs.get('content')?.trim()));
report('Обязательные метаданные Open Graph', missingOg.map((field) => `Отсутствует непустое поле og:${field}`));
report('Синтаксис JSON-LD', jsonBlocks ? jsonErrors : ['Не найден ни один блок application/ld+json']);

const canonical = canonicalLinks.length === 1 ? httpUrl(canonicalLinks[0]) : null;
const sitemap = (readText('sitemap.xml') ?? '').replace(/<!--[\s\S]*?-->/g, '');
const locations = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([, url]) => httpUrl(url));
const sitemapErrors = [];
if (!canonical) sitemapErrors.push('Нужна одна абсолютная HTTP(S)-ссылка rel="canonical" без фрагмента');
if (!/<urlset\b[^>]*>[\s\S]*<\/urlset\s*>/.test(sitemap) || locations.length !== 1) {
  sitemapErrors.push('Для одностраничного сайта в sitemap.xml ожидается <urlset> с одним <loc>');
}
if (locations.length === 1 && !locations[0]) sitemapErrors.push('В <loc> нужен абсолютный HTTP(S)-адрес без фрагмента');
if (canonical && locations.length === 1 && locations[0] && canonical.href !== locations[0].href) {
  sitemapErrors.push(`Canonical (${canonical.href}) и <loc> (${locations[0].href}) различаются`);
}
report('Согласованность Canonical и Sitemap', sitemapErrors);

const indexErrors = [];
if (html === null) indexErrors.push('Невозможно проверить директивы в index.html');
for (const attrs of meta) {
  const name = attrs.get('name')?.trim().toLowerCase() ?? '';
  const header = attrs.get('http-equiv')?.trim().toLowerCase();
  const content = attrs.get('content') ?? '';
  if ((/^(robots|[\w-]*bot[\w-]*|slurp|baiduspider)$/i.test(name) || header === 'x-robots-tag')
    && /(?:^|[\s,:;])(?:noindex|none)(?=$|[\s,;])/i.test(content)) {
    indexErrors.push(`Запрет индексации в meta ${name || header}: ${content}`);
  }
}
report('Отсутствие noindex', indexErrors);

const robots = readText('robots.txt') ?? '';
const sitemapLinks = [...robots.matchAll(/^\s*Sitemap\s*:\s*(\S+)[ \t]*(?:#.*)?$/gim)]
  .map(([, url]) => httpUrl(url));
const expectedSitemap = canonical ? new URL('/sitemap.xml', canonical).href : null;
const hasSitemap = sitemapLinks.some((url) => url && (expectedSitemap
  ? url.href === expectedSitemap : url.pathname === '/sitemap.xml' && !url.search));
report('Ссылка на Sitemap в robots.txt', hasSitemap
  ? [] : [`Не найдена директива Sitemap с адресом ${expectedSitemap ?? 'корневого sitemap.xml'}`]);

console.log(`\nИтого: успешно — ${passed}, ошибок — ${failed}`);
process.exitCode = failed === 0 ? 0 : 1;
