import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangle } from "../../audit/internal/AutoMovieMotionHumanAuditTangle";
import { AutoMovieMotionHumanArmCourse } from "../../compose/internal/AutoMovieMotionHumanArmCourse";
import { motionClock } from "../../compose/internal/motionClock";
import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * A detached set shot's finish between its placed endpoint arms. Validate the
 * candidate against the original material sites, wrist travel and active body
 * clearance at no more than a half arm-course waypoint step. Retain the admitted
 * source when those sites move or the candidate exceeds its bounds.
 *
 * This is a compensation awaiting a measurement. Between `strokeEnd` and
 * `relax` the trunk, the look and the placed sites are constant. On an
 * admitted course (`AutoMovieMotionHumanArmCourse.course`) each hold frame
 * continues the previous swivel at the same goal, so the arms hold exactly
 * and this candidate equals the source. The candidate can only differ when
 * `HumanArmTrajectory.admitted` rejects the course and the optimiser's
 * waypoint solution is played, which need not keep a constant site between
 * waypoints. The suspected cause is that rejection for the receiver's
 * two-hand overhead shot. To decide it, record the admission result for that
 * arm group and sample the palm-to-site distance and the head clearance of
 * the played arms over [`strokeEnd`, `relax`] at 120 Hz. If the course is
 * admitted, delete this pass. If it is rejected, find which bound rejects it
 * and fix that bound or the optimiser's hold constraint, then delete this
 * pass.
 */
export function ballCourtShotFinish(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  clock: IAutoMovieMotionClock,
  site: SiteReader,
): IAutoMovieMotionHumanActionPlan["posture"] {
  const from: number = clock.at("strokeEnd");
  const to: number = clock.at("relax");
  if (clock.at("stroke") >= from || from >= to) return posture;
  const progress: (seconds: number) => number = motionClock.prepare(
    clock,
    "strokeEnd",
    "relax",
  ).linear;
  // Admission reads whole poses, so it runs once on the first finish read.
  let finish: Ends | null | undefined;
  return (
    seconds: number,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
  ): IAutoMovieMotionHumanPosture => {
    const actual: IAutoMovieMotionHumanPosture = posture(
      seconds,
      channels,
      resolution,
      projection,
    );
    if (seconds <= from || seconds >= to) return actual;
    if (finish === undefined)
      finish = admitted(body, posture, from, to, site, progress);
    return finish === null
      ? actual
      : placed(actual, finish, progress(seconds), channels);
  };
}

function admitted(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  from: number,
  to: number,
  site: SiteReader,
  progress: (seconds: number) => number,
): Ends | null {
  const first: IAutoMovieMotionHumanPosture = posture(from);
  const last: IAutoMovieMotionHumanPosture = posture(to);
  if (
    ARMS.some(
      (bone: Arm): boolean =>
        first.joints[bone] === undefined || last.joints[bone] === undefined,
    )
  )
    return null;
  const endpoints: Ends = [capture(first), capture(last)];
  const sites: ReturnType<SiteReader>[] = SIDES.map(
    (side: AutoMovieHumanSide): ReturnType<SiteReader> =>
      site(side, first, from),
  );
  const base: Bones = poseBones(body, resolveHumanPosture(body, first));
  const references: IAutoMovieQuaternion[] = SIDES.map(
    (side: AutoMovieHumanSide): IAutoMovieQuaternion =>
      base.get(`${side}Hand`)!.worldRotation,
  );
  const old: IEnvelope[] = SIDES.map(
    (): IEnvelope => ({ point: 0, turn: 0, step: 0 }),
  );
  const next: IEnvelope[] = SIDES.map(
    (): IEnvelope => ({ point: 0, turn: 0, step: 0 }),
  );
  const steps: number = Math.ceil(
    (2 * (to - from)) / AutoMovieMotionHumanArmCourse.STEP,
  );
  let previous: Bones = base;
  let previousFinish: Bones = base;
  for (let k: number = 0; k <= steps; ++k) {
    const seconds: number = from + ((to - from) * k) / steps;
    const source: IAutoMovieMotionHumanPosture =
      k === 0 ? first : k === steps ? last : posture(seconds);
    const goals: ReturnType<SiteReader>[] = SIDES.map(
      (side: AutoMovieHumanSide): ReturnType<SiteReader> =>
        site(side, source, seconds),
    );
    if (
      goals.some(
        ({ point, facing }: ReturnType<SiteReader>, i: number): boolean =>
          AutoMovieEngineVector3.distance(point, sites[i]!.point) > 1e-9 ||
          AutoMovieEngineVector3.distance(facing, sites[i]!.facing) > 1e-9,
      )
    )
      return null;
    const native: Bones =
      k === 0 ? base : poseBones(body, resolveHumanPosture(body, source));
    let candidate: Bones;
    try {
      candidate =
        k === 0 || k === steps
          ? native
          : poseBones(
              body,
              resolveHumanPosture(
                body,
                placed(source, endpoints, progress(seconds)),
              ),
            );
    } catch (error) {
      if (error instanceof AutoMovieMotionHumanRefusal) return null;
      throw error;
    }
    if (
      AutoMovieMotionHumanAuditTangle.pose(body, candidate).some(
        ({ depth }: { depth: number }): boolean =>
          depth > AutoMovieMotionHumanAuditTangle.BUILT,
      )
    )
      return null;
    SIDES.forEach((side: AutoMovieHumanSide, i: number): void => {
      observe(
        body,
        side,
        goals[i]!.point,
        references[i]!,
        old[i]!,
        native,
        previous,
      );
      observe(
        body,
        side,
        goals[i]!.point,
        references[i]!,
        next[i]!,
        candidate,
        previousFinish,
      );
    });
    previous = native;
    previousFinish = candidate;
  }
  return next.every(
    (candidate: IEnvelope, i: number): boolean =>
      candidate.point <= old[i]!.point &&
      candidate.turn <= old[i]!.turn &&
      candidate.step <= old[i]!.step,
  )
    ? endpoints
    : null;
}

/*
 * Widen one side's envelope by the palm's distance from its goal, the wrist's
 * turn from the first finish frame and the wrist's travel since the preceding
 * sample.
 */
function observe(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  goal: IAutoMovieVector3,
  reference: IAutoMovieQuaternion,
  bounds: IEnvelope,
  current: Bones,
  preceding: Bones,
): void {
  const bone: AutoMovieHumanoidBone = `${side}Hand`;
  const wrist: IAutoMovieResolvedBone = current.get(bone)!;
  const palm: IAutoMovieVector3 = HumanHand.frame(
    body,
    current,
    side,
    "palm",
    "flat",
  ).point;
  bounds.point = Math.max(
    bounds.point,
    AutoMovieEngineVector3.distance(palm, goal),
  );
  bounds.turn = Math.max(bounds.turn, turn(reference, wrist.worldRotation));
  bounds.step = Math.max(
    bounds.step,
    AutoMovieEngineVector3.distance(
      wrist.worldPosition,
      preceding.get(bone)!.worldPosition,
    ),
  );
}

function capture(
  state: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    ARMS.map((bone: Arm): [Arm, readonly [number, number, number]] => {
      const [x, y, z]: readonly [number, number, number] = state.joints[bone]!;
      return [bone, [x, y, z]];
    }),
  );
}

function placed(
  source: IAutoMovieMotionHumanPosture,
  endpoints: Ends,
  u: number,
  channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
): IAutoMovieMotionHumanPosture {
  const share: number = u * u * (3 - 2 * u);
  let joints: IAutoMovieMotionHumanPosture["joints"] | undefined;
  for (const bone of ARMS) {
    if (
      source.joints[bone] === undefined ||
      (channels !== undefined && !motionHumanChannel.covers(channels, bone))
    )
      continue;
    const a: readonly [number, number, number] = endpoints[0][bone]!;
    const b: readonly [number, number, number] = endpoints[1][bone]!;
    (joints ??= { ...source.joints })[bone] = [
      arc(a[0], b[0], share),
      arc(a[1], b[1], share),
      arc(a[2], b[2], share),
    ];
  }
  return joints === undefined ? source : { ...source, joints };
}

function arc(a: number, b: number, share: number): number {
  return a + AutoMovieEngineMath.wrapDegrees(b - a) * share;
}

function turn(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return (
    1 - Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w))
  );
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const ARMS = [
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
] as const;

type Arm = (typeof ARMS)[number];
type Bones = ReturnType<typeof poseBones>;
type SiteReader = (
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]>;
type Ends = readonly [
  IAutoMovieMotionHumanPosture["joints"],
  IAutoMovieMotionHumanPosture["joints"],
];

interface IEnvelope {
  point: number;
  turn: number;
  step: number;
}
