import { describe, it, expect, beforeAll } from 'vitest'
import { createMarkdownRenderer } from 'vitepress'
import {
  renderBlockMarkdown,
  type BlockMarkdownRenderer,
} from '../../../src/utils/renderBlockMarkdown.ts'

let md: BlockMarkdownRenderer

beforeAll(async () => {
  md = await createMarkdownRenderer(process.cwd())
})

describe('renderBlockMarkdown', () => {
  it('renders inline code, bold, and links in top-level and item fields', () => {
    const blocks = [
      {
        type: 'features',
        title: 'Use **Markdown** and `code`',
        text: 'Read the [docs](/docs) for details.',
        items: [
          {
            title: 'Rule `qwerty`',
            text: 'Supports **bold**, `inline code`, and [links](https://example.com).',
          },
        ],
      },
    ]

    const result = renderBlockMarkdown(blocks, md) as typeof blocks
    expect(result[0].title).toBe('Use <strong>Markdown</strong> and <code>code</code>')
    expect(result[0].text).toBe('Read the <a href="/docs.html">docs</a> for details.')
    expect(result[0].items[0].title).toBe('Rule <code>qwerty</code>')
    expect(result[0].items[0].text).toContain('<strong>bold</strong>')
    expect(result[0].items[0].text).toContain('<code>inline code</code>')
    expect(result[0].items[0].text).toContain('href="https://example.com"')
  })

  it('preserves existing inline HTML alongside Markdown', () => {
    const blocks = [
      {
        type: 'hero',
        title: 'Tecloid — <span class="ln-accent">пульт управления</span> и `код`',
        text: 'Обычный <code>’</code> и **жирный** текст',
        actions: [{ text: 'Download `v1`', link: '/download' }],
      },
    ]

    const result = renderBlockMarkdown(blocks, md) as typeof blocks
    expect(result[0].title).toBe(
      'Tecloid — <span class="ln-accent">пульт управления</span> и <code>код</code>'
    )
    expect(result[0].text).toBe('Обычный <code>’</code> и <strong>жирный</strong> текст')
    // Action button labels are rendered with mustache, not v-html, so stay untouched
    expect(result[0].actions[0].text).toBe('Download `v1`')
  })

  it('renders bullets, faq, pricing plan text, and content blocks', () => {
    const blocks = [
      {
        type: 'feature-split',
        items: [
          {
            title: 'Editor',
            bullets: ['Edit `config.yaml`', 'See **live** updates'],
          },
        ],
      },
      {
        type: 'faq',
        items: [
          {
            question: 'How to run `tecloid`?',
            answer: 'Run **install** from [releases](/releases).',
          },
        ],
      },
      {
        type: 'pricing',
        plans: [
          {
            title: 'Pro `plan`',
            text: 'Includes **priority** support.',
          },
        ],
      },
      {
        type: 'content',
        content: 'Paragraph with `code`.\n\n- item **one**',
      },
    ]

    const result = renderBlockMarkdown(blocks, md) as [
      { items: Array<{ bullets: string[] }> },
      { items: Array<{ question: string; answer: string }> },
      { plans: Array<{ title: string; text: string }> },
      { content: string },
    ]
    expect(result[0].items[0].bullets).toEqual([
      'Edit <code>config.yaml</code>',
      'See <strong>live</strong> updates',
    ])
    expect(result[1].items[0].question).toBe('How to run <code>tecloid</code>?')
    expect(result[1].items[0].answer).toBe(
      'Run <strong>install</strong> from <a href="/releases.html">releases</a>.'
    )
    // plan.title uses mustache, plan.text uses v-html
    expect(result[2].plans[0].title).toBe('Pro `plan`')
    expect(result[2].plans[0].text).toBe('Includes <strong>priority</strong> support.')
    expect(result[3].content).toContain('<p>Paragraph with <code>code</code>.</p>')
    expect(result[3].content).toContain('<li>item <strong>one</strong></li>')
  })

  it('renders note, caption, compare, and code caption while leaving code untouched', () => {
    const blocks = [
      {
        type: 'code',
        items: [
          {
            label: 'Bash',
            lang: 'bash',
            code: 'echo **not-bold** `not-code`',
            caption: 'Writes to `/dev/uinput` — see [docs](/docs).',
          },
        ],
      },
      {
        type: 'compare',
        note: 'Подробнее — на странице [сравнения](/ru/doc/comparison).',
        columns: [{ title: 'Plan `A`', text: '**desc**' }],
        rows: [{ label: 'Feature', text: '`note`', values: [true] }],
      },
    ]

    const result = renderBlockMarkdown(blocks, md) as [
      { items: Array<{ code: string; caption: string }> },
      {
        note: string
        columns: Array<{ title: string; text: string }>
        rows: Array<{ text: string }>
      },
    ]
    expect(result[0].items[0].code).toBe('echo **not-bold** `not-code`')
    expect(result[0].items[0].caption).toBe(
      'Writes to <code>/dev/uinput</code> — see <a href="/docs.html">docs</a>.'
    )
    expect(result[1].note).toBe(
      'Подробнее — на странице <a href="/ru/doc/comparison.html">сравнения</a>.'
    )
    expect(result[1].columns[0].title).toBe('Plan `A`')
    expect(result[1].columns[0].text).toBe('<strong>desc</strong>')
    expect(result[1].rows[0].text).toBe('<code>note</code>')
  })

  it('returns input unchanged when renderer is missing or blocks is not an array', () => {
    expect(renderBlockMarkdown(undefined, md)).toBeUndefined()
    const blocks = [{ type: 'hero', title: '**hi**' }]
    expect(renderBlockMarkdown(blocks, undefined)).toBe(blocks)
  })
})
