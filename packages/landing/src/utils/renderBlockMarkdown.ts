export interface BlockMarkdownRenderer {
  renderInline(src: string): string
  render(src: string): string
}

const ITEM_HTML_BLOCK_TYPES = new Set([
  'features',
  'feature-split',
  'bento',
  'tabs',
  'carousel',
  'collection',
  'steps',
  'timeline',
  'faq',
])

const INLINE_TOP_FIELDS = ['title', 'text', 'consent'] as const
const INLINE_ITEM_FIELDS = ['title', 'text', 'question', 'answer'] as const

function renderInlineField(
  value: unknown,
  md: BlockMarkdownRenderer
): unknown {
  if (typeof value !== 'string' || value.length === 0) return value
  return md.renderInline(value)
}

function transformItem(
  item: unknown,
  md: BlockMarkdownRenderer
): unknown {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return item

  const record = { ...(item as Record<string, unknown>) }

  for (const field of INLINE_ITEM_FIELDS) {
    if (field in record) {
      record[field] = renderInlineField(record[field], md)
    }
  }

  if (Array.isArray(record.bullets)) {
    record.bullets = record.bullets.map((bullet) =>
      renderInlineField(bullet, md)
    )
  }

  return record
}

function transformBlock(
  block: unknown,
  md: BlockMarkdownRenderer
): unknown {
  if (!block || typeof block !== 'object' || Array.isArray(block)) return block

  const record = { ...(block as Record<string, unknown>) }
  const type = typeof record.type === 'string' ? record.type : ''

  for (const field of INLINE_TOP_FIELDS) {
    if (field in record) {
      record[field] = renderInlineField(record[field], md)
    }
  }

  if (type === 'content' && typeof record.content === 'string' && record.content.length > 0) {
    record.content = md.render(record.content)
  }

  if (ITEM_HTML_BLOCK_TYPES.has(type) && Array.isArray(record.items)) {
    record.items = record.items.map((item) => transformItem(item, md))
  }

  if (type === 'pricing' && Array.isArray(record.plans)) {
    record.plans = record.plans.map((plan) => {
      if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return plan
      const planRecord = { ...(plan as Record<string, unknown>) }
      if ('text' in planRecord) {
        planRecord.text = renderInlineField(planRecord.text, md)
      }
      return planRecord
    })
  }

  return record
}

/**
 * Renders inline Markdown (e.g. `` `code` ``, `**bold**`, `[link](url)`) inside
 * `frontmatter.blocks` prose fields that are displayed with `v-html`.
 *
 * Existing inline HTML (such as `<span class="ln-accent">` or `<code>`) is
 * preserved by markdown-it when `html: true` is enabled. Non-prose fields
 * (`code`, `link`, `icon`, `actions`, `columns`, etc.) are left untouched.
 */
export function renderBlockMarkdown(
  blocks: unknown,
  md: BlockMarkdownRenderer | undefined
): unknown {
  if (!md || !Array.isArray(blocks)) return blocks
  return blocks.map((block) => transformBlock(block, md))
}
