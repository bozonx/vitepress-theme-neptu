---
title: Свои макеты, слоты и компоненты страницы
description: >
  Архитектура кастомизации макетов темы Neptu: слоты общего Layout.vue, слоты поста,
  contentLayout, сборка страниц из экспортируемых кирпичиков и лента статей на главной.
authorId: ivan-k
date: 2026-08-04
category: advanced
tags: [advanced, layouts, components]
descriptionAsPreview: true
---

Тема Neptu спроектирована по модульному принципу: от готовых настроек в YAML до
полной сборки страниц из отдельных компонентов. Если стандартного оформления
недостаточно, кастомизацию структуры можно вести на четырёх уровнях:

1. **Слоты макета** — добавление собственных блоков (баннеров, форм подписок, виджетов) в фиксированные точки интерфейса.
2. **`contentLayout`** — замена только центральной контентной зоны статьи или страницы с сохранением сайдбара, верхней панели и оглавления.
3. **Сборка из кирпичиков** — создание уникальных шаблонов главной страницы или постов из экспортируемых компонентов темы.
4. **Собственный `layout`** — полная замена страницы произвольным Vue-компонентом.

## Слоты общего макета (`Layout.vue`)

Обвязка страниц — сайдбар, верхняя панель навигации, правая колонка оглавления и
футер — содержит именованные слоты. Чтобы передать в них свой контент, создайте
компонент обёртки `.vitepress/theme/Layout.vue`:

```vue
<!-- .vitepress/theme/Layout.vue -->
<script setup>
import Theme from 'vitepress-theme-neptu'
const { Layout } = Theme
</script>

<template>
  <Layout>
    <!-- Вставка промо-карточки в правую колонку под оглавлением -->
    <template #aside>
      <NewsletterCard />
    </template>

    <!-- Виджет внизу сайдбара -->
    <template #sidebar-bottom>
      <SidebarWidget />
    </template>
  </Layout>
</template>
```

### Доступные слоты общего макета

| Слот | Расположение | Назначение |
| --- | --- | --- |
| `aside` | Правая колонка (на экранах от 1550px) | Формы подписки, промо-блоки, баннеры под оглавлением |
| `sidebar-top` | Верх левого сайдбара | Над логотипом и навигацией |
| `sidebar-middle` | Середина сайдбара | Между группами ссылок |
| `sidebar-bottom` | Низ левого сайдбара | Под всеми ссылками и социальными иконками |
| `sub-sidebar` | Дополнительная секция | Вспомогательная область сайдбара |
| `nav-bar-content-before` | Верхняя панель навигации | Перед основным содержимым шапки (поиском, переключателями) |
| `footer` | Футер сайта | Полная замена встроенного футера |

### Слот `aside` в правой колонке

В правой колонке на экранах шире 1550px отображается оглавление статьи (TOC). Слот
`aside` позволяет разместить дополнительный блок (например, форму рассылки или
акцию) прямо под оглавлением. Содержимое рендерится как есть, без рамки и подписи
«Реклама»:

```vue
<template>
  <Layout>
    <template #aside>
      <NewsletterCard />
    </template>
  </Layout>
</template>
```

Оглавление статьи остаётся наверху, а ваш блок располагается ниже. Показ колонки
на разных типах страниц регулируется опцией `themeConfig.asideLayouts` и
параметром `aside: true | false` во frontmatter.

### Замена футера сайта через слот `footer`

Если настроек `themeConfig.footer` недостаточно, слот `#footer` позволяет
полностью переопределить подвал всего сайта:

```vue
<template>
  <Layout>
    <template #footer>
      <MySiteFooter />
    </template>
  </Layout>
</template>
```

Когда слот `footer` заполнен, встроенный футер темы и его отступы не выводятся.

---

## Слоты макета поста

Внутри контентной области поста (`PageContent.vue`) также предусмотрены точки расширения:

| Слот | Расположение |
| --- | --- |
| `post-header-before` | Перед заголовком, датой и обложкой статьи |
| `post-header-after` | После обложки, непосредственно перед текстом |
| `post-content-before` | Перед блоком `<Content />` статьи |
| `post-content-after` | Сразу после окончания текста статьи |
| `post-footer` | Заменяет блок подвала поста целиком |

Пример использования слотов поста в `Layout.vue`:

```vue
<template>
  <Layout>
    <template #post-header-before>
      <CustomNoticeBanner />
    </template>

    <template #post-content-after>
      <ArticleRatingWidget />
    </template>
  </Layout>
</template>
```

> [!NOTE]
> Слоты `post-*` срабатывают только на страницах со стандартным макетом поста (`layout: post`). На служебных страницах (`page`, `util`, `tag`, `archive`, `author`) они не рендерятся.

---

## Кастомизация подвала поста (`PostFooter`)

Подвал поста содержит карточку автора, призыв поддержать, ссылку на обсуждение,
кнопки шеринга, ссылку на правку, категории, теги и список похожих статей.

### 1. Замена всего подвала

Используйте слот `post-footer` в своём `Layout.vue`:

```vue
<template>
  <Layout>
    <template #post-footer>
      <MyCustomFooter />
    </template>
  </Layout>
</template>
```

### 2. Переопределение отдельных блоков подвала

Компонент `<PostFooter>` предоставляет именованные слоты для каждой встроенной секции:
`author`, `donate`, `comments`, `social-share`, `edit-link`, `categories`, `tags`, `similar`.

Эти слоты живут **внутри** компонента `PostFooter` и не проксируются через
общий `Layout.vue`. Чтобы переопределить только один блок (например, форму доната),
создайте свой `contentLayout`:

```vue
<!-- .vitepress/theme/CustomPostContent.vue -->
<script setup>
import { PostFooter } from 'vitepress-theme-neptu/components'
</script>

<template>
  <article>
    <div class="vp-doc"><Content /></div>
    <PostFooter>
      <template #donate>
        <MyCustomDonateWidget />
      </template>
    </PostFooter>
  </article>
</template>
```

Затем зарегистрируйте компонент глобально в `.vitepress/theme/index.ts` и укажите
в frontmatter статьи:

```yaml
---
layout: post
contentLayout: CustomPostContent
---
```

При этом сайдбар, навигационная панель и правая колонка останутся от темы — вы
заменяете только центральную колонку.

---

## Свои макеты: `contentLayout` против `layout`

В теме разделены две концепции кастомизации:

* **`contentLayout`** заменяет только центральную область страницы. Сайдбар,
  верхняя панель, оглавление и правая колонка сохраняются.
* **`layout`** с именем глобального компонента заменяет страницу **целиком**,
  включая всю обвязку.

### Сборка поста из кирпичиков темы

Каждая часть статьи экспортируется из `vitepress-theme-neptu/components`. Это
позволяет собрать собственный макет поста с произвольной компоновкой элементов:

```vue
<!-- .vitepress/theme/CustomPost.vue -->
<script setup lang="ts">
import {
  PostDate,
  PostAuthor,
  PostImage,
  PostTags,
  PostSocialShare,
  PostSimilarList,
  PostFooter,
} from 'vitepress-theme-neptu/components'
</script>

<template>
  <article class="custom-post-wrapper">
    <header>
      <PostDate />
      <PostAuthor />
    </header>
    <PostImage />
    <div class="vp-doc">
      <Content />
    </div>
    <footer>
      <PostTags />
      <PostSocialShare />
      <PostSimilarList />
      <PostFooter />
    </footer>
  </article>
</template>
```

Подключение в `.vitepress/theme/index.ts`:

```ts
import Theme from 'vitepress-theme-neptu'
import CustomPost from './CustomPost.vue'

export default {
  ...Theme,
  enhanceApp(ctx) {
    Theme.enhanceApp?.(ctx)
    ctx.app.component('CustomPost', CustomPost)
  },
}
```

И применение в Markdown статьи:

```yaml
---
layout: post
contentLayout: CustomPost
---
```

Полный перечень кирпичиков статьи (`PostTopBar`, `PostVideoLink`,
`PostDonateLink`, `PostComments`, `PostCategories` и др.) приведен в
[Справочнике компонентов](components).

---

## Кастомизация главной страницы

### 1. Слоты макета `home`

Встроенный макет `layout: home` (компонент `BlogHome`) содержит слоты для
дополнительного контента:

| Слот | Расположение |
| --- | --- |
| `home-before` | Перед контентом (между шапкой и hero/секциями) |
| `home-after` | После секций главной (перед закрытием страницы) |

```vue
<!-- .vitepress/theme/CustomHome.vue -->
<script setup>
import BlogHome from 'vitepress-theme-neptu/layouts/BlogHome.vue'
import { useScrollY } from 'vitepress-theme-neptu/composables'

const { scrollY } = useScrollY()
</script>

<template>
  <BlogHome :scroll-y="scrollY">
    <template #home-before>
      <AnnouncementBanner />
    </template>
    <template #home-after>
      <CallToActionSection />
    </template>
  </BlogHome>
</template>
```

### 2. Сборка главной из отдельных компонентов

Если нужно изменить порядок или оформление блоков главной страницы, её можно
собрать из строительных компонентов:

```vue
<!-- .vitepress/theme/CustomHome.vue -->
<script setup lang="ts">
import { useData } from 'vitepress'
import {
  HomeHero,
  HomeFeaturedPosts,
  HomeLatestPosts,
  HomeTags,
} from 'vitepress-theme-neptu/components'

const { theme } = useData()
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <main class="max-w-3xl mx-auto px-4 py-12 w-full">
      <HomeHero v-if="theme.home?.hero" v-bind="theme.home.hero" />
      <div class="vp-doc"><Content /></div>
      <HomeFeaturedPosts :max-posts="3" />
      <HomeLatestPosts :limit="10" />
      <HomeTags :header="theme.t.tags" :limit="20" />
    </main>
  </div>
</template>
```

Компоненты автоматически читают настройки из `themeConfig.home`, поэтому вам не
нужно прокидывать все параметры вручную.

### 3. Лента постов вместо лендинга на главной

По умолчанию `layout: home` оформлен как витрина (hero, секции, фон, скрытый
сайдбар). Если на главной странице требуется классическая лента постов с
сайдбаром, используйте служебный макет `layout: util`:

```md
---
layout: util
---

<script setup>
import { RecentPostsList } from 'vitepress-theme-neptu/components'
</script>

<RecentPostsList :curPage="1" />
```

Для популярных постов можно использовать `PopularPostsList`, для избранных —
`FeaturedPostsList`.

**Нюансы этой схемы:**
* **`paths.js` не требуется**: файл `index.md` — это фиксированный маршрут, а не динамический с пагинацией `[page]`.
* **Не добавляйте `robots: noindex`**: стандартные шаблоны пагинации закрыты от индексации (`noindex`), но главная страница обязана индексироваться.
* **Особенности ссылок пагинации**: базовый путь для ссылок вычисляется от текущего маршрута, поэтому на `/ru/` ссылки пагинации вели бы на несуществующий `/ru/2`. В таком режиме главная работает как первая страница ленты, а полную пагинацию лучше оставить на `/ru/recent/1`.

---

## Интерактивные composables

При создании собственных компонентов и макетов тема предоставляет реактивные composables:

* **`useBreakpoint()`** — реактивные флаги `isMobile`, `isTablet`, `isDesktop`.
* **`useScrollY()`** — отслеживание координаты вертикальной прокрутки окна.
* **`useLightbox()`** — программное открытие и управление лайтбоксом изображений.
* **`useToc()`** — получение списка заголовков текущей страницы для построения кастомного оглавления.
* **`useConsent()`** — проверка состояния и управление согласием на куки (GDPR / ePrivacy).
* **`useTranslations()`** — получение словаря локализованных строк интерфейса `t`.

Полный справочник доступных функций — в [Справочнике компонентов, composables и утилит](components).

---

Далее: [Расширение данных, CMS и сборка](extensibility)
