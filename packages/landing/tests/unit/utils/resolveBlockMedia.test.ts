import { describe, expect, it } from 'vitest'

import { resolveBlockMedia } from '../../../src/utils/resolveBlockMedia.ts'

const MD_PATH = 'ru/pages/pricing/index.md'

describe('resolveBlockMedia', () => {
  it('resolves relative media inside nested block data', () => {
    const blocks = [
      {
        type: 'hero',
        image: './media/hero.svg',
        actions: [{ text: 'Go', link: '/ru/doc' }],
      },
      {
        type: 'cards',
        items: [{ image: '../shared/card.png' }],
      },
    ]

    expect(resolveBlockMedia(blocks, MD_PATH)).toEqual([
      {
        type: 'hero',
        image: '/ru/pages/pricing/media/hero.svg',
        actions: [{ text: 'Go', link: '/ru/doc' }],
      },
      {
        type: 'cards',
        items: [{ image: '/ru/pages/shared/card.png' }],
      },
    ])
  })

  it('leaves icon names, site-root paths and URLs untouched', () => {
    const blocks = [
      {
        icon: 'fa6-solid:bolt',
        image: '/img/demo/shot-2.svg',
        bg: 'brand',
        link: 'https://example.com/a.png',
        dismissible: true,
      },
    ]

    expect(resolveBlockMedia(blocks, MD_PATH)).toEqual(blocks)
  })

  it('does not touch non-media fields even when they start with ./ or ../', () => {
    const blocks = [
      {
        type: 'code',
        items: [
          {
            label: './install',
            lang: 'bash',
            code: './install-linux.sh\n./install-linux.sh permissions',
            caption: '../README.md has details',
          },
        ],
      },
      {
        type: 'features',
        text: './local-script.sh',
        items: [{ title: '../parent', text: './command --flag' }],
      },
    ]

    expect(resolveBlockMedia(blocks, MD_PATH)).toEqual(blocks)
  })

  it('does not touch bare paths', () => {
    expect(resolveBlockMedia([{ image: 'media/hero.svg' }], MD_PATH)).toEqual([
      { image: 'media/hero.svg' },
    ])
  })

  it('returns the value unchanged without a markdown path', () => {
    const blocks = [{ image: './a.png' }]
    expect(resolveBlockMedia(blocks, undefined)).toBe(blocks)
  })

  it('handles missing blocks', () => {
    expect(resolveBlockMedia(undefined, MD_PATH)).toBeUndefined()
  })
})
