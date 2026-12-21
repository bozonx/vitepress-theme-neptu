export const DEFAULT_ENCODING = 'utf-8' as const
// Tablet breakpoint
export const TABLET_BREAKPOINT = 1024
export const SIDEBAR_WIDTH = 320
export const LIST_ITEM_THUMBNAIL_WIDTH = 280
export const POSTS_DIR = 'posts'
// Minimum swipe distance
export const SWIPE_THRESHOLD = 50
// Preview text length extracted from post content
export const DEFAULT_PREVIEW_LENGTH = 300
export const GLOBAL_MODALS_CONTAINER_ID = 'modals'
/**
 * Frontmatter key holding the resolved translations of an ordinary page, as
 * `{ [localeCode]: relativePath }`.
 *
 * Prefixed to mark it as theme-generated: it is written during
 * `transformPageData` and overwrites whatever a post might declare under this
 * name.
 */
export const TRANSLATION_LINKS_KEY = '__neptuTranslations'
