import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareStandStance } from "../../compose/locomotion/prepareStandStance";
import { AutoMovieMotionHumanAuditTangle } from "../../audit/internal/AutoMovieMotionHumanAuditTangle";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmClearance } from "./HumanArmClearance";
import { preparePoseBones } from "./preparePoseBones";
import type { IPrepareHumanArmRoomRead } from "./IPrepareHumanArmRoomRead";
import { prepareHumanArmRoom } from "./prepareHumanArmRoom";
import { prepareHumanSampledTrajectory } from "./prepareHumanSampledTrajectory";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { AutoMovieMotionHumanAuditLimits } from "../../audit/internal/AutoMovieMotionHumanAuditLimits";
import { prepareHumanColliderPlacement } from "./prepareHumanColliderPlacement";
import type { HumanArmSwingAngles } from "./HumanArmSwingAngles";
import type { HumanArmSwingEntered } from "./HumanArmSwingEntered";
import { prepareHumanArmOvershoot } from "./prepareHumanArmOvershoot";

/*
 * A posture whose arms, written by joint angles with no hand goal (a gait's
 * swing), are kept clear of the body: a swinging arm passing the thigh is let
 * out at the shoulder, so each named arm takes the least added abduction, up to
 * `SPAN`, at which each reading of its room is within that reading in the quiet
 * stance, found by bisection to the body's precision (`precision`); an arm that
 * swings no deeper than it hangs is left as written.
 * Parameter body: The body.
 * Parameter sides: The arms to keep clear.
 * Parameter entered: Each arm's room as it entered the action, where it entered
 * lying deeper than in the quiet stance (a hand left on a thigh by the action
 * before); the stance's alone when absent.
 * Returns: The reader of the posture with the arms' upper arm joints let out, at
 * the posture, the arms' joints set and their goals absent, the cold resolve of
 * this very posture, when its caller already holds it (`resolveHumanPosture` or
 * `fit` of its assembly), the posture resolved there when absent, and an
 * abduction bracket of the current time.
 */
export function prepareHumanArmSwing(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  entered?: HumanArmSwingEntered,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolved?: IAutoMoviePose,
  hinted?: HumanArmSwingAngles,
) => IAutoMovieMotionHumanPosture {
  return prepareHumanArmSwingEntry(body, sides).bind(entered);
}

/* The body and its quiet clearance, with either a held or a borrowed entry. */
export function prepareHumanArmSwingEntry(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): IPreparedSwingEntry {
  const cleared: IPreparedSwingClearance = prepareCleared(body, sides);
  return {
    bind(entered?: HumanArmSwingEntered): IPreparedSwing {
      const baseline = cleared.baseline(entered);
      return (posture, resolved, hinted) =>
        cleared.write(posture, resolved, undefined, hinted, baseline);
    },
    read(posture, entered): IAutoMovieMotionHumanPosture {
      return cleared.write(posture, undefined, undefined, undefined, undefined, entered);
    },
  };
}

/*
 * Sample the expensive search over a fixed ground phase. Playback uses the
 * sampled curve as a bracket hint and verifies the current shape's actual
 * clearance before relying on it.
 */
export function prepareSwingHumanArmTrajectory(
  body: IAutoMovieMotionHumanBody,
  start: number,
  end: number,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  sides: readonly AutoMovieHumanSide[],
): (t: number) => HumanArmSwingAngles {
  const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    body,
    sides,
  );
  const read: (t: number) => number[] = prepareHumanSampledTrajectory({
    start,
    end,
    sample: (t: number): number[] => {
      const raw: IAutoMovieMotionHumanPosture = posture(t);
      const clear: IAutoMovieMotionHumanPosture = swing(raw);
      return [
        abduction(clear.joints.leftUpperArm) -
          abduction(raw.joints.leftUpperArm),
        abduction(clear.joints.rightUpperArm) -
          abduction(raw.joints.rightUpperArm),
      ];
    },
    tolerance: { kind: "absolute", absolute: humanArmSwingPrecision(body) },
    step: 1 / 30,
  });
  return (t: number): HumanArmSwingAngles => {
    const [left, right]: number[] = read(t);
    return { left: left!, right: right! };
  };
}

/*
 * An upper arm's abduction, degrees; 0 where the posture sets none.
 */
function abduction(
  upper: readonly [number, number, number] | undefined,
): number {
  return upper?.[1] ?? 0;
}

/*
 * The most abduction a swing is let out by, degrees (provisional: beyond it
 * the arm is no longer the gait's).
 */
export const HUMAN_ARM_SWING_SPAN: number = 40;

/*
 * The room over its baseline a clearing leaves, degrees (provisional: a
 * twentieth of a degree, a quarter of a millimetre at the elbow).
 */
export const HUMAN_ARM_SWING_TOLERANCE: number = 0.05;

/*
 * The phases of a stride at which a take's carriage is read, a stride being
 * periodic in them (provisional: a twelfth of a stride, a few hundredths of a
 * second).
 */
export const HUMAN_ARM_SWING_PHASES: number = 12;

/*
 * The precision of a swing's added abduction for a body, degrees, derived
 * from the motion audit's continuity limit.
 *
 * - The tolerance is the audit's jump
 *   (`AutoMovieMotionHumanAuditLimits.jump`), 5 mm, in metres: the largest
 *   displacement of a joint centre between two readings that the audit does
 *   not call a jump.
 * - The lever is the arm from the shoulder to the fingertips, the upper arm,
 *   forearm and hand (`IHumanBody.measure`), in metres: the farthest any
 *   point of the arm lies from the joint the abduction turns.
 * - A turn of the shoulder by an angle in radians moves a point at that lever
 *   along an arc of lever times angle, and its chord is no longer, so the
 *   precision is the jump over the lever, radians, times 180 / pi.
 *
 * An abduction found to it therefore moves no point of the arm by more than
 * the audit's jump, and two carriages that differ by it cannot read as one:
 * about 0.38 degrees on the average man, where the search from `SPAN` takes
 * seven halvings.
 * Parameter body: The body.
 * Returns: Degrees.
 */
export function humanArmSwingPrecision(body: IAutoMovieMotionHumanBody): number {
  const lever: number =
    body.measure.upperArm + body.measure.forearm + body.measure.hand;
  return (AutoMovieMotionHumanAuditLimits.jump / lever) * (180 / Math.PI);
}

/*
 * The carriage of a gait's swinging arms: for each named arm, the one
 * abduction a take adds to what the gait writes, the least that keeps the arm
 * clear (as `of` clears one posture) in every posture of the take, read once
 * at `PHASES` phases of one full stride and held through it. People walk with
 * the arms carried a little out from the body, the hands passing the thighs
 * (the shoulder ranges about 20 degrees in abduction and adduction over a
 * stride, Kang et al. 2023, Clinical Shoulder and Elbow; a carriage of a few
 * degrees over a gait's written abduction stays inside it; provisional), and
 * the carriage of one take does not change from step to step; a clearance
 * searched afresh in every frame would follow every hundredth of a degree of
 * a fingertip grazing a thigh along the swing, where abduction barely moves
 * it off.
 * Parameter body: The body.
 * Parameter sides: The arms carried.
 * Parameter projection: Optional genuine ROM projector borrowed only for this
 * operation.
 * Parameter clearance: The occurrence's cap on added abduction, degrees.
 * Returns: The reader of the degrees of abduction per arm, at the instants read,
 * the phases of one of the take's full strides, and the take's complete posture
 * before carriage, optionally borrowing the current FK3/ROM4 operation
 * metadata.
 */
export function prepareHumanArmCarriage(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  projection?: IAutoMovieMotionHumanPosture.Projection,
  clearance?: IAutoMovieMotionHumanDefault.INumbered,
): (
  times: readonly number[],
  posture: IAutoMovieMotionHumanActionPlan.Read,
) => Record<AutoMovieHumanSide, number> {
  const project: IAutoMovieMotionHumanPosture.Projection =
    projection ?? body.projection;
  const cap: number = clearance?.value ?? HUMAN_ARM_SWING_SPAN;
  const authored: boolean = clearance?.use.overridden ?? false;
  if (authored)
    AutoMovieMotionHumanRefusal.Bound.least(
      "clearance.armSwing",
      cap,
      0,
      "degrees",
    );
  const { write: cleared }: IPreparedSwingClearance = prepareCleared(
    body,
    sides,
    cap,
  );
  const left: boolean = sides.some(
    (side: AutoMovieHumanSide): boolean => side === "left",
  );
  const right: boolean = sides.some(
    (side: AutoMovieHumanSide): boolean => side === "right",
  );
  return (
    times: readonly number[],
    posture: IAutoMovieMotionHumanActionPlan.Read,
  ): Record<AutoMovieHumanSide, number> =>
    times.reduce<Record<AutoMovieHumanSide, number>>(
      (
        most: Record<AutoMovieHumanSide, number>,
        t: number,
      ): Record<AutoMovieHumanSide, number> => {
        const at: IAutoMovieMotionHumanPosture = posture(t, project);
        const raw: IAutoMovieMotionHumanPosture["joints"] = at.joints;
        const clear: IAutoMovieMotionHumanPosture["joints"] = cleared(
          at,
          undefined,
          most,
          undefined,
          undefined,
          undefined,
          authored ? t : undefined,
        ).joints;
        return {
          left: left
            ? Math.max(
                most.left,
                abduction(clear.leftUpperArm) - abduction(raw.leftUpperArm),
              )
            : most.left,
          right: right
            ? Math.max(
                most.right,
                abduction(clear.rightUpperArm) - abduction(raw.rightUpperArm),
              )
            : most.right,
        };
      },
      { left: 0, right: 0 },
    );
}

/*
 * A posture with its arms carried: each named arm without a hand goal has its
 * upper arm's abduction raised by its carriage.
 * Parameter carried: Degrees of abduction per arm (`prepareHumanArmCarriage`).
 * Returns: The reader of the posture with the arms carried, at the posture.
 */
export function prepareCarryHumanArmSwing(
  carried: Readonly<Record<AutoMovieHumanSide, number>>,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const { left, right }: Readonly<Record<AutoMovieHumanSide, number>> = carried;
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const { leftUpperArm, rightUpperArm }: IAutoMovieMotionHumanPosture["joints"] =
      posture.joints;
    return {
      ...posture,
      joints: {
        ...posture.joints,
        ...(posture.limbs.leftArm !== undefined || leftUpperArm === undefined
          ? {}
          : {
              leftUpperArm: [
                leftUpperArm[0],
                leftUpperArm[1] + left,
                leftUpperArm[2],
              ],
            }),
        ...(posture.limbs.rightArm !== undefined || rightUpperArm === undefined
          ? {}
          : {
              rightUpperArm: [
                rightUpperArm[0],
                rightUpperArm[1] + right,
                rightUpperArm[2],
              ],
            }),
      },
    };
  };
}

/*
 * The exact pose search, or a final-arm certificate in a stride-maximum
 * reduction.
 */
function prepareCleared(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  cap: number = HUMAN_ARM_SWING_SPAN,
): IPreparedSwingClearance {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const standingBones: IAutoMovieResolvedBones = posing(
    resolve(
      prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, body.relaxed),
    ).pose,
  );
  const standing: IPrepareHumanArmRoomRead = {
    bones: standingBones,
    placed: placement(standingBones),
  };
  const precision: number = humanArmSwingPrecision(body);
  // A half turn spans the possible abduction from a hanging arm.
  const limit: number = Math.min(cap, 180);
  const arms: readonly ISwungArm[] = sides.map(
    (side: AutoMovieHumanSide): ISwungArm => {
      const left: boolean = side === "left";
      const quiet: IAutoMovieMotionHumanArmClearance.IBaseline = stance(
        body,
        side,
        standing,
      );
      return {
        left,
        upper: left ? "leftUpperArm" : "rightUpperArm",
        quiet,
        read: prepareReadArm(side),
        posed: HumanArmClearance.preparePosed(side),
        roomed: prepareHumanArmRoom(body, side),
      };
    },
  );
  return {
    baseline: (entered) => arms.map((arm): Baseline => deeper(arm, entered)),
    write,
  };

  function write(
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMoviePose,
    maxima?: Readonly<Record<AutoMovieHumanSide, number>>,
    hinted?: HumanArmSwingAngles,
    held?: readonly Baseline[],
    entered?: HumanArmSwingEntered,
    at?: number,
  ): IAutoMovieMotionHumanPosture {
    let pose: IAutoMoviePose = resolved ?? resolve(posture).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (let index: number = 0; index < arms.length; index++) {
      const side: ISwungArm = arms[index]!;
      const { left, upper, read, posed, roomed }: ISwungArm = side;
      if ((left ? posture.limbs.leftArm : posture.limbs.rightArm) !== undefined)
        continue;
      const arm: IAutoMovieMotionHumanArmClearance.IArm = read(pose);
      // A later arm measures its room against the earlier arm's exact pose.
      // Only the last arm can discard a phase that cannot raise its running maximum.
      const maximum: number | undefined =
        index + 1 === arms.length
          ? left
            ? maxima?.left
            : maxima?.right
          : undefined;
      const original: number = abduction(posture.joints[upper]);
      const span: number =
        at === undefined
          ? limit
          : Math.max(
              0,
              Math.min(
                limit,
                (body.projection.values(
                  upper,
                  arm.upper[0],
                  arm.upper[1] + limit,
                  arm.upper[2],
                ).abduction ?? 0) - arm.upper[1],
              ),
            );
      function wins(added: number): boolean {
        return (
          maximum === undefined || arm.upper[1] + added - original > maximum
        );
      }
      const canWin: boolean = wins(span);
      if (at === undefined && !canWin) continue;

      // The least added abduction that keeps the arm's room within its
      // stance baseline, by bisection: the least moves continuously as the
      // swing does, where a local search could jump between frames.
      function out(a: number): IAutoMovieMotionHumanArmClearance.IArm {
        return {
          ...arm,
          upper: [arm.upper[0], arm.upper[1] + a, arm.upper[2]],
        };
      }

      // Every candidate turns this arm alone, so the rest of the body is
      // posed and placed once for the search (`prepareHumanArmRoom`), which
      // reads each candidate's room as `HumanArmClearance.prepareRoom` does.
      const bones: IAutoMovieResolvedBones = posing(pose);
      const room: ReturnType<ReturnType<typeof prepareHumanArmRoom>> = roomed(
        pose,
        [],
        held?.[index] ?? deeper(side, entered),
        { bones, placed: placement(bones) },
        HUMAN_ARM_SWING_TOLERANCE,
      );

      // The least added abduction that clears the arm, by the engine's
      // bisection to the body's precision: the room is not smooth (a forearm
      // leaves one shape as it meets another), so only whether a turn clears
      // is read, which bisection needs and an interpolating search would
      // misread.
      function short(a: number): boolean {
        return room(out(a), a === 0) > HUMAN_ARM_SWING_TOLERANCE;
      }
      const needsRoom: boolean = short(0);
      const capped: boolean = needsRoom && (span === 0 || short(span));
      if (at !== undefined && capped)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "clearance.armSwing",
          value: cap,
          reason: `at ${at.toFixed(3)} s the ${upper} cannot clear within ${cap} degrees of added abduction`,
          fix: "allow more abduction or change the gait's arm angles",
        });
      if (!canWin) continue;
      const added: number = !needsRoom
        ? 0
        : capped
          ? span
          : maximum === undefined || maximum === 0
            ? hintedAngle(
                short,
                left ? hinted?.left : hinted?.right,
                precision,
                span,
              )
            : winningAngle(short, wins, precision, span);
      const clear: IAutoMovieMotionHumanArmClearance.IArm = out(added);
      joints[upper] = clear.upper;
      // The next arm reads the pose this arm was written into.
      if (index + 1 < arms.length) pose = posed(pose, clear);
    }
    return { ...posture, joints };
  }
}

/* An arm handed on lying deeper may stay as deep as it entered. */
function deeper({ left, quiet }: ISwungArm, entered?: HumanArmSwingEntered): Baseline {
  const handed: Baseline | undefined = left ? entered?.left : entered?.right;
  return handed === undefined ? quiet : {
    forearm: Math.max(quiet.forearm, handed.forearm),
    segments: Math.max(quiet.segments, handed.segments),
  };
}

type Baseline = IAutoMovieMotionHumanArmClearance.IBaseline;
type IPreparedSwing = (
  posture: IAutoMovieMotionHumanPosture,
  resolved?: IAutoMoviePose,
  hinted?: HumanArmSwingAngles,
) => IAutoMovieMotionHumanPosture;

interface IPreparedSwingEntry {
  bind(entered?: HumanArmSwingEntered): IPreparedSwing;
  read(posture: IAutoMovieMotionHumanPosture, entered: HumanArmSwingEntered): IAutoMovieMotionHumanPosture;
}

interface IPreparedSwingClearance {
  baseline(entered?: HumanArmSwingEntered): readonly Baseline[];
  write(
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMoviePose,
    maxima?: Readonly<Record<AutoMovieHumanSide, number>>,
    hinted?: HumanArmSwingAngles,
    held?: readonly Baseline[],
    entered?: HumanArmSwingEntered,
    at?: number,
  ): IAutoMovieMotionHumanPosture;
}

/*
 * What every clearing reads of one arm.
 */
interface ISwungArm {
  /*
   * Whether it is the left.
   */
  left: boolean;

  /*
   * Its upper arm.
   */
  upper: "leftUpperArm" | "rightUpperArm";

  /*
   * The room the quiet stance lacks.
   */
  quiet: Baseline;

  /*
   * Its joint angles in a pose.
   */
  read: ReturnType<typeof prepareReadArm>;

  /*
   * A pose with its joints replaced.
   */
  posed: ReturnType<typeof HumanArmClearance.preparePosed>;

  /*
   * Its room in a pose.
   */
  roomed: ReturnType<typeof prepareHumanArmRoom>;
}

/*
 * Verify the nearest prepared bracket in the live displayed pose.
 */
function hintedAngle(
  short: (degrees: number) => boolean,
  hint: number | undefined,
  precision: number,
  span: number,
): number {
  if (hint !== undefined && hint > 0) {
    const unit: number = span / 2 ** Math.max(0, Math.ceil(Math.log2(span / precision)));
    const high: number = Math.min(
      span,
      Math.max(unit, Math.round(hint / unit) * unit),
    );
    if (!short(high) && short(high - unit)) return high;
  }
  return AutoMovieEngineMath.bracketedBisection(short, 0, span, precision);
}

/*
 * Follow the original finite-angle bisection until its certified clear upper
 * endpoint cannot increase the stride maximum. Every remaining candidate lies
 * below that endpoint, including for a nonmonotone room.
 */
function winningAngle(
  short: (angle: number) => boolean,
  wins: (angle: number) => boolean,
  precision: number,
  span: number,
): number {
  if (precision <= 0)
    return AutoMovieEngineMath.bracketedBisection(short, 0, span, precision);
  let lo: number = 0;
  let hi: number = span;
  while (hi - lo > precision && wins(hi)) {
    const middle: number = (lo + hi) / 2;
    if (middle <= lo || middle >= hi) break;
    if (short(middle)) lo = middle;
    else hi = middle;
  }
  return hi;
}

/*
 * An arm's room in the body's quiet stance, degrees.
 */
function stance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  { bones, placed }: IPrepareHumanArmRoomRead,
): IAutoMovieMotionHumanArmClearance.IBaseline {
  const left: boolean = side === "left";
  const lower: number =
    AutoMovieEngineBoneIndex[left ? "leftLowerArm" : "rightLowerArm"];
  const hand: number =
    AutoMovieEngineBoneIndex[left ? "leftHand" : "rightHand"];
  return {
    forearm: prepareHumanArmOvershoot(body, side, [], false)(
      HumanArmClearance.prepareObstacles(body, [left ? "right" : "left"])(
        bones,
        placed,
      ),
    )(bones[lower]!.worldPosition, bones[hand]!.worldPosition),
    segments: AutoMovieMotionHumanAuditTangle.prepareArm(body, side)(
      bones,
      placed,
    ),
  };
}

/*
 * An arm's joint angles in a pose, its first matching records.
 */
function prepareReadArm(
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanArmClearance.IArm {
  const left: boolean = side === "left";
  const upperName: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerName: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handName: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanArmClearance.IArm => {
    let upper: IAutoMovieJointPose | undefined;
    let lower: IAutoMovieJointPose | undefined;
    let hand: IAutoMovieJointPose | undefined;
    for (const joint of pose.joints) {
      const bone: AutoMovieHumanoidBone = joint.bone;
      if (bone === upperName && upper === undefined) upper = joint;
      if (bone === lowerName && lower === undefined) lower = joint;
      if (bone === handName && hand === undefined) hand = joint;
      if (upper !== undefined && lower !== undefined && hand !== undefined)
        break;
    }
    return {
      upper: [upper?.flexion ?? 0, upper?.abduction ?? 0, upper?.twist ?? 0],
      lower: [lower?.flexion ?? 0, lower?.abduction ?? 0, lower?.twist ?? 0],
      hand: [hand?.flexion ?? 0, hand?.abduction ?? 0, hand?.twist ?? 0],
    };
  };
}
