---
title: Расширение данных, CMS и сборка
description: >
  Продвинутая настройка VitePress и темы Neptu: TypeScript вместо YAML,
  кастомные поля категорий и авторов, интеграция с Headless CMS,
  свободная схема themeConfig, трансформ-хуки сборки и управление JSON-LD.
authorId: ivan-k
date: 2026-08-04
category: advanced
tags: [advanced, config, build, cms]
descriptionAsPreview: true
---

Когда возможностей декларативной настройки в YAML становится недостаточно, тема
Neptu предоставляет низкоуровневые механизмы интеграции: динамические конфигурации на
TypeScript, свободную схему метаданных для CMS, трансформ-хуки на этапе сборки и
ручное управление SEO-микроразметкой.

## TypeScript вместо YAML

Любой YAML-конфиг темы можно заменить (или дополнить) TypeScript-модулем.
Положите рядом файл с расширением `.ts` и тем же именем, экспортировав итоговое
значение через `default`:

| YAML-файл | TypeScript-файл | Где размещается |
| --- | --- | --- |
| `site.yaml` | `site.ts` | Корень `src/`, общий для всех языков |
| `_site.yaml` | `_site.ts` | Папка конкретной локали (`src/<локаль>/`) |
| `_authors.yaml` | `_authors.ts` | Папка локали |
| `_categories.yaml` | `_categories.ts` | Папка локали |

### Зачем это нужно

TypeScript-файлы позволяют вычислять значения динамически: перебирать массивы
через `.map()`, импортировать переменные окружения, брать данные из внешних JSON-файлов
или генерировать реестры по формулам:

```ts
// src/ru/_categories.ts
const defaultMeta = { icon: 'fa6-solid:folder-open', color: '#3b82f6' }

export default [
  { id: 'guides', name: 'Руководства', slug: 'rukovodstva' },
  { id: 'news', name: 'Новости', slug: 'novosti' },
  { id: 'advanced', name: 'Продвинутое', slug: 'prodvinutoe' },
].map((category) => ({ ...defaultMeta, ...category }))
```

### Правила работы

* **Приоритет `.ts`**: если в директории есть и `.yaml`, и `.ts`, загружается TypeScript-файл, а YAML игнорируется.
* **Формат экспорта**: модуль обязан содержать `export default` той же структуры, что ожидает YAML (объект для `site`, массив для `authors` и `categories`). Значение проходит валидацию схемы.
* **Шаблоны `${...}`**: интерполяция строк вроде `'${t.links.links}'` работает **только в YAML**. В TypeScript используйте обычный код и импорты.
* Изменения в `.ts`-файлах отслеживаются dev-сервером на лету так же, как и YAML.

---

## Схемы валидации и подсказки в IDE (JSON Schema)

Чтобы получить автодополнение по <kbd>Ctrl</kbd>+<kbd>Space</kbd>, проверку типов и всплывающие подсказки с описанием каждого параметра прямо в редакторе (VS Code, Cursor, Neovim, WebStorm/IntelliJ), подключите официальные JSON-схемы темы.

Схемы валидируют конфигурацию на лету и предотвращают опечатки в именах параметров и допустимых значениях (например, названиях цветовых схем `blue | green | teal...` или стилевых пресетов `soft | brutal | editorial...`).

### 1. Подключение через директиву в начале файла

Добавьте специальный комментарий для `yaml-language-server` в самую первую строку соответствующего YAML-файла:

**Для `site.yaml` (Уровень 2) и `src/<локаль>/_site.yaml` (Уровень 3):**
```yaml
# yaml-language-server: $schema=https://unpkg.com/vitepress-theme-neptu/schema/site.schema.json
```

**Для `src/<локаль>/_categories.yaml`:**
```yaml
# yaml-language-server: $schema=https://unpkg.com/vitepress-theme-neptu/schema/categories.schema.json
```

**Для `src/<локаль>/_authors.yaml` (или секции `authors` в `site.yaml`):**
```yaml
# yaml-language-server: $schema=https://unpkg.com/vitepress-theme-neptu/schema/authors.schema.json
```

### 2. Централизованное подключение для проекта (VS Code / Cursor)

Чтобы не добавлять строчку с комментарием в каждый отдельный YAML-файл, схему можно настроить один раз для всего проекта в файле `.vscode/settings.json` (требуется популярное расширение [Red Hat YAML](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml)):

```json
{
  "yaml.schemas": {
    "https://unpkg.com/vitepress-theme-neptu/schema/site.schema.json": [
      "src/site.yaml",
      "src/*/_site.yaml"
    ],
    "https://unpkg.com/vitepress-theme-neptu/schema/categories.schema.json": [
      "src/*/_categories.yaml"
    ],
    "https://unpkg.com/vitepress-theme-neptu/schema/authors.schema.json": [
      "src/*/_authors.yaml"
    ]
  }
}
```

После этого редактор автоматически подхватит схемы для всех YAML-файлов темы, обеспечивая строгую типизацию и интерактивные подсказки.

---

## Кастомные поля в данных и интеграция с CMS

### Кастомные поля категорий

В реестр `_categories.yaml` (или `_categories.ts`) можно добавлять любые
произвольные поля — например, `description`, `icon`, `color` или `order`:

```yaml
# src/ru/_categories.yaml
- id: 'writing'
  name: 'Контент'
  slug: 'kontent'
  description: 'Всё о создании и публикации статей'
  accentColor: '#10b981'
```

Тема не отображает неизвестные поля в стандартных шаблонах, но они гарантированно
проходят сквозь конвейер сборки и попадают в нормализованный массив
`frontmatter.categories[]` каждого поста, привязанного к этой категории. Их
можно читать в собственных Vue-компонентах или использовать в Headless CMS.

### Теги для CMS (`_tags.yaml`)

Теме Neptu не требуется общий реестр тегов: теги создаются динамически прямо в
frontmatter постов (`tags: [vue, markdown]`).

Однако многие визуальные CMS (например, Sveltia CMS или Decap CMS) требуют
фиксированный список значений для автодополнения. Для этого можно завести
отдельный файл `src/<локаль>/_tags.yaml`:

```yaml
# src/ru/_tags.yaml (только для CMS, тема файл не читает)
- frontmatter
- config
- seo
- vue
```

Настройте виджет в CMS так, чтобы он читал список вариантов из `_tags.yaml`, но
сохранял в статью обычную строку. Так в проекте не возникнет конфликтующих
источников данных.

### Пользовательские поля в `themeConfig` (свободная схема)

Схема `themeConfig` не ограничивает набор ключей: в конфиг любого уровня можно
добавлять произвольные поля. Они сливаются через deep-merge и доступны в рантайме
через composable `useThemeConfig()`:

```ts
// .vitepress/config.ts (Уровень 1)
export default async () => defineBlogConfig({
  themeConfig: {
    apiUrl: process.env.VITE_API_URL || 'https://api.example.com',
  },
})
```

```yaml
# src/site.yaml (Уровень 2) — интерполяция из уровня 1
themeConfig:
  postsEndpoint: '${config.themeConfig.apiUrl}/v1/posts'
  showAdBanners: true
```

Чтение в любом Vue-компоненте:

```vue
<script setup lang="ts">
import { useThemeConfig } from 'vitepress-theme-neptu/composables'

const { theme } = useThemeConfig()
console.log(theme.value.apiUrl)        // "https://api.example.com"
console.log(theme.value.postsEndpoint) // "https://api.example.com/v1/posts"
</script>
```

### Двухпроходный резолвинг шаблонных строк

Все YAML-файлы темы поддерживают интерполяцию переменных: `${theme.*}`,
`${config.*}`, `${site.*}`, `${t.*}`, `${localeIndex}`. Подстановка происходит в два этапа:

1. **При первичном парсинге YAML**: доступны `{ config, theme, t, localeIndex }`. Значения `${site.*}` на этом этапе ещё не вычислены и остаются как есть.
2. **После полного слияния всех слоёв локали**: контекст дополняется объектом `site`, и все оставшиеся переменные разрешаются окончательно.

---

## Трансформ-хуки сборки VitePress

Тема позволяет подключать стандартные build-хуки VitePress внутри
`defineBlogConfig`. Пользовательские хуки вызываются **после** встроенных
трансформеров темы:

```ts
// .vitepress/config.ts
export default async () => defineBlogConfig({
  siteUrl: 'https://myblog.org',

  async transformPageData(pageData, ctx) {
    // Встроенные трансформеры темы уже отработали:
    // collectImageDimensions -> transformTitle -> transformPageMeta -> resolveDescription
    pageData.frontmatter.customComputedField = 'значение'
  },

  async transformHead(ctx) {
    // Добавление произвольных тегов в <head>
    return [['meta', { name: 'build-id', content: String(Date.now()) }]]
  },

  async buildEnd(siteConfig) {
    // Срабатывает в самом конце, после генерации лент, robots.txt и индекса Pagefind
  },
})
```

Если вам нужно выполнить свой хук **до** встроенных механизмов темы,
используйте стандартный механизм наследования
[`extends`](https://vitepress.dev/reference/site-config#extends) в VitePress.

### Предупреждения при сборке

`defineBlogConfig` валидирует критически важные параметры на старте и выводит
предупреждения в терминал:

* **Отсутствует `siteUrl`**: отключает генерацию корректных абсолютных URL для
  sitemap, RSS, canonical и Open Graph.
* **Пустые `locales`**: сайт не имеет ни одной активной папки локали.

---

## Исключение файлов и фильтрация сборки

### Исключение файлов через `srcExclude`

Флаг `draft: true` скрывает пост из списков и закрывает его от индексации (`noindex`),
но оставляет страницу доступной по прямой ссылке в продакшен-сборке.

Если вам требуется, чтобы черновики физически не компилировались в HTML,
исключите их на уровне VitePress через опцию `srcExclude`:

```ts
// .vitepress/config.ts
export default async () => defineBlogConfig({
  srcExclude: ['**/*.draft.md', '**/_notes/**'],
})
```

### Атрибут `data-pagefind-ignore`

При индексации поисковым движком Pagefind в результаты попадает только полезный
текст статьи. Если вы создаёте собственный компонент или макет и хотите скрыть его
от поискового сниппета, добавьте атрибут `data-pagefind-ignore`:

```html
<div data-pagefind-ignore>
  Этот служебный блок не попадет в результаты поиска.
</div>
```

---

## Продвинутая микроразметка JSON-LD

Тема по умолчанию формирует валидную схему Schema.org `BlogPosting` для каждого
поста. Поле `jsonLd` во frontmatter позволяет тонко управлять этой разметкой:

### 1. Глубокое слияние (YAML-объект)

Если передать в `jsonLd` объект YAML, он будет рекурсивно объединён
(deep-merge) с автогенерируемой схемой. Массивы при этом заменяются целиком:

```yaml
---
title: Руководство по архитектуре
jsonLd: |
  "@type": TechArticle
  proficiencyLevel: Advanced
  dependencies: VitePress, Vue 3
---
```

В результате тип статьи сменится на `TechArticle`, а базовые поля (`headline`,
`datePublished`, `author`, `image`) сохранятся.

### 2. Полная замена (JSON-строка)

Если передать строковый JSON, автогенерация отключается полностью, и строка
вставляется в `<script type="application/ld+json">` как есть:

```yaml
---
title: Часто задаваемые вопросы
jsonLd: '{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[]}'
---
```

### 3. Сложные графы связей (`isPartOf`)

С помощью глубокого слияния можно дополнять схему связями с сайтом или внешними коллекциями:

```yaml
jsonLd: |
  isPartOf:
    "@type": Blog
    name: "Инженерный блог"
    url: "https://myblog.org"
```

---

## Свои подкаст-платформы и оффлайн-иконки

Тема поддерживает 15 встроенных подкаст-платформ. Чтобы добавить собственную
площадку глобально, используйте реестр `themeConfig.podcastPlatforms`:

```yaml
# src/site.yaml
themeConfig:
  podcastPlatforms:
    podbean:
      label: Podbean
      icon: 'simple-icons:podbean'    # иконка из каталога Iconify
    zvuk:
      label: { ru: 'Звук', en: 'Zvuk' }
      iconUrl: '/icons/zvuk.svg'      # собственный SVG-файл из public/
```

> [!WARNING] Оффлайн-иконки
> В поставку темы включён оптимизированный оффлайн-набор иконок только для 15
> стандартных платформ. Кастомные имена из `icon` будут подгружаться с
> `api.iconify.design` в рантайме. Чтобы избежать внешних запросов, используйте
> локальный `iconUrl` или зарегистрируйте иконку в бандле через `addIcon()` в
> своём `.vitepress/theme/index.ts`.

---

## Интеграция сторонних CMP через `useConsent()`

Если вы используете собственную систему согласия на куки (CMP), связать её с
темой и механизмом Google Consent Mode v2 можно через composable `useConsent()`:

```vue
<!-- .vitepress/theme/CookieBanner.vue -->
<script setup lang="ts">
import { useConsent } from 'vitepress-theme-neptu/composables'

const {
  consent,
  hasDecided,
  set,
  acceptAll,
  rejectAll,
  reset,
} = useConsent()

function onAccept() {
  // Обновляет сигналы Google Consent Mode v2 и перерисовывает рекламные слоты
  set({
    analytics: true,
    ads: true,
    adUserData: true,
    adPersonalization: true,
  })
}
</script>

<template>
  <div v-if="!hasDecided" class="cookie-banner">
    <p>Мы используем куки для аналитики и персонализации.</p>
    <button @click="onAccept">Принять всё</button>
    <button @click="rejectAll">Отклонить</button>
  </div>
</template>
```

Решение посетителя сохраняется в `localStorage` (ключ `neptu-consent`) и
автоматически синхронизируется между всеми открытыми вкладками.

---

Далее: [Диаграммы Mermaid и формулы KaTeX](mermaid-and-katex)
