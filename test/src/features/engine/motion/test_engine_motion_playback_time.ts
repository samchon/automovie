import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  AutoMovieMotionSampleSide,
  IAutoMovieClip,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionInterval,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Pin playback state and differential by parent approach.
 *
 * Scenarios:
 *
 * 1. A repeat seam selects its closing and opening endpoints independently.
 * 2. A mirror turn preserves its source state and reverses its differential.
 * 3. Window and source boundaries pin the interior state and hold it outside.
 * 4. A point window makes its selected state constant across requests.
 * 5. A stored non-dyadic first seam differs from the nominal leg arithmetic.
 * 6. Prepared playback reads only the requested second, in any order.
 * 7. Affine composition and half-open membership precede native clip reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the differentiated approaches, boundary holds, point ownership, rounding and reordered reads.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public clock, membership, placement and native clip readers with direct typed fixtures and checks a collapsed leg refusal.
 * @evidence contracts/development/testing.md#independent-expectations The placement 10 + 2t takes four parent seconds per leg with rate 0.5. Reflection negates that rate. The literal first seam 0.18000000000000002 is the forward image of 0.4.
 */
export function test_engine_motion_playback_time(): void {
  const playback: Playback = {
    source: { start: 0, end: 2 },
    placement: { offset: 10, scale: 2 },
    parent: { start: 10, end: 18 },
    loop: "repeat",
  };
  check(prepare(playback), [
    ["both", 19, 2, "before", 0],
    ["after", 14, 0, "after", 0.5],
    ["before", 14, 2, "before", 0.5],
    ["both", 14, 0, "after", undefined],
    ["both", 13, 1.5, "both", 0.5],
    ["before", 18, 2, "before", 0.5],
    ["after", 18, 2, "before", 0],
    ["both", 18, 2, "before", undefined],
    ["before", 10, 0, "after", 0],
    ["after", 10, 0, "after", 0.5],
    ["both", 10, 0, "after", undefined],
    ["before", Infinity, 2, "before", 0],
    ["after", -Infinity, 0, "after", 0],
  ]);
  check(prepare({ ...playback, loop: "mirror" }), [
    ["after", 14, 2, "before", -0.5],
    ["before", 14, 2, "before", 0.5],
    ["both", 14, 2, "before", undefined],
    ["after", 15, 1.5, "before", -0.5],
  ]);
  check(prepare({ ...playback, placement: { offset: 14, scale: -2 } }), [
    ["before", 14, 0, "after", -0.5],
    ["after", 14, 2, "before", -0.5],
    ["both", 14, 2, "before", undefined],
  ]);
  check(prepare({ ...playback, parent: { start: 6, end: 17 } }), [
    ["both", 7, 0.5, "both", 0.5],
    ["both", 17, 1.5, "before", undefined],
    ["after", 18, 1.5, "before", 0],
  ]);
  check(prepare({ ...playback, loop: "none", parent: { start: 8, end: 18 } }), [
    ["both", 9, 0, "after", 0],
    ["before", 10, 0, "after", 0],
    ["after", 10, 0, "after", 0.5],
    ["before", 14, 2, "before", 0.5],
    ["after", 14, 2, "before", 0],
    ["both", 14, 2, "before", undefined],
    ["both", 15, 2, "before", 0],
  ]);
  const point: Playback = { ...playback, parent: { start: 14, end: 14 } };
  check(prepare(point), [
    ["before", 13, 0, "after", 0],
    ["both", 14, 0, "after", 0],
    ["after", 15, 0, "after", 0],
  ]);
  check(prepare({ ...point, pointSide: "before" }), [
    ["after", 15, 2, "before", 0],
    ["before", 13, 2, "before", 0],
  ]);
  check(prepare({ ...point, loop: "mirror" }), [["both", 14, 2, "before", 0]]);
  check(
    prepare({
      ...playback,
      source: { start: 2, end: 2 },
      loop: "none",
    }),
    [
      ["both", 14, 2, "both", 0],
      ["after", 20, 2, "both", 0],
    ],
  );
  check(
    prepare({
      source: { start: 0.15, end: 0.4 },
      placement: { offset: 0.1, scale: 0.2 },
      parent: { start: 0.13, end: 0.18000000000000002 },
      loop: "repeat",
    }),
    [
      ["both", 0.18000000000000002, 0.4, "before", undefined],
      ["both", 0.18, 0.4, "both", 5],
    ],
  );

  check(
    prepare({
      source: { start: -1e308, end: 1e308 },
      placement: { offset: 0, scale: 0.5 },
      parent: { start: -5e307, end: 5e307 },
      loop: "repeat",
    }),
    [
      ["both", 0, 0, "both", 2],
      ["both", 5e307, 1e308, "before", undefined],
    ],
  );

  let sourceReads: number = 0;
  const source: IAutoMovieMotionInterval = {
    get start(): number {
      ++sourceReads;
      return 0;
    },
    get end(): number {
      ++sourceReads;
      return 2;
    },
  };
  const bound: BindSide = prepare({ ...playback, source });
  TestValidator.equals("source is read once per endpoint", sourceReads, 2);
  check(bound, [
    ["after", 16, 1, "after", 0.5],
    ["before", 14, 2, "before", 0.5],
    ["after", 16, 1, "after", 0.5],
  ]);
  TestValidator.equals(
    "side binding and state reads use fixed data",
    sourceReads,
    2,
  );

  const contains: (t: number) => boolean =
    AutoMovieEngineMotionSampling.prepareContains(playback.parent);
  const containsPoint: (t: number) => boolean =
    AutoMovieEngineMotionSampling.prepareContains(point.parent);
  TestValidator.predicate(
    "half-open membership",
    contains(10) && !contains(18),
  );
  TestValidator.predicate("a point owns no interval", !containsPoint(14));
  TestValidator.equals(
    "outer scale multiplies inner offset, including a collapsed placement",
    AutoMovieEngineMotionSampling.composeTimePlacement(
      { offset: 5, scale: -2 },
      { offset: 3, scale: 0 },
    ),
    { offset: -1, scale: -0 },
  );
  for (const [props, type] of [
    [{ ...playback, parent: { start: 18, end: 10 } }, "interval"],
    [{ ...playback, placement: { offset: 10, scale: 0 } }, "scale"],
    [{ ...playback, source: { start: 0, end: 0 } }, "loop"],
    [
      {
        ...playback,
        source: { start: 0, end: 1 },
        placement: { offset: 2 ** 53, scale: 1 },
      },
      "loop",
    ],
  ] as const) {
    const result: ReturnType<
      typeof AutoMovieEngineMotionSampling.preparePlaybackTime
    > = AutoMovieEngineMotionSampling.preparePlaybackTime(props);
    TestValidator.predicate(
      `refuse ${type}`,
      !result.success && result.type === type,
    );
  }
  checkNativePlayback();
}
type Side = AutoMovieMotionSampleSide;
type Playback = AutoMovieEngineMotionSampling.IPlaybackTime;

type BindSide = AutoMovieEngineMotionSampling.IBindPlaybackSide;

function prepare(props: Playback): BindSide {
  const result: ReturnType<
    typeof AutoMovieEngineMotionSampling.preparePlaybackTime
  > = AutoMovieEngineMotionSampling.preparePlaybackTime(props);
  if (!result.success) throw new Error(result.fix);
  return result.value;
}

function check(
  bound: BindSide,
  requests: readonly [
    side: Side,
    t: number,
    source: number,
    sourceSide: Side,
    rate: number | undefined,
  ][],
): void {
  const before = bound("before");
  const after = bound("after");
  const both = bound("both");
  for (const [side, t, source, sourceSide, rate] of requests) {
    const actual: AutoMovieEngineMotionSampling.IPlaybackSecond = (
      side === "before" ? before : side === "after" ? after : both
    )(t);
    TestValidator.predicate(
      `${side} at ${t} selects ${source}/${sourceSide}/${rate}`,
      nclose(actual.time, source, 1e-12) &&
        actual.side === sourceSide &&
        (rate === undefined
          ? actual.rate === undefined
          : actual.rate !== undefined && nclose(actual.rate, rate, 1e-12)),
    );
  }
}

function checkNativePlayback(): void {
  const clip: IAutoMovieClip = {
    id: "clip",
    name: null,
    loop: "repeat",
    duration: 2,
    tracks: [
      {
        channel: { kind: "node", node: "root", path: "translation" },
        interpolation: "linear",
        times: [0, 2],
        values: [0, 0, 0, 2, 0, 0],
      },
    ],
  };
  const motion: IAutoMovieMotion = {
    id: "motion",
    skeleton: "root",
    loop: "repeat",
    duration: 2,
    keyframes: [0, 2].map(
      (time: number): IAutoMovieKeyframe => ({
        time,
        easing: "linear",
        bezier: null,
        expression: null,
        pose: {
          skeleton: "root",
          joints: [],
          root: {
            translation: { x: time, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      }),
    ),
  };
  const single: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip(clip);
  const sequence: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence([clip]);
  const clinical: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSampleMotion
  > = AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
  for (const [t, expected] of [
    [3, 1],
    [2, 0],
    [1.5, 1.5],
  ] as const)
    TestValidator.predicate(
      `native repeat at ${t}`,
      nclose(single.sample(t)[0]!.value[0]!, expected, 1e-12) &&
        nclose(sequence.sample(t)[0]!.value[0]!, expected, 1e-12) &&
        nclose(clinical(t).pose.root!.translation.x, expected, 1e-12),
    );
  TestValidator.predicate(
    "standalone native repeat also wraps negative seconds",
    nclose(single.sample(-0.5)[0]!.value[0]!, 1.5, 1e-12) &&
      nclose(clinical(-0.5).pose.root!.translation.x, 1.5, 1e-12),
  );
  const zero: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip({ ...clip, duration: 0 });
  TestValidator.equals(
    "native zero-length repeat is a point",
    zero.sample(3)[0]!.value,
    [0, 0, 0],
  );
}
