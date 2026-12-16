import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SMALL_STAGE, TALL_ASPECT, WIDE_ASPECT } from '@/lib/story';

const css = (name: string) => readFileSync(new URL(`../../src/app/${name}`, import.meta.url), 'utf8');
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

const REM = 16;

/** Just enough of a media-query evaluator for the features SMALL_STAGE uses. */
function matches(query: string, width: number, height: number): boolean {
  return query.split(',').some((branch) =>
    branch
      .trim()
      .split(' and ')
      .every((feature) => {
        const parsed = /^\(([a-z-]+):\s*([^)]+)\)$/.exec(feature.trim());
        if (!parsed) throw new Error(`cannot read the media feature "${feature}"`);
        const [, name, value] = parsed;
        const ratio = () => {
          const [over, under] = value.split('/').map(Number);
          return over / under;
        };
        switch (name) {
          case 'max-height':
            return height <= parseFloat(value) * REM;
          case 'max-width':
            return width <= parseFloat(value) * REM;
          case 'min-aspect-ratio':
            return width / height >= ratio();
          case 'max-aspect-ratio':
            return width / height <= ratio();
          default:
            throw new Error(`media feature not handled by this test: ${name}`);
        }
      }),
  );
}

describe('what CSS and TypeScript both have to know', () => {
  it('the `still` variant uses the very list of small screens the component listens to', () => {
    const variant = /@custom-variant still \{([\s\S]*?)\n\}/.exec(css('theme.css'));
    expect(variant, 'the `still` variant in theme.css').not.toBeNull();
    const conditions = [...variant![1].matchAll(/@media ([^{]+)\{/g)].map((match) => squash(match[1]));
    expect(conditions).toContain(squash(SMALL_STAGE));
  });

  it('every aspect-ratio breakpoint of the hero is one of the two the framing uses', () => {
    const used = [...css('story.css').matchAll(/(?:min|max)-aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/g)].map(
      (match) => Number(match[1]) / Number(match[2]),
    );
    expect(used.length).toBeGreaterThan(0);
    expect(new Set(used)).toEqual(new Set([WIDE_ASPECT, TALL_ASPECT]));
    // The small-screen list splits wide from stacked at the same ratio.
    const inList = [...SMALL_STAGE.matchAll(/aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/g)].map(
      (match) => Number(match[1]) / Number(match[2]),
    );
    expect(new Set(inList)).toEqual(new Set([WIDE_ASPECT]));
  });
});

describe('screens too small for the stage', () => {
  // Width × height of the viewport in CSS pixels, at the default font size.
  const still: ReadonlyArray<[number, number, string]> = [
    [667, 375, 'small phone on its side'],
    [844, 390, 'phone on its side'],
    [683, 325, '1366 px laptop zoomed to 200 %'],
    [320, 180, '1280 px desktop zoomed to 400 %'],
    [799, 600, 'wide window, too narrow for the copy column'],
    [320, 454, 'narrow phone with the browser bars showing'],
    [360, 540, 'short upright phone'],
    [384, 512, 'upright tablet zoomed to 200 %'],
  ];
  const scroll: ReadonlyArray<[number, number, string]> = [
    [1920, 1080, 'desktop'],
    [1440, 900, 'laptop'],
    [1366, 650, 'small laptop with the browser chrome'],
    [911, 433, '1366 px laptop zoomed to 150 %'],
    [800, 416, 'smallest wide stage'],
    [1024, 768, 'tablet on its side'],
    [768, 1024, 'upright tablet'],
    [900, 1000, 'squarish window'],
    [412, 839, 'phone'],
    [390, 664, 'phone with the browser bars showing'],
    [375, 548, 'small phone with the browser bars showing'],
    [360, 560, 'smallest phone that keeps the stage'],
    [320, 616, 'narrow but tall enough'],
  ];

  it.each(still)('%i × %i is shown still (%s)', (width, height) => {
    expect(matches(SMALL_STAGE, width, height)).toBe(true);
  });

  it.each(scroll)('%i × %i keeps the scroll-driven stage (%s)', (width, height) => {
    expect(matches(SMALL_STAGE, width, height)).toBe(false);
  });
});
