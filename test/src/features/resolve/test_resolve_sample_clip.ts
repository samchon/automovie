import { AutoMovieEngineSequence } from "@automovie/engine";
import {
  AutoMovieMotionLoop,
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieTrack,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../internal/namedFacts";
import { nclose } from "../internal/nclose";
import { qclose } from "../internal/qclose";
import { throwsError } from "../internal/throwsError";

function NODE(
  path: "translation" | "rotation" | "scale" | "weights",
): IAutoMovieChannel {
  return { kind: "node", node: "n", path };
}

const PTR: IAutoMovieChannel = {
  kind: "pointer",
  pointer: "/x",
  valueType: "scalar",
};

/**
 * Sample existing linear, step and cubic tracks across scalar, vector,
 * quaternion and weights channels, including time normalization and
 * malformed-input refusals.
 *
 * Scenarios:
 *
 * 1. Linear translation from (0,0,0) to (10,20,30) reaches (5,10,15)
 *    at 0.5 s on the channel keyed as `node:n:translation`.
 * 2. Step interpolation holds the left key between knots, changes at an
 *    exact interior key, and clamps at the final key.
 * 3. Quaternion interpolation travels 45 degrees at half time and 22.5
 *    degrees at quarter time along a 90 degree turn about Y.
 * 4. A zero-tangent cubic spline from 0 to 10 gives 5 at 0.5 s and 1.5625
 *    at 0.25 s using the stored `[in, value, out]` triplets.
 * 5. Cubicspline on a rotation renormalizes the drifted result to a unit
 *    quaternion.
 * 6. Sampling before the first keyframe time (which is > 0) returns the first
 *    value; sampling at/after the last returns the last.
 * 7. A single-keyframe track returns that key at any time.
 * 8. A three-keyframe track samples the _interior_ segment (selecting [1,2], not
 *    [0,1]): the segment search advances past the first pair.
 * 9. A looping one-second clip wraps 1.25 s to 0.25 s and -0.25 s to 0.75 s.
 * 10. A non-looping one-second clip holds its final value at 5 s. A clip with
 *     zero duration reads at zero.
 * 11. Fixed-width channels reject tracks whose flattened value width does not match
 *     the channel's declared width, while `weights` remains variable-width.
 * 12. Negative clip duration and negative authored key times are refused.
 * 13. Tracks on positive-duration clips reject keyframes after the declared clip
 *     end.
 * 14. Duplicate track channel keys reject instead of silently overwriting the
 *     earlier sampled value.
 * 15. A linear segment between finite extremes on opposite sides of zero has a
 *     finite midpoint and returns its authored interior key exactly. Negative
 *     queries distinguish wrapping from holding the first key.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares typed clips once per fixture and samples them to observe linear, step and cubic values, rotational norm, endpoint timing and variable weights width.
 * @evidence contracts/development/testing.md#independent-expectations Authored endpoints determine linear means and step holds. Opposite finite extrema cancel at half-time and the interior key gives its literal vector. Zero-tangent Hermite gives 5 between 0 and 10, and trigonometry supplies the quaternion at half and quarter time.
 * @evidence contracts/development/common.md#meaningful-documentation Ordinary interpolation, opposing finite extrema, exact keys, wrap and clamp offsets exercise sampled value and time boundaries. Invalid times, track shapes and duplicate channels exercise refusal.
 */
export function test_resolve_sample_clip(): void {
  // 1. linear vec3
  const lin = AutoMovieEngineSequence.prepareSampleClip(
    clip(
      [track(NODE("translation"), [0, 1], [0, 0, 0, 10, 20, 30], "linear")],
      1,
    ),
  );
  TestValidator.predicate(
    "linear vec3 midpoint",
    close(val(lin, 0.5, "node:n:translation"), [5, 10, 15]),
  );

  const multi = AutoMovieEngineSequence.prepareSampleClip(
    clip(
      [
        track(PTR, [0, 1], [0, 1], "linear"),
        track(NODE("scale"), [0, 1], [1, 1, 1, 2, 2, 2], "linear"),
      ],
      1,
    ),
  );
  const simultaneous: IAutoMovieSampledChannel[] = multi.sample(0.5);
  TestValidator.equals(
    "distinct channels sample together",
    namedFacts([
      [
        "closeMultiGet",
        (): boolean =>
          close(simultaneous[multi.keys.indexOf("ptr:/x")]?.value ?? [], [0.5]),
      ],
      [
        "closeMultiGet2",
        (): boolean =>
          close(
            simultaneous[multi.keys.indexOf("node:n:scale")]?.value ?? [],
            [1.5, 1.5, 1.5],
          ),
      ],
    ]),
    { closeMultiGet: true, closeMultiGet2: true },
  );

  // 2. step holds left
  const stepClip = AutoMovieEngineSequence.prepareSampleClip(
    clip(
      [track(NODE("translation"), [0, 1], [0, 0, 0, 10, 20, 30], "step")],
      1,
    ),
  );
  TestValidator.predicate(
    "step holds left keyframe",
    close(val(stepClip, 0.5, "node:n:translation"), [0, 0, 0]),
  );

  // an EXACT hit on an interior key takes that key's value: glTF STEP is
  // v_k for t_k <= t < t_(k+1), and the fixed sampling clock makes exact
  // frame-aligned hits the norm, so holding the PREVIOUS key here played
  // every step change one sample late (#1054)
  const stepThree = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0, 1, 2], [10, 20, 30], "step")], 2),
  );
  TestValidator.equals(
    "step exact interior hit takes the hit key, asymptotes stay held",
    namedFacts([
      [
        "closeValStepThree",
        (): boolean => close(val(stepThree, 1, "ptr:/x"), [20]),
      ],
      [
        "closeValStepThree2",
        (): boolean => close(val(stepThree, 1 - 1e-9, "ptr:/x"), [10]),
      ],
      [
        "closeValStepThree3",
        (): boolean => close(val(stepThree, 1.999, "ptr:/x"), [20]),
      ],
      [
        "closeValStepThree4",
        (): boolean => close(val(stepThree, 2, "ptr:/x"), [30]),
      ],
    ]),
    {
      closeValStepThree: true,
      closeValStepThree2: true,
      closeValStepThree3: true,
      closeValStepThree4: true,
    },
  );

  const weights = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(NODE("weights"), [0, 1], [0, 0, 1, 1], "linear")], 1),
  );
  TestValidator.predicate(
    "weights channel accepts variable width",
    close(val(weights, 0.5, "node:n:weights"), [0.5, 0.5]),
  );

  // 3. linear rotation slerps
  const s: number = Math.SQRT1_2;
  const rot = AutoMovieEngineSequence.prepareSampleClip(
    clip(
      [track(NODE("rotation"), [0, 1], [0, 0, 0, 1, 0, s, 0, s], "linear")],
      1,
    ),
  );
  const half: number[] = val(rot, 0.5, "node:n:rotation");
  const quarter: number[] = val(rot, 0.25, "node:n:rotation");
  const c225: number = Math.cos(Math.PI / 8);
  const s225: number = Math.sin(Math.PI / 8);
  TestValidator.predicate(
    "linear rotation slerps at the midpoint and quarter point",
    qclose(
      { x: half[0]!, y: half[1]!, z: half[2]!, w: half[3]! },
      { x: 0, y: s225, z: 0, w: c225 },
    ) && close(quarter, [0, Math.sin(Math.PI / 16), 0, Math.cos(Math.PI / 16)]),
  );

  // 4. cubicspline scalar, zero tangents → Hermite blend
  const cubic = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0, 1], [0, 0, 0, 0, 10, 0], "cubicspline")], 1),
  );
  TestValidator.predicate(
    "cubicspline zero-tangent midpoint and quarter point",
    close(val(cubic, 0.5, "ptr:/x"), [5]) &&
      close(val(cubic, 0.25, "ptr:/x"), [1.5625]),
  );
  // sampling a cubicspline track at/after its end reads the keyframe value
  // through the [in, value, out] triplet offset (not the interior Hermite path)
  TestValidator.predicate(
    "cubicspline end reads the value past the in-tangent",
    close(val(cubic, 1, "ptr:/x"), [10]),
  );

  // 5. cubicspline rotation renormalizes
  const cubicRot = AutoMovieEngineSequence.prepareSampleClip(
    clip(
      [
        track(
          NODE("rotation"),
          [0, 1],
          [
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            s,
            0,
            s,
            0,
            0,
            0,
            0,
            0,
            0,
          ],
          "cubicspline",
        ),
      ],
      1,
    ),
  );
  const cr: number[] = val(cubicRot, 0.5, "node:n:rotation");
  TestValidator.predicate(
    "cubicspline rotation stays unit length",
    nclose(Math.hypot(cr[0]!, cr[1]!, cr[2]!, cr[3]!), 1),
  );

  // 6. before first (first key time > 0) and at/after last
  const offset = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0.5, 1], [3, 9], "linear")], 1),
  );
  TestValidator.predicate(
    "before first keyframe returns first value",
    close(val(offset, 0.2, "ptr:/x"), [3]),
  );
  TestValidator.predicate(
    "at last keyframe returns last value",
    close(val(offset, 1, "ptr:/x"), [9]),
  );

  // 7. single keyframe
  const single = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0.5], [7], "linear")], 1),
  );
  TestValidator.predicate(
    "single keyframe returns its value",
    close(val(single, 0.5, "ptr:/x"), [7]),
  );

  // 8. interior segment of three keyframes
  const three = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0, 1, 2], [0, 10, 30], "linear")], 2),
  );
  TestValidator.predicate(
    "three-keyframe interior segment",
    close(val(three, 1.5, "ptr:/x"), [20]),
  );

  // 9. looping wrap (positive and negative)
  const loop = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0, 1], [0, 10], "linear")], 1, "repeat"),
  );
  TestValidator.predicate(
    "loop wraps t=1.25 to 0.25",
    close(val(loop, 1.25, "ptr:/x"), [2.5]),
  );
  TestValidator.predicate(
    "loop wraps -0.25 s to 0.75 s",
    close(val(loop, -0.25, "ptr:/x"), [7.5]),
  );

  // 10. clamp past end, and zero-duration
  TestValidator.predicate(
    "non-loop clamps past end to last value",
    close(val(lin, 5, "node:n:translation"), [10, 20, 30]),
  );
  const zero = AutoMovieEngineSequence.prepareSampleClip(
    clip([track(PTR, [0, 1], [4, 8], "linear")], 0),
  );
  TestValidator.predicate(
    "zero-duration normalizes to start",
    close(val(zero, 5, "ptr:/x"), [4]),
  );

  TestValidator.predicate(
    "empty track keyframes reject sampling",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [], [], "linear")], 1),
        ),
      'track "ptr:/x" must have keyframes to sample',
    ),
  );

  TestValidator.predicate(
    "negative clip duration rejects",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(clip([], -1)),
      ["clip duration", "non-negative", "-1"],
    ),
  );

  TestValidator.predicate(
    "track keyframe times reject negative start",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [-0.5, 0.5], [0, 1], "linear")], 1),
        ),
      ['track "ptr:/x"', "keyframe times", "non-negative", "-0.5"],
    ),
  );

  TestValidator.predicate(
    "track keyframe times reject past clip duration",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [0, 2], [0, 1], "linear")], 1),
        ),
      ['track "ptr:/x"', "clip duration", "1", "2"],
    ),
  );

  TestValidator.predicate(
    "duplicate track channels reject sampling",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip(
            [
              track(PTR, [0, 1], [0, 1], "linear"),
              track(PTR, [0, 1], [1, 2], "linear"),
            ],
            1,
          ),
        ),
      ["duplicate track channel", "ptr:/x"],
    ),
  );

  TestValidator.predicate(
    "track keyframe times reject duplicates",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [0, 0], [0, 1], "linear")], 1),
        ),
      ['track "ptr:/x"', "strictly increasing"],
    ),
  );

  TestValidator.predicate(
    "track values reject empty payload",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [0], [], "linear")], 1),
        ),
      ['track "ptr:/x"', "values", "must not be empty"],
    ),
  );

  TestValidator.predicate(
    "track values reject uneven keyframe stride",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [0, 1], [0, 1, 2], "linear")], 1),
        ),
      ['track "ptr:/x"', "values length", "divide evenly"],
    ),
  );

  TestValidator.predicate(
    "cubicspline values reject non-triplet stride",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [0], [0, 1], "cubicspline")], 1),
        ),
      ['track "ptr:/x"', "cubicspline", "divisible by 3"],
    ),
  );

  TestValidator.predicate(
    "scalar channel rejects vec2-width values",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip([track(PTR, [0, 1], [0, 0, 1, 1], "linear")], 1),
        ),
      ['track "ptr:/x"', "value width", "1", "2"],
    ),
  );

  TestValidator.predicate(
    "rotation channel rejects vec3-width values",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip(
          clip(
            [track(NODE("rotation"), [0, 1], [0, 0, 1, 0, 0, 1], "linear")],
            1,
          ),
        ),
      ['track "node:n:rotation"', "value width", "4", "3"],
    ),
  );

  const extreme: number = Number.MAX_VALUE;
  const opposite: IAutoMovieClip = clip(
    [
      track(
        NODE("translation"),
        [0, 1, 2],
        [-extreme, extreme, 0, extreme, -extreme, 4, extreme, -extreme, 4],
        "linear",
      ),
    ],
    2,
  );
  const held = AutoMovieEngineSequence.prepareSampleClip(opposite);
  const repeated = AutoMovieEngineSequence.prepareSampleClip({
    ...opposite,
    loop: "repeat",
  });
  const translation: string = "node:n:translation";
  TestValidator.predicate(
    "opposing endpoints have a finite midpoint",
    close(val(held, 0.5, translation), [0, 0, 2], 0),
  );
  TestValidator.predicate(
    "the exact interior time samples the authored endpoint",
    close(val(held, 1, translation), [extreme, -extreme, 4], 0),
  );
  TestValidator.predicate(
    "negative looping seconds wrap to the finite midpoint",
    close(val(repeated, -1.5, translation), [0, 0, 2], 0),
  );
  TestValidator.predicate(
    "negative nonlooping seconds hold the first key",
    close(val(held, -1.5, translation), [-extreme, extreme, 0], 0),
  );
}

function track(
  channel: IAutoMovieChannel,
  times: number[],
  values: number[],
  interpolation: IAutoMovieTrack["interpolation"],
): IAutoMovieTrack {
  return { channel, times, values, interpolation };
}

function clip(
  tracks: IAutoMovieTrack[],
  duration: number,
  loop: AutoMovieMotionLoop = "none",
): IAutoMovieClip {
  return { id: "c", name: null, duration, loop, tracks };
}

function val(
  clip: AutoMovieEngineSequence.ISampleClip,
  t: number,
  key: string,
): number[] {
  const hit: IAutoMovieSampledChannel | undefined =
    clip.sample(t)[clip.keys.indexOf(key)];
  if (hit === undefined) throw new Error(`${key} missing`);
  return hit.value;
}

function close(a: number[], b: number[], eps: number = 1e-6): boolean {
  return (
    a.length === b.length &&
    a.every((v: number, i: number): boolean => nclose(v, b[i]!, eps))
  );
}
