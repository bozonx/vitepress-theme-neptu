<script setup lang="ts">
/** Grid of feature cards — the workhorse block of any landing page. */
import LnSection from '../primitives/LnSection.vue'
import LnHeading from '../primitives/LnHeading.vue'
import LnGrid from '../primitives/LnGrid.vue'
import LnCard from '../primitives/LnCard.vue'
import LnIcon from '../primitives/LnIcon.vue'
import LnMedia from '../primitives/LnMedia.vue'
import LnButtonGroup from '../primitives/LnButtonGroup.vue'
import type { FeatureItem, HeadingProps, SectionProps } from './types.ts'
import { useSectionProps } from './sectionProps.ts'

const props = withDefaults(
  defineProps<
    SectionProps &
      HeadingProps & {
        items?: FeatureItem[]
        cols?: 1 | 2 | 3 | 4
      /** `card` draws a surface, `plain` drops it, `bordered` keeps only lines. */
      variant?: 'card' | 'plain' | 'bordered'
      /** Icon placement inside a card. */
      iconPosition?: 'top' | 'inline'
      iconSize?: string
    }
  >(),
  {
    cols: 3,
    variant: 'card',
    iconPosition: 'top',
    iconSize: '1.75rem',
    align: 'start',
  }
)
const sectionProps = useSectionProps(props)
</script>

<template>
  <LnSection
    v-bind="sectionProps"
    class="ln-features"
    :class="`ln-features--${props.variant}`"
  >
    <LnHeading
      :eyebrow="props.eyebrow"
      :title="props.title"
      :text="props.text"
      :align="props.align"
    />

    <LnGrid :cols="props.cols">
        <LnCard
          v-for="(item, i) in props.items"
          :key="`${item.title}-${i}`"
          :link="item.actions?.length ? undefined : item.link"
          :target="item.target"
          :rel="item.rel"
          :plain="props.variant !== 'card'"
          :hoverable="props.variant === 'card'"
          class="ln-feature"
          :class="`ln-feature--icon-${props.iconPosition}`"
        >
          <LnMedia
            v-if="item.image"
            :media="item.image"
            ratio="16/9"
            rounded="md"
            class="ln-feature__image"
          />
          <LnIcon
            v-if="item.icon"
            :icon="item.icon"
            :size="props.iconSize"
            class="ln-feature__icon"
          />

          <div class="ln-feature__body">
            <p v-if="item.badge" class="ln-feature__badge">{{ item.badge }}</p>
            <h3 v-if="item.title" class="ln-feature__title" v-html="item.title" />
            <p v-if="item.text" class="ln-feature__text" v-html="item.text" />
            <div v-if="item.meta?.length" class="ln-feature__meta">
              <span v-for="meta in item.meta" :key="meta">{{ meta }}</span>
            </div>
            <div v-if="item.tags?.length" class="ln-feature__tags">
              <span v-for="tag in item.tags" :key="tag">{{ tag }}</span>
            </div>
            <LnButtonGroup v-if="item.actions?.length" :actions="item.actions" size="sm" />
            <span v-else-if="item.linkText" class="ln-feature__link">{{ item.linkText }}</span>
          </div>
        </LnCard>
      <!-- Appended after the items, like in every other block. -->
      <slot />
    </LnGrid>
  </LnSection>
</template>

<style scoped>
.ln-feature {
  gap: 1rem;
}

.ln-feature--icon-inline {
  flex-direction: row;
  align-items: flex-start;
}

.ln-features--bordered .ln-feature {
  border-color: var(--ln-c-border);
  border-radius: 0;
  border-width: 0;
  padding-block: 0.25rem;
  padding-inline-start: 0;
}

@container ln-grid (min-width: 40rem) {
  .ln-features--bordered :deep(.ln-grid--2) > .ln-feature:not(:nth-child(2n + 1)),
  .ln-features--bordered :deep(.ln-grid--3) > .ln-feature:not(:nth-child(2n + 1)),
  .ln-features--bordered :deep(.ln-grid--4) > .ln-feature:not(:nth-child(2n + 1)) {
    border-inline-start-width: var(--ln-border-width);
    border-inline-start-style: solid;
    padding-inline-start: var(--ln-card-padding);
  }
}

@container ln-grid (min-width: 60rem) {
  .ln-features--bordered :deep(.ln-grid--3) > .ln-feature {
    border-inline-start-width: var(--ln-border-width);
    border-inline-start-style: solid;
    padding-inline-start: var(--ln-card-padding);
  }
  .ln-features--bordered :deep(.ln-grid--3) > .ln-feature:nth-child(3n + 1) {
    border-inline-start-width: 0;
    padding-inline-start: 0;
  }

  .ln-features--bordered :deep(.ln-grid--4) > .ln-feature {
    border-inline-start-width: var(--ln-border-width);
    border-inline-start-style: solid;
    padding-inline-start: var(--ln-card-padding);
  }
  .ln-features--bordered :deep(.ln-grid--4) > .ln-feature:nth-child(4n + 1) {
    border-inline-start-width: 0;
    padding-inline-start: 0;
  }
}

.ln-feature__icon {
  color: var(--ln-c-brand-text);
}

.ln-feature__image {
  margin-bottom: 0.25rem;
}

.ln-feature__body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.ln-feature__badge {
  margin: 0;
  align-self: flex-start;
  border-radius: var(--ln-radius-pill);
  background-color: var(--ln-c-brand-soft);
  padding: 0.125rem 0.625rem;
  color: var(--ln-c-brand-text);
  font-size: 0.75rem;
  font-weight: 600;
}

.ln-feature__title {
  margin: 0;
  border: 0;
  padding: 0;
  font-family: var(--ln-font-display);
  font-size: var(--ln-h3-size);
  font-weight: var(--ln-heading-weight);
  letter-spacing: var(--ln-heading-tracking);
  line-height: 1.3;
  color: var(--ln-c-text-1);
}

.ln-feature__text {
  margin: 0;
  color: var(--ln-c-text-2);
  font-size: 0.9375rem;
  line-height: var(--ln-body-lh);
}

.ln-feature__meta, .ln-feature__tags { display: flex; flex-wrap: wrap; gap: 0.4rem; color: var(--ln-c-text-2); font-size: 0.8125rem; }
.ln-feature__tags span { border-radius: var(--ln-radius-pill); background: var(--ln-c-brand-soft); padding: 0.15rem 0.5rem; color: var(--ln-c-brand-text); }

.ln-feature__link {
  margin-top: auto;
  padding-top: 0.25rem;
  color: var(--ln-c-brand-text);
  font-size: 0.875rem;
  font-weight: 600;
}
</style>
