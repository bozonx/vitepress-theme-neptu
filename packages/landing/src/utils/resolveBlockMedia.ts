import { resolveContentMediaPath } from 'vitepress-theme-neptu/utils'

/**
 * Property names inside landing block data that can hold a media path
 * (directly as a string, or as an object/array containing `src`/`video`/`poster`).
 *
 * Non-media string fields (`code`, `text`, `title`, `caption`, `bullets`, etc.)
 * must never be rewritten even when they start with `./` or `../` (e.g. shell
 * commands like `./install-linux.sh`).
 */
const MEDIA_KEYS = new Set([
  'image',
  'media',
  'src',
  'video',
  'poster',
  'avatar',
  'logo',
  'icon',
])

function resolveNode(
  value: unknown,
  mdRelativePath: string,
  inMediaField: boolean
): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => resolveNode(item, mdRelativePath, inMediaField))
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        resolveNode(item, mdRelativePath, MEDIA_KEYS.has(key)),
      ])
    )
  }

  return inMediaField ? resolveContentMediaPath(value, mdRelativePath) : value
}

/**
 * Rewrites co-located media paths inside landing block data to site-root
 * paths, so `image: ./media/hero.svg` in `ru/pages/pricing/index.md` becomes
 * `/ru/pages/pricing/media/hero.svg`.
 *
 * Block values are plain frontmatter strings rendered by Vue components, so
 * Vite never resolves them the way it resolves Markdown body images. Only
 * explicitly relative values (`./…`, `../…`) inside media fields are touched —
 * icon names such as `fa6-solid:bolt`, site-root paths, and non-media fields
 * like `code` or `text` stay as they are.
 */
export function resolveBlockMedia(
  value: unknown,
  mdRelativePath: string | undefined
): unknown {
  if (!mdRelativePath) return value
  return resolveNode(value, mdRelativePath, false)
}
