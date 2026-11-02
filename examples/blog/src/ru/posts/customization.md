---
title: Кастомизация — цветовые схемы, стили, шрифты и внешний вид
description: >
  Восемь цветовых схем и шесть стилевых пресетов, собственный оттенок через
  CSS-переменные, светлая и тёмная темы, свои шрифты, иконки, фон главной,
  стилизация оглавления и печатная версия статьи.
authorId: ivan-k
date: 2026-08-04
category: advanced
tags: [theme, config, styling]
descriptionAsPreview: true
---

Тема поставляется с **восемью** готовыми цветовыми схемами. Выбирают одну из них
одной строкой в YAML — ничего импортировать не нужно. В демо по умолчанию
включена **синяя схема (blue)**, но её можно поменять пикером в верхней панели.

<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px;margin:1.5rem 0;">
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(213,66%,46%)"></div><small>blue · hue 213</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(115,70%,37%)"></div><small>green · hue 115</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(270,66%,46%)"></div><small>purple · hue 270</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(30,66%,46%)"></div><small>amber · hue 30</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(180,66%,46%)"></div><small>teal · hue 180</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(345,66%,46%)"></div><small>rose · hue 345</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(320,66%,46%)"></div><small>magenta · hue 320</small></div>
  <div style="text-align:center"><div style="height:56px;border-radius:10px;background:hsl(0,0%,30%)"></div><small>monochrome</small></div>
</div>

## Выбор схемы

Цветовая схема задаётся в файле конфигурации `site.yaml` (или в `themeConfig` в `.vitepress/config.ts`):

```yaml
# site.yaml
themeConfig:
  defaultColorTheme: 'teal' # blue | green | purple | amber | teal | rose | magenta | monochrome
  defaultStylePreset: 'editorial' # soft | sharp | brutal | glass | editorial | mono
```

Импортировать CSS-файлы схем не нужно: базовая тема загружает все пресеты сама, а выбранная схема применяется инлайн-скриптом в `<head>` — без мигания страницы.

## Пикеры темы (`colorPicker`, `stylePicker`)

В теме два рантайм-переключателя — по одному на ось — и оба **выключены по
умолчанию**: блог обычно поставляется с одним выбранным видом, а пикеры нужны
демо-сайтам вроде этого. Включаются независимо:

```ts
// .vitepress/config.ts
export default {
  themeConfig: {
    // Применяется к тем, кто зашёл впервые; сохранённый выбор всегда важнее.
    defaultColorTheme: 'blue',
    defaultStylePreset: 'soft',

    colorPicker: true, // иконка палитры в верхней панели
    stylePicker: true, // иконка форм в верхней панели
  },
}
```

Выбор посетителя пишется в `localStorage` и восстанавливается инлайн-скриптом в
`<head>` до первой отрисовки — мигания чужой темы нет.

Задать `defaultColorTheme` / `defaultStylePreset` достаточно само по себе:
чтобы поменять вид сайта, пикер не нужен.

## Стилевые пресеты (`data-style`)

Цвет — только одна ось. Вторая, **форма**, живёт в отдельном атрибуте
`data-style`, и они свободно комбинируются: `blue` + `brutal` — совсем другой
блог, чем `blue` + `soft`, при тех же постах и компонентах.

| Пресет | Как выглядит |
|--------|--------------|
| `soft` | По умолчанию. Скругления, мягкие тени — обычный вид блога |
| `sharp` | Прямые углы, плоские поверхности |
| `brutal` | Жёсткие рамки 2px, смещённые тени, кнопки капсом |
| `glass` | Полупрозрачные поверхности, блюр, глубокие тени |
| `editorial` | Serif-заголовки, карточки без обвязки, широкий интерлиньяж |
| `mono` | Моноширинный шрифт всюду, тонкие рамки, никаких теней |

Пресеты **общие с темой лендинга** — один и тот же файл
`vitepress-theme-neptu/style-presets.css` одевает оба пакета, поэтому блог и
лендинг на одном домене читаются как один сайт.

Пресет никогда не называет цвет. Он читает мостовые токены, которые тема
определяет под свою палитру (`--neptu-c-ink`, `--neptu-c-surface`,
`--neptu-shadow-*`, …) — именно это позволяет одному файлу обслуживать две
цветовые системы. Чтобы сделать свой, скопируйте встроенный блок и поменяйте
токены формы:

```css
[data-style='compact'] {
  --neptu-radius-md: 0.25rem;
  --neptu-card-shadow: none;
  --neptu-card-shadow-hover: none;
  --neptu-lift: 0px;
  /* … задайте остальной набор токенов, см. комментарий в шапке файла */
}
```

Свои id работают как `defaultStylePreset` или как атрибут `data-style`, который
вы выставляете сами; встроенный пикер показывает только встроенные пресеты.

## Собственный оттенок (Hue)

Каждая схема управляется двумя CSS-переменными. Чтобы задать собственный оттенок,
переопределите их в `.vitepress/theme/styles.css`:

```css
:root {
  --primary-hue: 115; /* акцентный цвет: кнопки, ссылки, активные состояния */
  --layout-hue: 200;  /* нейтральный оттенок интерфейса: рамки, поверхности */
}
```

`--primary-hue` и `--layout-hue` независимы, поэтому вы можете сочетать яркий
акцентный цвет с иначе оттонированным нейтральным интерфейсом.

## Светлое / тёмное оформление

Независимо от цветовой схемы, тема поддерживает светлое и тёмное оформление «из коробки»
— попробуйте переключатель солнце/луна в верхней панели. Каждая схема содержит
описание обоих вариантов, поэтому дополнительная настройка не требуется.

## Пользовательские шрифты

Свои стили живут в `.vitepress/theme/styles.css`. Файл обязательно начинается с двух
импортов — тема стилизована Tailwind v4:

```css
/* .vitepress/theme/styles.css */
@import 'tailwindcss';
@import 'vitepress-theme-neptu/tailwind-source.css';
```

По умолчанию тема использует безопасный веб-стек шрифтов (`Arial, 'Helvetica Neue',
Helvetica, sans-serif` — быстрая загрузка, без сдвига вёрстки). Чтобы использовать свой шрифт,
подключите его в `head` и переопределите две CSS-переменные — ничего больше не требуется,
вся тема применит их автоматически:

```ts
// .vitepress/config.ts — загрузка шрифта
head: [
  ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
  ['link', { href: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&family=Fira+Code&display=swap', rel: 'stylesheet' }],
],
```

```css
/* .vitepress/theme/styles.css — применение */
:root {
  --font-body: 'Roboto', ui-sans-serif, system-ui, sans-serif;   /* текст, заголовки, кнопки */
  --vp-font-family-mono: 'Fira Code', ui-monospace, monospace;   /* блоки кода, аудиоплеер */
}
```

Если шрифт нужен только для заголовков, не меняйте `--font-body`, а переопределите `h1…h6`
в `styles.css`.

## Иконки

Каждое поле `icon:` принимает строку [Iconify](https://icon-sets.iconify.design/) вида `prefix:name`,
например `fa6-solid:hand-holding-heart`. Иконки по умолчанию («Поддержать», свежие,
популярное, RSS и т.д.) можно переопределить глобально в `src/site.yaml`:

```yaml
themeConfig:
  donateIcon: 'fa6-solid:hand-holding-heart'
  recentIcon: 'fa6-solid:bolt'
  featuredIcon: 'fa6-solid:bookmark'
  popularIcon: 'fa6-solid:star'
  byDateIcon: 'fa6-solid:calendar-days'
  authorsIcon: 'mdi:users'
  tagsIcon: 'fa6-solid:tag'
  categoriesIcon: 'fa6-solid:folder-open'  # по умолчанию нет — fallback на tagsIcon
  rssIcon: 'bi:rss-fill'
  atomIcon: 'vscode-icons:file-type-atom'
  youtubeIcon: 'fa6-brands:youtube'
```

`categoriesIcon` не имеет собственного умолчания: если поле не задано,
используется `tagsIcon`. `youtubeIcon` применяется в кнопке видео-ссылки поста.

## Фоновое изображение главной страницы

Фон главной — не часть цветовой схемы, а отдельная настройка в YAML. Именно так
сделано это демо:

```yaml
# src/site.yaml
themeConfig:
  home:
    background:
      type: parallax   # none | parallax
      image: 'https://images.unsplash.com/photo-...'
```

Подробнее о блоках главной — в [Домашней странице](home-page).

## Макеты и слоты главной страницы

Если стандартных параметров `themeConfig.home` недостаточно, главную страницу можно
собрать из отдельных строительных компонентов (`HomeHero`, `HomeSections`,
`HomeLatestPosts` и др.) или обернуть в слоты `#home-before` и `#home-after`.

Подробная инструкция по сборке главной страницы и макетам — в статье
[Свои макеты, слоты и компоненты страницы](layouts-and-slots#кастомизация-главной-страницы).

## Печать

Настраивать нечего: при печати страницы тема сама скрывает сайдбар, верхнюю
панель, футер сайта, интерактивные блоки под статьёй и кнопки возврата наверх.
Статья занимает всю ширину листа, длинные строки кода переносятся, крупные
медиа-блоки не разрываются между страницами, а у внешних ссылок печатается их
адрес.

Чтобы убрать с печатной версии собственный элемент, добавьте атрибут
`data-print-ignore`:

```html
<aside data-print-ignore>Этот блок нужен только на экране.</aside>
```

## Правая колонка и оглавление

Правая колонка макета поста — третья колонка справа от текста. В ней живёт
оглавление статьи, а под ним — всё, что вы туда положите: рекламный блок, форма
подписки, промо. Настройки видимости и поведения колонки — в [Настройках
themeConfig](themeconfig-settings#правая-колонка). Здесь —
CSS-переменные и слоты для кастомизации.

### CSS-переменные

Геометрия колонки и оформление задаются CSS-переменными:

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `--aside-width` | `300px` | Ширина колонки |
| `--aside-top` | `100px` | Отступ сверху для sticky-контента |
| `--aside-gap` | `1.5rem` | Отступ между статьёй и колонкой |
| `--aside-padding-x` | `1rem` | Внутренние горизонтальные поля |
| `--aside-breakpoint` | `1550px` | Справочно: порог показа |
| `--toc-indent` | `0.85rem` | Отступ на уровень вложенности |
| `--toc-link-active-color` | цвет ссылки | Активный пункт оглавления |
| `--toc-box-border` | серый | Рамка сворачиваемого блока |
| `--ad-block-margin` | `2.5rem` | Отступы вокруг блока в тексте |
| `--ad-label-color` | серый | Цвет подписи «Реклама» |

```css
/* .vitepress/theme/styles.css */
:root {
  --aside-width: 336px;
  --aside-top: 120px;
}
```

`--aside-breakpoint` — информационная переменная: медиазапросы в CSS не умеют
читать custom properties, поэтому сам порог зашит в компоненты. Если нужен
другой брейкпоинт, переопределите медиазапросы для `.aside-container` и
`.toc-collapsible--auto` в своём CSS.

Классы для тонкой стилизации: `.aside-container`, `.aside-content`,
`.toc-aside`, `.toc-collapsible`, `.toc-link`, `.neptu-ad`.

### Слот `aside`

Если в колонку нужно положить что-то своё (форму подписки, промо-блок),
используйте слот `#aside` в `Layout.vue`. Подробнее об архитектуре слотов макета —
в статье [Свои макеты, слоты и компоненты страницы](layouts-and-slots#слот-aside-в-правой-колонке).

## Стилизация страницы выбора языка

Корневая страница `/` (для многоязычных сайтов) построена из компонента
`LocaleSelector`. Описание её поведения — в
[Переводах интерфейса](i18n-translations#корневая-страница-сайта).
Здесь — CSS-структура и переменные для кастомизации.

Компонент использует следующие классы:

| Класс | Элемент |
| --- | --- |
| `.locale-selector-wrapper` | Внешний контейнер всей страницы |
| `.locale-selector` | Основная область с фоновыми градиентами |
| `.locale-selector__panel` | Карточка с заголовком и ссылками |
| `.locale-selector__title` | Заголовок сайта (`<h1>`) |
| `.locale-selector__links` | Навигация со ссылками на локали (`<nav>`) |
| `.locale-selector__link` | Ссылка на одну локаль (`<a>`) |
| `.locale-selector__link--detected` | Модификатор: язык, определённый из браузера |
| `.locale-selector__label` | Блок с названием языка и кодом внутри ссылки |
| `.locale-selector__arrow` | Стрелка справа в ссылке |

Визуальные значения вынесены в CSS-переменные на `.locale-selector-wrapper`.
Их можно переопределить в своём CSS — без `!important` и борьбы со scoped-стилями:

```css
.locale-selector-wrapper {
  --locale-selector-bg: #f8f4ff;
  --locale-selector-panel-bg: rgba(255, 255, 255, 0.9);
  --locale-selector-panel-border: 1px solid #e8e0f0;
  --locale-selector-panel-radius: 1.5rem;
  --locale-selector-title-color: #6b21a8;
  --locale-selector-link-bg: #faf5ff;
  --locale-selector-link-border: #e9d5ff;
  --locale-selector-link-hover-bg: #f3e8ff;
  --locale-selector-link-hover-border: #a855f7;
  --locale-selector-arrow-color: #a855f7;
}
```

Полный список переменных с значениями по умолчанию — в исходнике компонента
`LocaleSelector.vue`. Тёмная тема переопределяется через `.dark
.locale-selector-wrapper { ... }`.

## Что дальше

Для более глубокой настройки структуры страниц, интеграций и конвейера сборки изучите:

- [Свои макеты, слоты и компоненты страницы](layouts-and-slots) — слоты `Layout.vue`, кастомизация макета поста, `contentLayout` и сборка страниц из блоков.
- [Расширение данных, CMS и сборка](extensibility) — TypeScript-конфиги, кастомные поля категорий, интеграция с CMS, хуки сборки и микроразметка JSON-LD.
- [Справочник компонентов, composables и утилит](components) — полный список экспортов темы.

---

Далее: [Свои макеты, слоты и компоненты страницы](layouts-and-slots)
