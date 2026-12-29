import type {
  UserConfig,
  SiteConfig,
} from 'vitepress'
import { omitUndefined, hasNoIndex, isSeoEnabled } from 'vitepress-theme-neptu/utils'
import { deepMerge } from 'vitepress-theme-neptu/utils'
import { resolveBaseLocaleKey } from 'vitepress-theme-neptu/utils'
import {
  castToExtendedPageData,
  castToExtendedSiteConfig,
  castToTransformContext,
  castToTransformHeadContext,
  mergeReturnedPageData,
  sharedBaseConfig,
  normalizeSitemapUrl,
  prefixSitemapItems,
  resolveSitemapSiteUrl,
  warnMissingRequired,
  resolveExternalLinkIcon,
} from 'vitepress-theme-neptu/utils'
import {
  assertStrictLocaleStructure,
  createSiteYamlHotReloadPlugin,
  createColocatedMediaPlugin,
} from 'vitepress-theme-neptu/utils/node'
import {
  addCanonicalLink,
  addDescriptionMetaTag,
  addHreflang,
  addJsonLd,
  addOgMetaTags,
  collectImageDimensions,
  resolveMediaPaths,
  filterSitemap,
  generateRobotsTxt,
  mdAdSlots,
  mdImage,
  resolveDescription,
  transformPageMeta,
  transformTitle,
} from 'vitepress-theme-neptu/transformers'
import type { SitemapItem } from 'vitepress-theme-neptu/transformers'
import { resolveBlockMedia } from '../utils/resolveBlockMedia.ts'
import {
  renderBlockMarkdown,
  type BlockMarkdownRenderer,
} from '../utils/renderBlockMarkdown.ts'
import { tasklist } from '@mdit/plugin-tasklist'
import landingBaseLocales from './landingLocalesBase/index.ts'
import { autoLoadLocales } from './loadLocale.ts'
import { createLandingHeadScript, createDirHeadScript } from './headScript.ts'
// Imported from the modules rather than the barrels: the `configs` barrel
// pulls in the whole server-side config pipeline, and both of these are
// dependency-free.
import { createConsentHeadScript } from 'vitepress-theme-neptu/configs'
import { DEFAULT_ADS_IN_CONTENT } from 'vitepress-theme-neptu/utils'
import type {
  LandingUserConfig,
  ResolvedLandingConfig,
  SeoConfig,
  I18nTranslations,
  LandingThemeConfig,
} from '../types.d.ts'

// ---------------------------------------------------------------------------
// Common defaults
// ---------------------------------------------------------------------------

const defaultLandingThemeConfig = {
  externalLinkIcon: true,
  i18nRouting: true,
  heroImage: '/img/home-logo.webp',
  // Demo controls. A production site ships one theme via
  // `defaultColorTheme` / `defaultStylePreset` instead.
  colorPicker: false,
  stylePicker: false,
  seo: {
    maxDescriptionLength: 300,
  },

  // The right-hand column and its outline come from the VitePress default
  // theme, so there is no `toc` config here — use `themeConfig.outline`.
  // Ads are the theme's own: no network is wired up until a site sets
  // `ads.component`.
  ads: {
    enabled: true,
    // Docs pages only. A bare `layout` means `doc` in the default theme,
    // which is why the fallback differs from the blog's.
    layouts: ['doc'],
    defaultLayout: 'doc',
    aside: true,
    afterContent: false,
    requireConsent: false,
    inContent: DEFAULT_ADS_IN_CONTENT,
  },

  consent: {
    enabled: true,
    waitForUpdate: 500,
  },
} satisfies Partial<LandingThemeConfig>

export const landingBaseConfig: LandingUserConfig = {
  ...sharedBaseConfig,
  themeConfig: defaultLandingThemeConfig,
}

const LOG_PREFIX = '[vitepress-theme-neptu-landing]'

/**
 * Low-level config merge without validation warnings.
 *
 * Applies all built-in defaults (head, vite, markdown, sitemap, transformers,
 * deep-merges seo / t) on top of the provided config. Does NOT emit warnings
 * for missing required fields.
 *
 * Prefer {@link defineLandingConfig} as the standard entry point — it wraps
 * this function and also calls `warnMissingRequired`.
 */
export function mergeLandingConfig(
  config: LandingUserConfig
): ResolvedLandingConfig {
  const externalLinkIcon = resolveExternalLinkIcon(
    config.themeConfig?.externalLinkIcon,
    defaultLandingThemeConfig.externalLinkIcon
  )

  const noIndexUrls = new Set<string>()
  const sitemapSiteUrl = resolveSitemapSiteUrl(config.siteUrl, config.base)
  let mdRenderer: BlockMarkdownRenderer | undefined

  const primaryLocaleKey =
    config.primaryLocale || Object.keys(config.locales || {})[0]
  const baseLocaleKey = resolveBaseLocaleKey(
    primaryLocaleKey,
    landingBaseLocales as unknown as Record<string, unknown>
  )
  const baseLocale = (
    landingBaseLocales as unknown as Record<string, { t: Record<string, unknown> }>
  )[baseLocaleKey]
  const primaryLocale = (config.locales || {})[primaryLocaleKey] as
    | { title?: string; description?: string; themeConfig?: LandingThemeConfig }
    | undefined
  const primaryLocaleTheme = primaryLocale?.themeConfig

  // Build a locale-index → dir map for the inline head script that sets
  // <html dir> before the first paint (prevents LTR→RTL flash).
  const mergedLandingLocales = {
    ...(landingBaseConfig.locales || {}),
    ...(config.locales || {}),
  }
  const localeDirs: Record<string, string> = {}
  for (const [code, locale] of Object.entries(mergedLandingLocales)) {
    const dir = (locale as { dir?: string })?.dir
    if (dir && dir !== 'auto') localeDirs[code] = dir
  }

  return {
    ...landingBaseConfig,
    ...config,
    title: config.title || config.rootMeta?.title || primaryLocale?.title,
    description:
      config.description || config.rootMeta?.description || primaryLocale?.description,
    head: [
      // Consent Mode v2 defaults. Must be the very first script on the page:
      // the signals only bind tags that load after them.
      ...(config.themeConfig?.consent?.enabled === false
        ? []
        : [
            [
              'script',
              {},
              createConsentHeadScript(config.themeConfig?.consent),
            ] as [string, Record<string, string>, string],
          ]),
      ...(landingBaseConfig.head || []),
      // Restores the saved theme before the first paint and arms the reveal
      // animations. Must run inline, before any stylesheet is applied.
      [
        'script',
        {},
        createLandingHeadScript({
          colorTheme:
            primaryLocaleTheme?.defaultColorTheme ??
            config.themeConfig?.defaultColorTheme,
          stylePreset:
            primaryLocaleTheme?.defaultStylePreset ??
            config.themeConfig?.defaultStylePreset,
        }),
      ],
      ...(Object.keys(localeDirs).length > 0
        ? [
            [
              'script',
              {},
              createDirHeadScript(localeDirs),
            ] as [string, Record<string, string>, string],
          ]
        : []),
      ...(config.head || []),
    ],
    locales: Object.fromEntries(
      Object.entries({
        ...(landingBaseConfig.locales || {}),
        ...(config.locales || {}),
      }).map(([key, locale]) => {
        const titleTemplate =
          locale.titleTemplate ??
          (locale.title ? `:title | ${locale.title}` : undefined)
        return [key, titleTemplate ? { ...locale, titleTemplate } : locale]
      })
    ),
    vite: {
      ...config.vite,
      plugins: [
        ...(config.srcDir
          ? [
              createSiteYamlHotReloadPlugin(config.srcDir),
              createColocatedMediaPlugin(config.srcDir),
            ]
          : []),
        ...(config.vite?.plugins || []),
      ],
      ssr: {
        noExternal: [
          'vitepress-theme-neptu',
          'vitepress-theme-neptu-landing',
        ],
        ...config.vite?.ssr,
      },
    },
    sitemap: {
      hostname: sitemapSiteUrl.hostname,
      transformItems: (items) => {
        return prefixSitemapItems(
          filterSitemap(
            items as unknown as SitemapItem[],
            noIndexUrls
          ),
          sitemapSiteUrl.basePath
        )
      },
      ...config.sitemap,
    } as UserConfig['sitemap'],
    markdown: {
      ...config.markdown,
      image: { lazyLoading: true, ...config.markdown?.image },
      externalLinks: omitUndefined({
        target: '_blank',
        class: externalLinkIcon ? 'vp-external-link-icon' : undefined,
      }),
      config: (md) => {
        mdRenderer = md
        md.use(mdImage, { srcDir: config.srcDir })
        md.use(tasklist, { disabled: false })
        // Places in-content ad slots while the page is compiled, so they are
        // part of the server-rendered HTML instead of appearing after load.
        md.use(mdAdSlots, {
          ads: { ...defaultLandingThemeConfig.ads, ...config.themeConfig?.ads },
        })

        if (config.markdown?.config) {
          config.markdown.config(md)
        }
      },
    },

    themeConfig: {
      ...landingBaseConfig.themeConfig,
      ...config.themeConfig,
      socialLinks: config.themeConfig?.repo
        ? [{ icon: 'github', link: config.themeConfig.repo }]
        : undefined,

      seo: {
        ...defaultLandingThemeConfig.seo,
        ...config.themeConfig?.seo,
      },

      ads: {
        ...defaultLandingThemeConfig.ads,
        ...config.themeConfig?.ads,
        inContent: {
          ...defaultLandingThemeConfig.ads.inContent,
          ...config.themeConfig?.ads?.inContent,
        },
      },

      consent: {
        ...defaultLandingThemeConfig.consent,
        ...config.themeConfig?.consent,
      },

      t: deepMerge(
        (baseLocale?.t ?? {}) as unknown as Record<string, unknown>,
        (config.themeConfig?.t ?? {}) as unknown as Record<string, unknown>
      ) as unknown as I18nTranslations,
    },

    async transformPageData(pageData, ctx) {
      const extendedPageData = castToExtendedPageData(pageData)
      const extendedSiteConfig = castToExtendedSiteConfig(ctx.siteConfig)

      collectImageDimensions(extendedPageData, extendedSiteConfig)
      resolveMediaPaths(extendedPageData)
      extendedPageData.frontmatter.blocks = resolveBlockMedia(
        extendedPageData.frontmatter.blocks,
        extendedPageData.relativePath
      ) as typeof extendedPageData.frontmatter.blocks
      extendedPageData.frontmatter.blocks = renderBlockMarkdown(
        extendedPageData.frontmatter.blocks,
        mdRenderer
      ) as typeof extendedPageData.frontmatter.blocks
      transformTitle(extendedPageData, { siteConfig: extendedSiteConfig })
      transformPageMeta(extendedPageData)
      resolveDescription(extendedPageData, { siteConfig: extendedSiteConfig })

      if (hasNoIndex(extendedPageData.frontmatter.head)) {
        noIndexUrls.add(normalizeSitemapUrl(extendedPageData.relativePath))
      }

      if (config.transformPageData) {
        mergeReturnedPageData(
          extendedPageData,
          await config.transformPageData(pageData, ctx)
        )
      }
    },

    async transformHead(ctx) {
      const extendedCtx = castToTransformHeadContext(ctx)
      const typedCtx = castToTransformContext(ctx)

      const { pageData, siteConfig: extendedSiteConfig } = extendedCtx
      const enabled = (key: keyof SeoConfig): boolean =>
        isSeoEnabled(key, pageData, extendedSiteConfig)

      const isNoIndex = hasNoIndex(pageData.frontmatter?.head)

      addDescriptionMetaTag(extendedCtx)
      if (enabled('og')) addOgMetaTags(extendedCtx)
      if (!isNoIndex && enabled('jsonLd')) addJsonLd(extendedCtx)
      if (!isNoIndex && enabled('hreflang')) addHreflang(extendedCtx)
      // Not gated: an explicit `canonical` frontmatter value is honoured even
      // when the automatic self-canonical is disabled.
      if (!isNoIndex) addCanonicalLink(extendedCtx)

      return config.transformHead
        ? await config.transformHead(typedCtx)
        : undefined
    },

    buildEnd: async (cfg: SiteConfig) => {
      generateRobotsTxt(castToExtendedSiteConfig(cfg))

      if (config.buildEnd) {
        await config.buildEnd(cfg)
      }
    },
  } as ResolvedLandingConfig
}

/**
 * Synchronous entry point for landing configuration.
 *
 * Calls {@link mergeLandingConfig} to apply all built-in defaults, and
 * additionally emits `console.warn` for commonly missed required fields
 * (`siteUrl`, `locales`).
 *
 * Use {@link defineLandingConfig} for normal usage — it auto-discovers
 * locales. Use `defineLandingConfigSync` only in tests or when you need a
 * synchronous merge without locale discovery.
 */
export function defineLandingConfigSync(
  config: LandingUserConfig
): ResolvedLandingConfig {
  warnMissingRequired(config, LOG_PREFIX)
  assertStrictLocaleStructure(config, LOG_PREFIX)
  return mergeLandingConfig(config)
}

/**
 * Standard async entry point for the conventional folder-based landing setup.
 *
 * If `locales` is omitted or empty, discovers locale folders from `srcDir`
 * using `<srcDir>/<locale>/_site.yaml` or `_site.ts`. Explicit `locales`
 * still win for advanced/manual setups.
 *
 * Use this function in your `.vitepress/config.ts`.
 */
export async function defineLandingConfig(
  config: LandingUserConfig
): Promise<ResolvedLandingConfig> {
  const hasLocales = Boolean(
    config.locales && Object.keys(config.locales).length > 0
  )

  return defineLandingConfigSync({
    ...config,
    locales: hasLocales ? config.locales : await autoLoadLocales(config),
  })
}
