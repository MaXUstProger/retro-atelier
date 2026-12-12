# Предрелизная подготовка Officina Vellaro

**Проект завершён. Сайт опубликован.** Руководитель вручную разместил Officina Vellaro на Timeweb. [Опубликованный сайт](https://officina-vellaro.tw1.ru/)

По сведениям руководителя, в панели Timeweb подтверждена привязка домена к сайту `kitstation` с публичной директорией `kitstation/public_html/`. В ней находились стандартный `index.htm` Timeweb и `cgi-bin/`. На тарифе доступны два сайта, поэтому используется эта свободная директория. Действующий WordPress-сайт `kitstation.ru` расположен отдельно, в `wordpress_h7mj6/public_html/`. Его файлы и настройки исключены из работ.

По предоставленным результатам, DNS работает (IPv4 — `92.53.96.189`, IPv6 — `2a03:6f00:1::5c35:60bd`). SSL прошёл проверку, редирект HTTP → HTTPS работает. При предрелизной проверке редирект возвращал `301 Moved Permanently` с `Location: https://officina-vellaro.tw1.ru/`. После публикации проверенные публичные ресурсы вернули `200 OK`.

## Выполненные проверки

- SEO сверил исходный HTML с [контентом](content.md) и [SEO-требованиями](seo.md). Подтверждены UTF-8, `lang="ru"`, viewport, точные Title и Description, 1 H1 / 5 H2 / 16 H3, семь утверждённых `alt`, семантические области и контент в исходном HTML. Запрещающих индексацию тегов нет.
- Семь изображений декодируются как WebP, фактические размеры совпадают с атрибутами HTML. У hero стоит `fetchpriority="high"`, шесть остальных изображений используют `loading="lazy"` и `decoding="async"`. Внешних библиотек и ресурсов нет. Изображения и клиентский код сохранены.
- В локальный HTML подключены один canonical, полный блок Open Graph и один JSON-LD. Корневые `robots.txt` и `sitemap.xml` созданы. Их адреса согласованы с HTML.
- В предыдущей итерации координатор открыл сайт в Chrome через локальный HTTP на `127.0.0.1`. Загружены десять файлов, все семь WebP декодировались, ошибок консоли и запроса `/favicon.ico` не было. Контрольные суммы публичных файлов до и после подготовки совпали.

| Элемент | Утверждённое значение |
|---|---|
| Title | Реставрация и создание ретроавтомобилей — Officina Vellaro |
| Description | Officina Vellaro — премиальное ателье классических автомобилей 1920–1970-х годов. Реставрация, восстановление двигателей и интерьеров, индивидуальные и гоночные проекты. |
| H1 | Реставрация и создание ретроавтомобилей |

## Подключённые SEO-настройки

Ниже приведены SEO-настройки релиза. Результаты внешних проверок приведены в [отчёте QA](qa-report.md#проверка-опубликованной-версии).

### Canonical

```html
<link rel="canonical" href="https://officina-vellaro.tw1.ru/">
```

### robots.txt

```text
User-agent: *
Disallow:

Sitemap: https://officina-vellaro.tw1.ru/sitemap.xml
```

Пустой `Disallow` сохраняет открытый обход. При публикации проверить также HTTP-заголовки, которые сервер фактически отдаёт.

### sitemap.xml

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://officina-vellaro.tw1.ru/</loc>
  </url>
</urlset>
```

### Open Graph

```html
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="Officina Vellaro">
<meta property="og:title" content="Реставрация и создание ретроавтомобилей — Officina Vellaro">
<meta property="og:description" content="Officina Vellaro — премиальное ателье классических автомобилей 1920–1970-х годов. Реставрация, восстановление двигателей и интерьеров, индивидуальные и гоночные проекты.">
<meta property="og:url" content="https://officina-vellaro.tw1.ru/">
<meta property="og:image" content="https://officina-vellaro.tw1.ru/assets/images/og-image.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="Крупный план серебристо-зелёного Aston Martin DB4 GT у каменной виллы">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
```

Создан отдельный `assets/images/og-image.jpg` из `assets/images/hero-desktop.webp`. Фактически подтверждены формат JPEG, разрешение 1200 × 630 px и вес 194 860 байт. Кадрирование должно сохранить фару, решётку и линии кузова. Изображение относится к соцпревью и не подключено как фотография лендинга. Оценка кадрирования входит в визуальную проверку и регрессию. Превью целевых платформ проверяются после публикации. [Протокол Open Graph](https://ogp.me/)

### Schema.org JSON-LD

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://officina-vellaro.tw1.ru/#website",
      "url": "https://officina-vellaro.tw1.ru/",
      "name": "Officina Vellaro",
      "inLanguage": "ru"
    },
    {
      "@type": "WebPage",
      "@id": "https://officina-vellaro.tw1.ru/#webpage",
      "url": "https://officina-vellaro.tw1.ru/",
      "name": "Реставрация и создание ретроавтомобилей — Officina Vellaro",
      "description": "Officina Vellaro — премиальное ателье классических автомобилей 1920–1970-х годов. Реставрация, восстановление двигателей и интерьеров, индивидуальные и гоночные проекты.",
      "inLanguage": "ru",
      "isPartOf": {
        "@id": "https://officina-vellaro.tw1.ru/#website"
      }
    }
  ]
}
</script>
```

В одном блоке описаны сайт и страница, связанные через `isPartOf`. Типы и свойства сверены со словарём Schema.org, JSON из подключённого блока разобран локально. Внешний Schema Markup Validator не запускался. Микроразметка организации, услуг, рейтингов, контактов и другие неутверждённые типы в него не входят. Эта разметка не гарантирует расширенного результата, роста позиций или трафика. [WebSite](https://schema.org/WebSite) · [WebPage](https://schema.org/WebPage) · [isPartOf](https://schema.org/isPartOf)

## Favicon

Утверждён вариант №1, монограмма OV на тёмно-зелёном фоне #16392F с кремовыми буквами #F6F1E7. Файл `favicon.svg` подключён как `<link rel="icon" type="image/svg+xml" href="favicon.svg">`. Подтверждены размер области 100 × 100 единиц SVG, радиус фона 8 и перевод букв в контуры. Вес файла — 1 852 байта. В предыдущем цикле временный `data:,` устранял лишний запрос `/favicon.ico` (BUG-001).

В независимом дизайн-ревью Chrome отрисовал SVG в 16, 32 и 64 px на светлом и тёмном фоне. Монограмма читается, тонкие засечки при 16 px сглаживаются. Проверен HTML-рендер, вкладка графического интерфейса отдельно не проверялась. JPEG сохраняет целую фару, читаемую решётку, капот и крыло без растяжения. В контрольном локальном HTTP-прогоне Chrome загрузил favicon, запросов к `/favicon.ico` и `og-image.jpg` при обычном просмотре не было.

## Файлы для выгрузки

**Локальный пакет — 14 файлов.** Сохранить расположение относительно корня публикации:

- `index.html`
- `favicon.svg`
- `robots.txt`
- `sitemap.xml`
- `assets/css/style.css`
- `assets/js/main.js`
- `assets/images/hero-desktop.webp`
- `assets/images/atelier-workshop.webp`
- `assets/images/gallery-jaguar-e-type.webp`
- `assets/images/gallery-pre-war-coupe.webp`
- `assets/images/gallery-racing-roadster.webp`
- `assets/images/gallery-ford-model-t.webp`
- `assets/images/gallery-classic-convertible.webp`
- `assets/images/og-image.jpg`

Вес локального пакета перед финальной правкой CSS составлял 1 536 763 байта.

За пределами публичной директории оставить `.git/`, `.codex/`, `docs/`, `AGENTS.md`, `README.md`, `.gitignore`, дизайн-прототипы, внутренние отчёты и проверочные скриншоты. Не выгружать рабочую папку целиком.

## Ручная публикация

Сайт вручную размещён руководителем в `kitstation/public_html/`. После финальной корректировки отступа в основной карточке услуг обновлённый CSS загружен на хостинг.

## Результаты публичных проверок

- MIME-типы проверены. JavaScript отдаётся с устаревшим, но рабочим типом `application/x-javascript`.
- Open Graph отображается корректно. Валидатор показал 0 ошибок и 4 предупреждения. Schema Markup Validator для `WebPage` показал 0 ошибок и 0 предупреждений.
- Проверка на физическом смартфоне пройдена. Замеры PageSpeed Insights выполнены до последней корректировки CSS. [Полные результаты](qa-report.md#проверка-опубликованной-версии)
- Фактическая индексация не подтверждена.

## Очистка репозитория

Удалены промежуточные прототипы и пустой `docs/.gitkeep`. Основная версия от них не зависит. Утверждённые решения, [история разработки](development-history.md) и отчёты сохранены. Ссылки на удалённые прототипы заменены ссылкой на основную страницу.

## Оставшиеся проверки QA и вопросы

[QA-отчёт](qa-report.md) сохраняет результаты основного цикла и предрелизной регрессии. Дополнительно остаются Firefox, Safari, отдельный запуск локального Lighthouse, системный буфер обмена, скринридер и пользовательское автозаполнение. Результат проверки на физическом смартфоне зафиксирован в послерелизных проверках. Полевые Core Web Vitals не представлены.
