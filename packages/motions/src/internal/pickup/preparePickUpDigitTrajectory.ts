import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripAperture } from "../grasp/prepareHumanGripAperture";
import { prepareHumanGripChain } from "../grasp/prepareHumanGripChain";
import { pickUpDigitProjection } from "./pickUpDigitProjection";
import { prepareHumanGripBones } from "./prepareHumanGripBones";

/**
 * Prepare changes to an embedded stationary power pickup. The arm keeps its admitted trajectory.
 */
export function preparePickUpDigitTrajectory(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  collider: IAutoMovieCurlChainUntilContact.ICollider,
  solids: readonly IAutoMovieCurlChainUntilContact.ICollider[] = [collider],
): IPickUpDigitModel {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const chainOf: ReturnType<typeof prepareHumanGripChain> =
    prepareHumanGripChain(body, side);
  const thumb = bonesOf("Thumb") as [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
  ];
  const index = bonesOf("Index") as typeof thumb;
  // Bound the numerical probes by this rig's clinical ranges. The displayed
  // joint gate still projects each evaluation onto coupled swing and twist.
  function range(
    bone: AutoMovieHumanoidBone,
    axis: "flexion" | "abduction" | "twist" = "flexion",
  ): readonly [number, number] {
    const constraint = AutoMovieCoreKinematics.getConstraint(
      bone,
      body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
    )?.[axis];
    return constraint === null || constraint === undefined
      ? [0, 0]
      : [constraint.min, constraint.max];
  }
  const limits: readonly (readonly [number, number])[] = [
    range(thumb[0]),
    range(thumb[0], "abduction"),
    range(thumb[0], "twist"),
    range(thumb[1]),
    range(thumb[2]),
    range(index[0]),
    range(index[0], "abduction"),
    range(index[1]),
    range(index[2]),
  ];
  const others = (["Middle", "Ring", "Little"] as const).map((d) => bonesOf(d));
  // No bone twice: `humanGripBones` names a digit's three bones by that
  // digit's own name, and no digit is the hand.
  const moving: AutoMovieHumanoidBone[] = [...thumb, ...index];
  const fixed: AutoMovieHumanoidBone[] = [hand, ...others.flat()];
  const bindMoving = body.poseResolution.prepareTuples(moving);
  const bindFixed = body.poseResolution.prepareTuples(fixed);
  // Each bone's joint admitted by the skeleton, by its place in the pose.
  const clamps: ReturnType<
    typeof AutoMovieCoreKinematics.prepareClampJointToSkeletonOf
  >[] = [];
  for (const bone of [...moving, ...fixed])
    clamps[AutoMovieCoreBoneIndex[bone]] =
      AutoMovieCoreKinematics.prepareClampJointToSkeletonOf(
        bone,
        body.skeleton,
      );
  // The closed-hand check measures every pose against the collider as it
  // stands, so its distance is prepared once.
  const parts = solids.map(({ shape, frame }) => ({
    distance: AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape),
    frame,
  }));
  type Distance = ReturnType<(typeof parts)[number]["distance"]>;
  function nearest(readers: readonly Distance[]): Distance {
    if (readers.length === 1) return readers[0]!;
    return (a, b) => {
      let gap: number = Infinity;
      for (const distance of readers) gap = Math.min(gap, distance(a, b));
      return gap;
    };
  }
  const touching = nearest(parts.map(({ distance, frame }) => distance(frame)));
  const aperture = prepareHumanGripAperture(body, side);
  function shape(x: readonly number[]): IShape {
    return {
      [thumb[0]]: [x[0]!, x[1]!, x[2]!],
      [thumb[1]]: [x[3]!, 0, 0],
      [thumb[2]]: [x[4]!, 0, 0],
      [index[0]]: [x[5]!, x[6]!, 0],
      [index[1]]: [x[7]!, 0, 0],
      [index[2]]: [x[8]!, 0, 0],
    };
  }
  function coordinates(joints: IShape): number[] {
    return [
      ...(joints[thumb[0]] ?? [0, 0, 0]),
      joints[thumb[1]]?.[0] ?? 0,
      joints[thumb[2]]?.[0] ?? 0,
      joints[index[0]]?.[0] ?? 0,
      joints[index[0]]?.[1] ?? 0,
      joints[index[1]]?.[0] ?? 0,
      joints[index[2]]?.[0] ?? 0,
    ];
  }
  function normalized(
    joints: IShape,
    bones: readonly AutoMovieHumanoidBone[],
  ): IShape {
    const admitted: IShape = {};
    for (const bone of bones) {
      const tuple = joints[bone];
      if (tuple === undefined) continue;
      const j = clamps[AutoMovieCoreBoneIndex[bone]]!({
        bone,
        flexion: tuple[0],
        abduction: tuple[1],
        twist: tuple[2],
      });
      admitted[bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    }
    return admitted;
  }
  function resolve(
    joints: IShape,
    bones: readonly AutoMovieHumanoidBone[],
    bind: typeof bindMoving,
  ): Layer {
    return bind(normalized(joints, bones))({
      skeleton: body.skeleton.id,
      root: null,
    });
  }
  const rest = body.poseResolution.prepareTuples([hand])({})({
    skeleton: body.skeleton.id,
    root: null,
  })[AutoMovieCoreBoneIndex[hand]]!;
  const shapes: (Capsule | undefined)[] = [];
  for (const bone of [...thumb, ...index, ...others.flat()]) {
    const capsule = body.profile.segments
      .find((part) => part.bone === bone)
      ?.shapes.find((s): s is Capsule => s.kind === "capsule");
    if (capsule === undefined)
      throw new Error(`A pickup needs the collider of ${bone}`);
    shapes[AutoMovieCoreBoneIndex[bone]] = capsule;
  }
  function capsules(
    frames: Layer,
    digits: readonly AutoMovieHumanoidBone[],
  ): ICapsuleCore[] {
    return digits.map((name) => {
      const bone = frames[AutoMovieCoreBoneIndex[name]]!;
      const cap = shapes[AutoMovieCoreBoneIndex[name]]!;
      const center = AutoMovieCoreVector3.add(
        bone.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(
          bone.worldRotation,
          cap.transform.position,
        ),
      );
      const length = AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.multiply(
          bone.worldRotation,
          cap.transform.rotation,
        ),
        { x: 0, y: cap.halfLength, z: 0 },
      );
      return [
        AutoMovieCoreVector3.subtract(center, length),
        AutoMovieCoreVector3.add(center, length),
        cap.radius,
      ];
    });
  }
  const thumbTip = chainOf("Thumb").tip;
  const indexTip = chainOf("Index").tip;
  function tip(
    f: IAutoMovieResolvedBone,
    x: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      f.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(f.worldRotation, x),
    );
  }
  function read(
    wrist: IAutoMovieMotionHumanHand.IWrist,
    reference: IShape,
    fixedClear?: (caps: readonly ICapsuleCore[]) => void,
  ): (x: readonly number[], which?: readonly number[]) => number[] {
    const rotation = AutoMovieCoreQuaternion.multiply(
      rest.worldRotation,
      AutoMovieCoreQuaternion.inverse(wrist.rotation),
    );
    const distance = nearest(
      parts.map(({ distance: bind, frame }) =>
        bind({
          position: AutoMovieCoreVector3.add(
            rest.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(
              rotation,
              AutoMovieCoreVector3.subtract(frame.position, wrist.point),
            ),
          ),
          rotation: AutoMovieCoreQuaternion.multiply(rotation, frame.rotation),
        }),
      ),
    );
    // The three neighbours keep the reference angles over every finite
    // difference and projection step for this wrist.
    const frames = resolve(reference, fixed, bindFixed);
    const other = others.map((digits) => capsules(frames, digits));
    const near = other.flat();
    if (fixedClear !== undefined) fixedClear(near);
    function gap(caps: readonly ICapsuleCore[]): number {
      return Math.min(...caps.map(([a, b, r]) => distance(a, b) - r));
    }
    const otherGaps = other.map(gap);
    const all: readonly number[] = Array.from(
      { length: 8 + otherGaps.length },
      (_, row: number): number => row,
    );
    return (x: readonly number[], which: readonly number[] = all): number[] => {
      const f = resolve(shape(x), moving, bindMoving);
      // Each chain's capsules and gap are built only for the rows requested
      // that need them; a row is the same value whichever rows are requested.
      let wantsThumb = false;
      let wantsIndex = false;
      let wantsThumbGap = false;
      let wantsIndexGap = false;
      for (const r of which)
        switch (r) {
          case 1:
          case 6:
            wantsThumbGap = true;
            wantsThumb = true;
            break;
          case 2:
          case 7:
            wantsIndexGap = true;
            wantsIndex = true;
            break;
          case 3:
            wantsIndex = true;
            wantsThumb = true;
            break;
          case 4:
            wantsThumb = true;
            break;
          case 5:
            wantsIndex = true;
            break;
        }
      const thumbCaps: ICapsuleCore[] = wantsThumb ? capsules(f, thumb) : [];
      const indexCaps: ICapsuleCore[] = wantsIndex ? capsules(f, index) : [];
      const thumbGap: number = wantsThumbGap ? gap(thumbCaps) : 0;
      const indexGap: number = wantsIndexGap ? gap(indexCaps) : 0;
      function row(r: number): number {
        switch (r) {
          case 0:
            return AutoMovieCoreVector3.distance(
              tip(f[AutoMovieCoreBoneIndex[thumb[2]]]!, thumbTip),
              tip(f[AutoMovieCoreBoneIndex[index[2]]]!, indexTip),
            );
          case 1:
            return thumbGap;
          case 2:
            return indexGap;
          case 3:
            return separation(thumbCaps, indexCaps);
          case 4:
            return separation(thumbCaps, near);
          case 5:
            return separation(indexCaps, near);
          case 6:
            return -thumbGap;
          case 7:
            return -indexGap;
          default:
            return otherGaps[r - 8]!;
        }
      }
      return which.map(row);
    };
  }
  function measure(frames: Layer): number[] {
    const thumbCapsules = capsules(frames, thumb);
    const indexCapsules = capsules(frames, index);
    const rest = others.map((digits) => capsules(frames, digits));
    function gap(chain: readonly ICapsuleCore[]): number {
      return Math.min(...chain.map(([a, b, r]) => touching(a, b) - r));
    }
    const t = gap(thumbCapsules);
    const i = gap(indexCapsules);
    return [
      AutoMovieCoreVector3.distance(
        tip(frames[AutoMovieCoreBoneIndex[thumb[2]]]!, thumbTip),
        tip(frames[AutoMovieCoreBoneIndex[index[2]]]!, indexTip),
      ),
      t,
      i,
      separation(thumbCapsules, indexCapsules),
      separation(thumbCapsules, rest.flat()),
      separation(indexCapsules, rest.flat()),
      -t,
      -i,
      ...rest.map(gap),
    ];
  }
  function closes(samples: readonly number[]): boolean {
    return (
      [samples[1]!, samples[2]!, ...samples.slice(8)].every(
        (gap) => gap >= -GAP && gap <= TOUCH,
      ) && samples.slice(3, 6).every((gap) => gap >= -GAP)
    );
  }

  function floorTest(
    wrist: IAutoMovieMotionHumanHand.IWrist,
    floor?: number,
  ): (caps: readonly ICapsuleCore[]) => boolean {
    if (floor === undefined) return () => true;
    const rotation = AutoMovieCoreQuaternion.multiply(
      wrist.rotation,
      AutoMovieCoreQuaternion.inverse(rest.worldRotation),
    );
    function height(point: IAutoMovieVector3): number {
      return wrist.point.y + AutoMovieCoreQuaternion.rotateVector(
        rotation, AutoMovieCoreVector3.subtract(point, rest.worldPosition),
      ).y;
    }
    return (caps: readonly ICapsuleCore[]): boolean =>
      caps.every(
        ([a, b, radius]) => Math.min(height(a), height(b)) - radius >= floor,
      );
  }
  function prepareFloor(
    closed: IShape,
    floor: number,
  ): (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => boolean {
    const cores: ICapsuleCore[] = [
      ...capsules(resolve(closed, moving, bindMoving), moving),
      ...capsules(resolve(closed, fixed, bindFixed), others.flat()),
    ];
    return (wrist): boolean => floorTest(wrist, floor)(cores);
  }
  function close(
    wrist: IAutoMovieMotionHumanHand.IWrist,
    closed: IShape,
    peak: number,
    floor?: number,
  ): IShape | undefined {
    const aboveFloor = floorTest(wrist, floor);
    let clear: boolean = true;
    const evaluate = read(wrist, closed, (caps) => {
      clear = aboveFloor(caps);
    });
    if (!clear) return undefined;
    const initial = coordinates(closed);
    // The opening model predicts an approach peak. On a large sphere
    // opposing pads can already seat much closer than that diameter.
    // Use their measured closure when every displayed segment clears.
    if (collider.shape.kind === "sphere") {
      const sample: number[] = evaluate(initial);
      if (sample[0]! < peak && closes(sample)) {
        const posed: IShape = normalized(shape(initial), moving);
        if (floor === undefined || aboveFloor(capsules(
          bindMoving(posed)({ skeleton: body.skeleton.id, root: null }), moving,
        ))) return { ...closed, ...posed };
      }
    }
    const probes = [
      initial,
      // At a spherical contact the thumb can oppose the little finger from
      // either twist boundary while its two distal joints stay extended.
      ...(collider.shape.kind === "sphere" && limits[2]![0] !== limits[2]![1]
        ? limits[2]!.map((twist: number): number[] => [
            limits[0]![1], limits[1]![0], twist, 0, 0, ...initial.slice(5),
          ])
        : []),
      [-25, 24, 0, 0, 45, ...initial.slice(5)],
      [-25, 16, -8.5, 0, 75, ...initial.slice(5)],
      [-22, 8, -8.5, 0, 90, ...initial.slice(5)],
    ];
    const wanted = peak - END_OPENING;
    for (const from of probes) {
      const fit = pickUpDigitProjection(
        evaluate,
        wanted,
        [0, 0, 0, 0, 0, -0.0018, -0.0018],
        from,
        limits,
      );
      const sampled = evaluate(fit.angles);
      if (
        closes(sampled) &&
        (fit.error <= FIT || Math.abs(sampled[0]! - wanted) <= GAP)
      ) {
        const posed: IShape = normalized(shape(fit.angles), moving);
        if (floor === undefined || aboveFloor(capsules(
          bindMoving(posed)({ skeleton: body.skeleton.id, root: null }), moving,
        ))) return { ...closed, ...posed };
      }
    }
    return undefined;
  }

  // The displayed digits are read at the transport's inflection points only:
  // the start, the planned aperture peak and the closure. The trajectory between
  // them is the prepared curve through its fitted knots, which follows the
  // minimum-jerk opening it was fitted to (`build`), so a reading between them
  // shows nothing the knots do not. At each the digits stay out of the part,
  // the closure closes on it, and the peak is the widest opening within a
  // millimetre (`REOPENING`), as the camera reads an aperture.
  function assess(
    display: (ratio: number) => Layer,
    peak: number,
  ): IPreparePickUpDigitTrajectoryAssessResult {
    const openings: number[] = [];
    for (const u of [0, peak, 1]) {
      const measured = measure(display(u));
      if (
        [
          measured[1]!,
          measured[2]!,
          ...measured.slice(3, 6),
          ...measured.slice(8),
        ].some((g) => g < -GAP)
      )
        return { peak, passes: false };
      if (u === 1 && !closes(measured)) return { peak, passes: false };
      openings.push(measured[0]!);
    }
    return {
      peak,
      passes: openings[1]! + REOPENING >= Math.max(openings[0]!, openings[2]!),
    };
  }
  function accepted(check: ReturnType<typeof assess>): boolean {
    return check.passes && check.peak >= PEAK_MIN && check.peak <= PEAK_MAX;
  }
  function trajectory(
    input: IPickUpDigitTrajectory,
  ): FingerReader | undefined {
    const entry = coordinates(input.reference(0)),
      end = coordinates(input.closed);
    const start: number = input.opening;
    const closed: number = aperture(input.closed);
    // An open hand can arrive wider than the width-based target. Carry
    // that opening to the planned peak before closing on the handle.
    const apex: number = Math.max(input.apex, start);
    if (apex <= closed) return undefined;
    // Seed the projection on the open side of the object before opposition.
    // These are starts for the bounded fit. The displayed sweep admits the output.
    function prepareGuide(
      peak: number,
    ): (position: number, reference: readonly number[]) => number[] {
      const keys: readonly [number, readonly number[]][] = [
        [0, entry.slice(0, 5)],
        [peak, [-25, 20, -8.5, 0, -5]],
        [0.75, [-25, 0, -8.5, 0, 0]],
        [0.83, [-27, 23, -3, 0, 55]],
        [1, end.slice(0, 5)],
      ];
      return (position: number, reference: readonly number[]): number[] => {
        const at: number =
          position <= keys[1]![0]
            ? 1
            : position <= keys[2]![0]
              ? 2
              : position <= keys[3]![0]
                ? 3
                : 4;
        const [from, a] = keys[at - 1]!;
        const [to, b] = keys[at]!;
        const w = smooth((position - from) / (to - from));
        return [...a.map((x, i) => x + (b[i]! - x) * w), ...reference.slice(5)];
      };
    }
    const guideAt: ReturnType<typeof prepareGuide> = prepareGuide(input.peak);
    const sampledGuides: number[][] = [];
    function build(knots: number, samples?: Curve): Curve | undefined {
      const peak: number = input.peak;
      const times = Array.from(
        { length: knots + 1 },
        (_, i) => (peak * i) / knots,
      ).concat(
        Array.from(
          { length: knots },
          (_, i) => peak + ((1 - peak) * (i + 1)) / knots,
        ),
      );
      const values = [entry];
      let previousReference = entry;
      for (let k: number = 1; k < times.length - 1; ++k) {
        const u: number = times[k]!;
        // Both phases use the same normalized grid. Doubling the interval
        // count puts the exact samples at the even knots, including the apex.
        if (samples !== undefined && k % 2 === 0) {
          values.push(samples(u));
          previousReference = sampledGuides[k / 2]!;
          continue;
        }
        const reference: IShape = input.reference(u);
        const ref: number[] = guideAt(u, coordinates(reference));
        if (knots === SAMPLE_INTERVALS) sampledGuides[k] = ref;
        const wanted =
          u <= peak
            ? start + (apex - start) * smooth(u / peak)
            : apex + (closed - apex) * smooth((u - peak) / (1 - peak));
        const readAt = read(input.wrist(u), reference);
        const predict = values
          .at(-1)!
          .map((x, i) => x + 0.55 * (ref[i]! - previousReference[i]!));
        const finish = smooth((u - 0.9) / 0.1);
        const guide = predict.map(
          (x, i) => x * (1 - finish) + end[i]! * finish,
        );
        const pad = CONTACT_MARGIN * Math.min(1, (1 - u) / 0.035);
        const lower = [pad, pad, -0.00025, -0.00025, -0.00025];
        let candidate = pickUpDigitProjection(
          readAt,
          wanted,
          lower,
          guide,
          limits,
          samples === undefined
            ? undefined
            : { angles: samples(u), tolerance: FIT },
        );
        for (const alternative of [
          values.at(-1)!,
          ref,
          end,
          [-25, 20, -8.5, 0, -5, ...ref.slice(5)],
        ]) {
          if (candidate.error <= FIT) break;
          const fit = pickUpDigitProjection(
            readAt,
            wanted,
            lower,
            alternative,
            limits,
          );
          if (fit.error < candidate.error) candidate = fit;
        }
        if (candidate.error > FIT) return undefined;
        values.push(candidate.angles);
        previousReference = ref;
      }
      return interpolate(times, [...values, end]);
    }
    function evaluate(curve: Curve, peak: number) {
      return assess((u) => input.display(u, (t) => shape(curve(t))), peak);
    }
    // As in ozz-animation 744eb9d99f60, offline/decimate.h, test the
    // interpolation at every omitted key. Here the error metric is the
    // actual aperture and clearance at that wrist.
    // Keep the table local to this approach and its collider. A different
    // continuation or a refused display must retain the original dense fit.
    const samples: Curve | undefined = build(SAMPLE_INTERVALS);
    if (samples !== undefined) {
      const filled: Curve | undefined = build(KNOTS, samples);
      if (filled !== undefined && accepted(evaluate(filled, input.peak)))
        return (u: number): IShape => shape(filled(u));
    }
    const first = build(KNOTS);
    const check = first === undefined ? undefined : evaluate(first, input.peak);
    if (first !== undefined && check !== undefined && accepted(check))
      return (u) => shape(first(u));
    // Refine interpolation when the display misses clearance or aperture at
    // its inflection points.
    const refined = build(Math.ceil(1.5 * KNOTS));
    return refined !== undefined && accepted(evaluate(refined, input.peak))
      ? (u) => shape(refined(u))
      : undefined;
  }
  return {
    close,
    prepareFloor,
    aperture,
    trajectory,
    verifies: (display, peak) => accepted(assess(display, peak)),
  };
}

/** Bind thumb and index to one admitted pickup. */
interface IPickUpDigitModel {
  prepareFloor(
    closed: IShape,
    floor: number,
  ): (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => boolean;
  aperture(joints: IShape): number;
  close(
    wrist: IAutoMovieMotionHumanHand.IWrist,
    closed: IShape,
    apex: number,
    floor?: number,
  ): IShape | undefined;
  trajectory(input: IPickUpDigitTrajectory): FingerReader | undefined;
  verifies(display: (ratio: number) => Layer, peak: number): boolean;
}

/** Keep the wrist and displayed geometry on the same authored clock. */
interface IPickUpDigitTrajectory {
  wrist(ratio: number): IAutoMovieMotionHumanHand.IWrist;
  display(ratio: number, digits: FingerReader): Layer;
  reference: FingerReader;
  opening: number;
  closed: IShape;
  apex: number;
  peak: number;
}

// Bisect each of the 14 normalized intervals on either side of the peak
// to cover all 28 checks per phase on the original admission grid.
const SAMPLE_INTERVALS: number = 14;
const KNOTS: number = 2 * SAMPLE_INTERVALS;
const GAP = 0.001;
const TOUCH = 0.002;
const CONTACT_MARGIN = 0.0015;
const FIT = 0.0005;
const END_OPENING = 0.0035;
const PEAK_MIN = 0.6;

const PEAK_MAX = 0.7;
/**
 * How far the planned peak's opening may fall short of the start's or the
 * closure's before the aperture reads as re-opening, metres: a millimetre,
 * below what the camera reads of a hand's opening.
 */
const REOPENING = 0.001;
function smooth(ratio: number): number {
  const u = Math.max(0, Math.min(1, ratio));
  return u * u * (3 - 2 * u);
}
function interpolate(
  times: readonly number[],
  samples: readonly number[][],
): Curve {
  const slopes = samples.map((values, i) =>
    values.map((_, j) => {
      if (i === 0 || i === times.length - 1) return 0;
      const a =
        (values[j]! - samples[i - 1]![j]!) / (times[i]! - times[i - 1]!);
      const b =
        (samples[i + 1]![j]! - values[j]!) / (times[i + 1]! - times[i]!);
      return a * b > 0 ? (2 * a * b) / (a + b) : 0;
    }),
  );
  const segmentAt: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      times.length,
      (index: number): number => times[index]!,
      "next",
    );
  return (ratio: number): number[] => {
    if (ratio <= 0) return samples[0]!;
    if (ratio >= 1) return samples.at(-1)!;
    const lo = segmentAt(ratio);
    const hi = lo + 1;
    const span = times[hi]! - times[lo]!;
    const u = (ratio - times[lo]!) / span;
    const v = u * u;
    const w = v * u;
    return samples[lo]!.map(
      (value, j) =>
        (1 - 3 * v + 2 * w) * value +
        (u - 2 * v + w) * span * slopes[lo]![j]! +
        (3 * v - 2 * w) * samples[hi]![j]! +
        (w - v) * span * slopes[hi]![j]!,
    );
  };
}
function separation(
  a: readonly ICapsuleCore[],
  b: readonly ICapsuleCore[],
): number {
  let least = Infinity;
  for (const [p, q, first] of a)
    for (const [x, y, second] of b)
      least = Math.min(
        least,
        AutoMovieCoreMath.closestPointsBetweenSegments(p, q, x, y).distance -
          first -
          second,
      );
  return least;
}
type IShape = IAutoMovieMotionHumanPosture["joints"];
type FingerReader = (ratio: number) => IShape;

type Capsule = IAutoMoviePhysicalShapeCapsule;

type Curve = (ratio: number) => number[];

type Layer = IAutoMovieResolvedBones;

type ICapsuleCore = [IAutoMovieVector3, IAutoMovieVector3, number];

interface IPreparePickUpDigitTrajectoryAssessResult {
  peak: number;
  passes: boolean;
}
