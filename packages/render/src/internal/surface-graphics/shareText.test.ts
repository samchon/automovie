import { AutoMovieGeometryTypography } from "@automovie/geometry";
import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieFont,
  IAutoMovieFontSegment,
  IAutoMovieLayoutText,
  IAutoMovieSurfaceGraphicLayerText,
} from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";
import { describe, test, vi } from "vitest";

import { createSurfaceGraphicText } from "./createSurfaceGraphicText";
import { shareText } from "./shareText";

function line(start: [number, number], end: [number, number]): IAutoMovieFontSegment {
  return { start, control: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], end };
}

const BLOCK: readonly IAutoMovieFontSegment[] = [
  line([0, 0], [0, 700]), line([0, 700], [500, 700]), line([500, 700], [500, 0]), line([500, 0], [0, 0]),
];

/** A font of one block letter "I", telling each read of its outline. */
function watchedFont(onContours: () => void): IAutoMovieFont {
  return {
    unitsPerEm: 1000,
    ascender: 800,
    descender: -200,
    lineGap: 0,
    glyphs: [{
      codePoint: 73,
      advance: 600,
      get contours(): IAutoMovieFontSegment[][] { onContours(); return [[...BLOCK]]; },
    }],
    kerning: [],
    fsType: null,
    names: { family: null, licenseDescription: null, licenseUrl: null },
  };
}

/** Corners and triangles of a drawn text. */
function shapeOf(built: ReturnType<typeof createSurfaceGraphicText>): readonly (readonly number[])[] {
  assert.ok(built.success);
  const geometry: THREE.BufferGeometry = built.value;
  return [Array.from(geometry.getAttribute("position").array), Array.from(geometry.getIndex()!.array)];
}

describe("shareText", (): void => {
  test("layers that differ in colour or place read an outline once, and none changes another", (): void => {
    let reads: number = 0;
    const font: IAutoMovieFont = watchedFont(() => { ++reads; });
    for (const count of [4, 8]) {
      const layers = Array.from({ length: count }, (_, at): IAutoMovieSurfaceGraphicLayerText => ({
        kind: "text", text: "II", font: "block", tolerance: 0.0001, size: 0.25,
        x: at / (2 * count), y: 0.25, width: 0.5, height: 0.5,
        color: { r: at / count, g: 1, b: 1, a: null, hex: null },
      }));
      reads = 0;
      const alone = layers.map((layer) => shapeOf(createSurfaceGraphicText(2, 1, layer, font, "$input")));
      assert.ok(reads >= count, "separate layers read the outline each");

      reads = 0;
      const { prepareGeometry } = shareText();
      const shared = layers.map((layer) => {
        const built = createSurfaceGraphicText(2, 1, layer, font, "$input", [], prepareGeometry);
        const shape = shapeOf(built);
        // The layer owns its buffers, so an edit of them stays with it.
        built.value!.getAttribute("position").array.fill(9);
        return shape;
      });
      assert.ok(reads > 0 && reads <= 1, `${reads} reads for ${count} layers`);
      assert.deepEqual(shared, alone);
    }
  });

  test("each input of a text gives its own geometry, and a stated default is no other input", (): void => {
    let reads: number = 0;
    const font: IAutoMovieFont = watchedFont(() => { ++reads; });
    const other: IAutoMovieFont = watchedFont(() => { ++reads; });
    const base: IAutoMovieBuildTextGeometry.IProps = {
      font, text: "I", size: 0.25, tolerance: 0.0001, box: { width: 1, height: 1 },
    };
    const text: ReturnType<typeof shareText> = shareText();
    const variants: readonly IAutoMovieBuildTextGeometry.IProps[] = [
      base,
      { ...base, font: other },
      { ...base, fallbacks: [other] },
      { ...base, text: "II" },
      { ...base, size: 0.5 },
      { ...base, tolerance: 0.0002 },
      { ...base, box: { width: 2, height: 1 } },
      { ...base, box: { width: 1, height: 2 } },
      { ...base, align: "end" },
      { ...base, lineHeight: 1.5 },
    ];
    const first = variants.map((props, at) => {
      reads = 0;
      const prepared = text.prepareGeometry(props);
      assert.ok(reads > 0, `variant ${at} is calculated`);
      assert.deepEqual(prepared, AutoMovieGeometryTypography.prepareTextGeometry(props));
      return prepared;
    });
    reads = 0;
    for (const [at, props] of variants.entries())
      assert.equal(text.prepareGeometry({ ...props, box: { ...props.box } }), first[at]);
    assert.equal(
      text.prepareGeometry({ ...base, fallbacks: [], align: "start", lineHeight: 1 }),
      first[0],
    );
    assert.equal(reads, 0);
    // The next mount starts without the texts of this one.
    assert.deepEqual(shareText().prepareGeometry(base), first[0]);
    assert.ok(reads > 0);
  });

  test("a text is searched for its breaks once for all keys and widths", (): void => {
    const words: string = "one two three four five six";
    const segment = vi.spyOn(Intl.Segmenter.prototype, "segment");
    try {
      for (const widths of [[4, 9], [4, 9, 13, 30]]) {
        const keys: number = 3;
        const fits = (width: number) => (candidate: IAutoMovieLayoutText.ITextLine): boolean =>
          candidate.text.length <= width;
        segment.mockClear();
        const alone = Array.from({ length: keys }, () =>
          widths.map((width) => AutoMovieGeometryTypography.breakTextLines(words, fits(width))));
        const searches: number = segment.mock.calls.length;

        segment.mockClear();
        const text: ReturnType<typeof shareText> = shareText();
        const shared = Array.from({ length: keys }, () => {
          const breaks = text.prepareBreaks(words);
          return widths.map((width) => breaks(fits(width)));
        });
        assert.deepEqual(shared, alone);
        const once: number = segment.mock.calls.length;
        assert.ok(once > 0);
        assert.equal(searches, keys * widths.length * once);

        // Another text gets breaks of its own.
        assert.deepEqual(
          text.prepareBreaks("six five")(fits(4)),
          AutoMovieGeometryTypography.breakTextLines("six five", fits(4)),
        );
      }
    } finally {
      segment.mockRestore();
    }
  });

  test("a text is classified once, whichever the answer is", (): void => {
    const classify = vi.spyOn(AutoMovieGeometryTypography, "needsShaping");
    try {
      const { needsShaping } = shareText();
      for (let key: number = 0; key < 4; ++key)
        assert.deepEqual(["\u00E9t\u00E9", "\u0628\u0628"].map(needsShaping), [false, true]);
      assert.deepEqual(classify.mock.calls.map(([text]) => text), ["\u00E9t\u00E9", "\u0628\u0628"]);
    } finally {
      classify.mockRestore();
    }
  });
});
