import type { IAutoMovieProductionRenderFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { partitionProductionFrames } from "./partitionProductionFrames";

/** A well-formed fingerprint whose hex digits all repeat one character. */
function digest(digit: string): string {
  return `sha256:${digit.repeat(64)}`;
}

const FINGERPRINTS: Record<string, string> = { a: digest("a"), b: digest("b"), c: digest("c"), B: digest("0") };

/** Output frame `index` at 24 fps, showing the given shots at equal weight. */
function frame(index: number, ...shots: string[]): IAutoMovieProductionRenderFrame {
  return {
    globalFrame: index,
    timelineFrame: index,
    timeSeconds: index / 24,
    layers: shots.map((shot: string) => ({ shot, sourceFrame: index, weight: 1 / shots.length })),
  };
}

describe("partitionProductionFrames", (): void => {
  test("cuts consecutive ranges of chunkFrames, the last one short, each naming every shot its frames show", (): void => {
    // b, then a dissolve from b to a, then c twice, then a lone b.
    const frames: IAutoMovieProductionRenderFrame[] = [frame(0, "b"), frame(1, "b", "a"), frame(2, "c"), frame(3, "c"), frame(4, "b")];
    assert.deepEqual(
      partitionProductionFrames(frames, { chunkFrames: 2, sourceFingerprints: FINGERPRINTS }).map(({ frameStart, frameEndExclusive, frames: held, sources }) => [
        frameStart,
        frameEndExclusive,
        held.map((f: IAutoMovieProductionRenderFrame): number => f.globalFrame),
        sources,
      ]),
      [
        [0, 2, [0, 1], [{ shot: "a", digest: digest("a") }, { shot: "b", digest: digest("b") }]],
        [2, 4, [2, 3], [{ shot: "c", digest: digest("c") }]],
        [4, 5, [4], [{ shot: "b", digest: digest("b") }]],
      ],
    );
  });

  test("orders sources by UTF-16 code unit, so an upper-case id comes before a lower-case one", (): void => {
    // "B" is 0x42 and "a" is 0x61; a locale order would put "a" first.
    const [range] = partitionProductionFrames([frame(0, "a", "B")], { chunkFrames: 4, sourceFingerprints: FINGERPRINTS });
    assert.deepEqual(range?.sources.map(({ shot }) => shot), ["B", "a"]);
  });

  test("returns no range for no frames", (): void => {
    assert.deepEqual(partitionProductionFrames([], { chunkFrames: 2, sourceFingerprints: FINGERPRINTS }), []);
  });

  test("refuses a shown shot whose fingerprint is missing or malformed", (): void => {
    const cases: readonly Readonly<Record<string, string>>[] = [{ a: digest("a") }, { a: digest("a"), d: "sha256:XYZ" }];
    for (const fingerprints of cases)
      assert.throws((): unknown => partitionProductionFrames([frame(0, "a"), frame(1, "d")], { chunkFrames: 2, sourceFingerprints: fingerprints }), {
        message: 'Render range references shot "d" without one current builder-owned source fingerprint.',
      });
  });
});
