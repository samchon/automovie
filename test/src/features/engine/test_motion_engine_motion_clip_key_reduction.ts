import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionClip,
  AutoMovieEngineMotionRootNodeId,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionKeyTolerance,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/** Rounding of the test's own angle and distance arithmetic. */
const ROUNDING: number = 1e-9;

/** Hips at 1 m with a spine 0.5 m above. */
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    {
      bone: "hips",
      parent: null,
      rest: {
        translation: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
    {
      bone: "spine",
      parent: "hips",
      rest: {
        translation: { x: 0, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
  ],
};

/** One keyframe of the spine and the root. */
function key(
  time: number,
  spine: Omit<IAutoMovieJointPose, "bone">,
  root: IAutoMovieVector3,
  easing: IAutoMovieKeyframe["easing"],
): IAutoMovieKeyframe {
  return {
    time,
    pose: {
      skeleton: SKELETON.id,
      root: {
        translation: root,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [{ bone: "spine", ...spine }],
    },
    expression: null,
    easing,
    bezier: null,
  };
}

/** A motion from its keyframes. */
function motion(id: string, keyframes: IAutoMovieKeyframe[]): IAutoMovieMotion {
  return { id, skeleton: SKELETON.id, duration: 1, loop: false, keyframes };
}

/**
 * A spine that swings out about three clinical axes at once and back at
 * constant clinical rates, which is a curved path among rotations, with a
 * branch keyframe at 0.3 s, off the 24 Hz grid, and a root that travels along X
 * and turns through Z there.
 */
const CURVE: IAutoMovieMotion = motion("curve", [
  key(
    0,
    { flexion: 0, abduction: 0, twist: 0 },
    { x: 0, y: 0, z: 0 },
    "linear",
  ),
  key(
    0.3,
    { flexion: 60, abduction: 30, twist: 40 },
    { x: 0.5, y: 0, z: 0.2 },
    "linear",
  ),
  key(
    1,
    { flexion: 0, abduction: 0, twist: 0 },
    { x: 1, y: 0, z: 0 },
    "linear",
  ),
]);

/** A held pose. */
const HOLD: IAutoMovieMotion = motion("hold", [
  key(
    0,
    { flexion: 20, abduction: 5, twist: 0 },
    { x: 0.2, y: 0, z: 0 },
    "linear",
  ),
  key(
    1,
    { flexion: 20, abduction: 5, twist: 0 },
    { x: 0.2, y: 0, z: 0 },
    "linear",
  ),
]);

/** The uniform 24 Hz bake grid of a one-second clip. */
const BAKE: number[] = AutoMovieEngineMotionSampling.sampleTimes(1, 24);

/** The reference grid of a reduced bake of CURVE: the bake grid plus 0.3 s. */
const REFERENCE: number[] = [...BAKE, 0.3].sort(
  (left: number, right: number): number => left - right,
);

/** Bake a motion with an optional bound. */
function bake(
  source: IAutoMovieMotion,
  tolerance?: IAutoMovieMotionKeyTolerance,
): IAutoMovieClip {
  return AutoMovieEngineMotionClip.motionToClip({
    motion: source,
    skeleton: SKELETON,
    ...(tolerance === undefined ? {} : { tolerance }),
  }).clip;
}

/** One track of a baked clip. */
function track(
  clip: IAutoMovieClip,
  node: string,
  path: "rotation" | "translation",
): IAutoMovieTrack {
  return clip.tracks.find(
    (entry: IAutoMovieTrack): boolean =>
      entry.channel.kind === "node" &&
      entry.channel.node === node &&
      entry.channel.path === path,
  )!;
}

/** A sampled channel of a clip as playback reads it. */
function played(
  clip: IAutoMovieClip,
  time: number,
  node: string,
  path: "rotation" | "translation",
): number[] {
  for (const sampled of AutoMovieEngineSequence.sampleClip(clip, time).values())
    if (
      sampled.channel.kind === "node" &&
      sampled.channel.node === node &&
      sampled.channel.path === path
    )
      return sampled.value;
  throw new Error(`no ${node} ${path} channel`);
}

/** The shortest angle between two rotations, degrees, accurate near zero. */
function degrees(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  // a * conjugate(b): its vector part's length and its scalar give the half
  // angle without the cancellation an arccosine of the dot product has.
  const w: number = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
  const x: number = -a.w * b.x + a.x * b.w - a.y * b.z + a.z * b.y;
  const y: number = -a.w * b.y + a.y * b.w - a.z * b.x + a.x * b.z;
  const z: number = -a.w * b.z + a.z * b.w - a.x * b.y + a.y * b.x;
  return (2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) * 180) / Math.PI;
}

/** XYZW numbers as a quaternion. */
function quaternion(values: readonly number[]): IAutoMovieQuaternion {
  return { x: values[0]!, y: values[1]!, z: values[2]!, w: values[3]! };
}

/** The clinical source at a time: the spine's local rotation and the root. */
function reference(time: number): {
  spine: IAutoMovieQuaternion;
  root: IAutoMovieVector3;
} {
  const pose: IAutoMoviePose = AutoMovieEngineMotionSampling.samplePose(
    CURVE,
    time,
  );
  const spine: IAutoMovieResolvedBone = AutoMovieEngineKinematics.resolvePose(
    pose,
    SKELETON,
  ).find((frame: IAutoMovieResolvedBone): boolean => frame.bone === "spine")!;
  return { spine: spine.localRotation, root: pose.root!.translation };
}

/** Whether a reduced CURVE bake plays within its bound at every grid sample. */
function within(
  clip: IAutoMovieClip,
  tolerance: IAutoMovieMotionKeyTolerance,
): boolean {
  return REFERENCE.every((time: number): boolean => {
    const expected: { spine: IAutoMovieQuaternion; root: IAutoMovieVector3 } =
      reference(time);
    const root: number[] = played(
      clip,
      time,
      AutoMovieEngineMotionRootNodeId,
      "translation",
    );
    return (
      degrees(
        quaternion(played(clip, time, "spine", "rotation")),
        expected.spine,
      ) <=
        tolerance.rotation + ROUNDING &&
      Math.hypot(
        root[0]! - expected.root.x,
        root[1]! - expected.root.y,
        root[2]! - expected.root.z,
      ) <=
        tolerance.translation + ROUNDING
    );
  });
}

/** Whether every track keeps the ends and the branch keyframe. */
function branched(clip: IAutoMovieClip): boolean {
  return clip.tracks.every((entry: IAutoMovieTrack): boolean =>
    [0, 0.3, 1].every((time: number): boolean => entry.times.includes(time)),
  );
}

/**
 * The largest angle, degrees, by which an interior grid sample of the spine
 * other than the branch leaves the slerp of its two neighbours: what a test of
 * neighbouring keys alone would compare inside one branch segment.
 */
function neighbourDeviation(): number {
  const spine: IAutoMovieQuaternion[] = REFERENCE.map(
    (time: number): IAutoMovieQuaternion => reference(time).spine,
  );
  let largest: number = 0;
  for (let index: number = 1; index + 1 < REFERENCE.length; ++index) {
    if (REFERENCE[index] === 0.3) continue;
    const left: number = REFERENCE[index - 1]!;
    const u: number =
      (REFERENCE[index]! - left) / (REFERENCE[index + 1]! - left);
    largest = Math.max(
      largest,
      degrees(
        AutoMovieEngineQuaternion.slerp(
          spine[index - 1]!,
          spine[index + 1]!,
          u,
        ),
        spine[index]!,
      ),
    );
  }
  return largest;
}

/**
 * `motionToClip` with a tolerance keeps per track only the bake samples its
 * playback needs to stay within the bound of the clinical source at every grid
 * sample, always with the ends and the motion's keyframe times; without one it
 * bakes every sample as before.
 *
 * Scenarios:
 *
 * 1. Without a tolerance every track keeps the uniform 24 Hz grid and no keyframe
 *    time is added.
 * 2. A held pose under a tolerance keeps only the two end keys.
 * 3. The curved motion under a 1 degree and 1 mm bound keeps the ends and the 0.3
 *    s branch keyframe, fewer keys than the grid, and plays within the bound at
 *    every grid sample.
 * 4. Each interior 24 Hz sample is within that bound of its neighbours' slerp, so
 *    a neighbour test would keep only the branch knots, yet the global
 *    selection keeps more spine keys because the chord between branch knots
 *    leaves the bound.
 * 5. A tighter 0.05 degree and 0.1 mm bound keeps at least as many keys on every
 *    track and holds as well.
 */
export function test_motion_engine_motion_clip_key_reduction(): void {
  const uniform: IAutoMovieClip = bake(CURVE);
  TestValidator.equals(
    "without a tolerance every track keeps the uniform grid",
    uniform.tracks.map((entry: IAutoMovieTrack): number[] => entry.times),
    uniform.tracks.map((): number[] => BAKE),
  );

  const tight: IAutoMovieMotionKeyTolerance = {
    rotation: 1,
    translation: 1e-3,
  };
  TestValidator.equals(
    "a held pose keeps only its ends",
    bake(HOLD, tight).tracks.map(
      (entry: IAutoMovieTrack): number[] => entry.times,
    ),
    bake(HOLD, tight).tracks.map((): number[] => [0, 1]),
  );

  const reduced: IAutoMovieClip = bake(CURVE, tight);
  TestValidator.predicate(
    "a curved motion keeps its ends and branch keyframe",
    branched(reduced),
  );
  TestValidator.predicate(
    "a curved motion keeps fewer keys than its grid",
    reduced.tracks.every(
      (entry: IAutoMovieTrack): boolean =>
        entry.times.length < REFERENCE.length,
    ),
  );
  TestValidator.predicate(
    "a curved motion plays within its bound at every grid sample",
    within(reduced, tight),
  );
  TestValidator.predicate(
    "the global bound keeps keys a neighbour test would remove",
    neighbourDeviation() <= tight.rotation &&
      track(reduced, "spine", "rotation").times.length > 3,
  );

  const tighter: IAutoMovieMotionKeyTolerance = {
    rotation: 0.05,
    translation: 1e-4,
  };
  const finer: IAutoMovieClip = bake(CURVE, tighter);
  TestValidator.predicate(
    "a tighter bound keeps at least as many keys and holds",
    finer.tracks.every(
      (entry: IAutoMovieTrack, index: number): boolean =>
        entry.times.length >= reduced.tracks[index]!.times.length,
    ) && within(finer, tighter),
  );
}
