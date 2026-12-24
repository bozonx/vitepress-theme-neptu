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
  'testimonials',
  'gallery',
  'stats',
])

const INLINE_TOP_FIELDS = ['title', 'text', 'consent', 'note', 'caption'] as const
const INLINE_ITEM_FIELDS = [
  'title',
  'text',
  'question',
  'answer',
  'note',
  'caption',
] as const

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

  if (type === 'code' && Array.isArray(record.items)) {
    record.items = record.items.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return item
      const itemRecord = { ...(item as Record<string, unknown>) }
      if ('caption' in itemRecord) {
        itemRecord.caption = renderInlineField(itemRecord.caption, md)
      }
      return itemRecord
    })
  }

  if (type === 'pricing' && Array.isArray(record.plans)) {
    record.plans = record.plans.map((plan) => {
      if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return plan
      const planRecord = { ...(plan as Record<string, unknown>) }
      if ('text' in planRecord) {
        planRecord.text = renderInlineField(planRecord.text, md)
      }
      if (Array.isArray(planRecord.features)) {
        planRecord.features = planRecord.features.map((feature) => {
          if (typeof feature === 'string') return renderInlineField(feature, md)
          if (!feature || typeof feature !== 'object' || Array.isArray(feature)) return feature
          const featureRecord = { ...(feature as Record<string, unknown>) }
          if ('text' in featureRecord) {
            featureRecord.text = renderInlineField(featureRecord.text, md)
          }
          return featureRecord
        })
      }
      return planRecord
    })
  }

  if (type === 'compare') {
    if (Array.isArray(record.columns)) {
      record.columns = record.columns.map((column) => {
        if (!column || typeof column !== 'object' || Array.isArray(column)) return column
        const colRecord = { ...(column as Record<string, unknown>) }
        if ('text' in colRecord) {
          colRecord.text = renderInlineField(colRecord.text, md)
        }
        return colRecord
      })
    }
    if (Array.isArray(record.rows)) {
      record.rows = record.rows.map((row) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) return row
        const rowRecord = { ...(row as Record<string, unknown>) }
        if ('text' in rowRecord) {
          rowRecord.text = renderInlineField(rowRecord.text, md)
        }
        return rowRecord
      })
    }
  }

  if (type === 'team' && Array.isArray(record.members)) {
    record.members = record.members.map((member) => {
      if (!member || typeof member !== 'object' || Array.isArray(member)) return member
      const memberRecord = { ...(member as Record<string, unknown>) }
      if ('text' in memberRecord) {
        memberRecord.text = renderInlineField(memberRecord.text, md)
      }
      return memberRecord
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
 * (`code`, `link`, `icon`, `actions`, etc.) are left untouched.
 */
export function renderBlockMarkdown(
  blocks: unknown,
  md: BlockMarkdownRenderer | undefined
): unknown {
  if (!md || !Array.isArray(blocks)) return blocks
  return blocks.map((block) => transformBlock(block, md))
}
