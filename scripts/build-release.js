const fs = require('node:fs');
const path = require('node:path');

const root = fs.realpathSync(path.resolve(__dirname, '..'));
const dist = path.join(root, 'dist');
const releaseFiles = [
  'index.html',
  'favicon.svg',
  'robots.txt',
  'sitemap.xml',
  'assets/css/style.css',
  'assets/js/main.js',
  'assets/images/hero-desktop.webp',
  'assets/images/atelier-workshop.webp',
  'assets/images/gallery-jaguar-e-type.webp',
  'assets/images/gallery-pre-war-coupe.webp',
  'assets/images/gallery-racing-roadster.webp',
  'assets/images/gallery-ford-model-t.webp',
  'assets/images/gallery-classic-convertible.webp',
  'assets/images/og-image.jpg',
];

// Проверяем входные файлы до замены уже собранного релиза.
function checkSources() {
  for (const file of releaseFiles) {
    const source = path.join(root, file);
    const info = fs.lstatSync(source, { throwIfNoEntry: false });
    if (!info?.isFile() || fs.realpathSync(source) !== source) {
      throw new Error(`Обязательный файл отсутствует или является ссылкой: ${file}`);
    }
    if (info.size === 0) throw new Error(`Обязательный файл пуст: ${file}`);
  }
}

function buildRelease() {
  checkSources();

  // Готовим копию рядом с dist, чтобы ошибка при копировании сохранила старую сборку.
  const staging = fs.mkdtempSync(path.join(root, '.release-'));
  let totalBytes = 0;
  try {
    for (const file of releaseFiles) {
      const target = path.join(staging, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(root, file), target);
      totalBytes += fs.statSync(target).size;
    }

    // Заменяем только корневую dist. Ссылки и обычные файлы здесь считаются ошибкой.
    const existing = fs.lstatSync(dist, { throwIfNoEntry: false });
    if (existing && (!existing.isDirectory() || existing.isSymbolicLink() || fs.realpathSync(dist) !== dist)) {
      throw new Error('Путь dist занят ссылкой или не является обычной директорией');
    }
    fs.rmSync(dist, { recursive: true, force: true });
    fs.renameSync(staging, dist);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }

  console.log('Файлы релиза в dist/:');
  for (const file of releaseFiles) console.log(`  ${file}`);
  console.log(`Итого: ${releaseFiles.length} файлов, ${totalBytes} байт`);
}

try {
  buildRelease();
} catch (error) {
  console.error(`Сборка релиза не выполнена: ${error.message}`);
  process.exitCode = 1;
}
