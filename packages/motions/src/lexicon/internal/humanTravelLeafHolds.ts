import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { HumanTrunkPose } from "../../compose/internal/HumanTrunkPose";
import { motionHumanGripChoice } from "../../compose/internal/motionHumanGripChoice";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * Whether the arm keeps the hand on the handle from where the person stands:
 * the first second of the leaf's swing at which the arm's own fit, on the
 * standing posture, leaves the wrist more than `HOLD` from the grasp or turns
 * the hand off the grasp's attitude. Part of `HumanTravelLeaf.openDoor`, which
 * walks with the leaf from the take when standing loses the handle.
 *
 * The grasp is the one `AutoMovieMotionHumanGrip.on` closes at the take
 * (`motionHumanGripChoice`), bound to the handle's site there and carried with
 * the site's live frame, the way MoveIt binds an attached body to its link
 * (`AttachedBody::computeTransform`, the link's live transform times the pose
 * stored at attachment). The fit is the arm's closed form on the standing
 * posture, as an IK job reports whether its target was reached (ozz-animation's
 * `IKTwoBoneJob`): its wrist within `HOLD` farther from the grasp than at the
 * take, and its hand's turn from the fit at the take within the turn the arm's
 * planner holds a fixed grasp to (`AutoMovieEngineRomTolerance`,
 * `HumanArmTrajectoryTerms.TURN`). The take itself is the reach's to make: a
 * handle below or beyond the standing reach is met by the reach's own recourse,
 * and the walk keeps the take relation, so it cannot mend a take. The swing is
 * judged against the take, on the base the reach takes the handle from: the
 * standing posture leant forward about the hips by the least lean that brings
 * the grasp within the arm's reach at the take (the `lean` of
 * `AutoMovieMotionHumanReach.measure`, laid by `HumanTrunkPose.tip`), as
 * master's door law judged its hold on the base lowered over a low handle. The fit places the elbow by its
 * hint alone, so it may lose the handle where the planner's swivel would keep
 * it, and the walk is then taken a little sooner.
 *
 * The arm is fitted only at the swing's knots: the take, the rest, the
 * leaf's largest turn and the handle's farthest point from the shoulder, which
 * the handle's closed-form frame alone locates at every reading. Between two
 * knots the fit is added at the middle only where the miss there leaves the
 * line between its ends by more than `HOLD` (AutoKnots, Vitenti et al. 2024),
 * so a swing the standing arm holds throughout costs a handful of fits.
 */
export namespace humanTravelLeafHolds {
  /*
   * What the check reads: the hand, the handle, the take, the last second of
   * the swing and the standing base.
   */
  export interface IProps {
    /* The gripping hand. */
    side: AutoMovieHumanSide;

    /* The handle's site on the door. */
    handle: IAutoMovieMotionFrameTargetSite;

    /* The second the hand has closed on the handle, from the act's start. */
    take: number;

    /* The last second the leaf moves. */
    rests: number;

    /*
     * Seconds between two readings of the handle's frame, and the shortest
     * interval the fit is refined to.
     */
    tick: number;

    /* The standing base the hold is judged on. */
    standing: IAutoMovieMotionHumanActionPlan;
  }

  /*
   * How far the arm's fit may leave the wrist from where the grasp asks it,
   * metres (the campaign's 5 mm contact bound).
   */
  export const HOLD: number = 0.005;

  /*
   * A second at which standing loses the handle, the earliest knot or refined
   * middle that does, or none.
   * Parameter context: The door law's context.
   * Parameter props: The hand, the handle, the swing and the standing base.
   * Returns: Seconds from the act's start, or undefined when standing holds.
   */
  export function lost(
    context: IAutoMovieMotionHumanActionContext,
    props: IProps,
  ): number | undefined {
    const site = (seconds: number): IAutoMovieRigidTransform =>
      AutoMovieMotionHumanFrame.at(context, {
        target: props.handle,
        seconds,
      });
    const taken: IAutoMovieRigidTransform = site(props.take);
    const unturned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      taken.rotation,
    );
    const chosen: motionHumanGripChoice.IChosen = motionHumanGripChoice(
      context,
      {
        prop: props.handle.entity ?? context.subject,
        site: props.handle.site,
        side: props.side,
        seconds: props.take,
      },
    );
    // The wrist in the site's frame at the take, bound there.
    const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      unturned,
      AutoMovieEngineVector3.subtract(chosen.wrist.point, taken.position),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      unturned,
      chosen.wrist.rotation,
    );
    const hand: AutoMovieHumanoidBone = `${props.side}Hand`;
    const requested: ReadonlySet<AutoMovieHumanoidBone> = new Set([hand]);
    const resolution: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution();
    const projection: ReturnType<typeof prepareHumanPostureProjection> =
      prepareHumanPostureProjection(context.body);
    const forearm: number = context.body.measure.forearm;
    // The lean the reach takes the grasp with at the take: none within the
    // standing reach, else the least forward hinge about the hips that brings
    // the grip socket within it.
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      chosen.wrist.point,
      AutoMovieEngineQuaternion.rotateVector(
        chosen.wrist.rotation,
        HumanHand.offset(context.body, props.side, "grip").point,
      ),
    );
    const reach: IAutoMovieMotionHumanReach.IMeasured =
      AutoMovieMotionHumanReach.measure(context, {
        limb: `${props.side}Arm`,
        side: props.side,
        target: {
          type: "world",
          transform: { position: socket, rotation: chosen.wrist.rotation },
        },
        seconds: props.take,
        effector: { type: "hand", side: props.side, surface: "grip" },
      });
    const lean: number = reach.slack < 0 ? reach.lean : 0;
    function base(seconds: number): IAutoMovieMotionHumanPosture {
      const standing: IAutoMovieMotionHumanPosture = props.standing.posture(
        seconds,
        undefined,
        resolution,
        projection,
      );
      return lean > 0
        ? HumanTrunkPose.tip(context.body, standing, lean, 0)
        : standing;
    }

    // The arm's fit to the bound grasp at a second, on the standing posture.
    function fit(seconds: number): {
      goal: IAutoMovieHumanLimbGoal;
      bone: IAutoMovieResolvedBone;
      turn: IAutoMovieQuaternion;
    } {
      const now: IAutoMovieRigidTransform = site(seconds);
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        now.position,
        AutoMovieEngineQuaternion.rotateVector(now.rotation, point),
      );
      const goal: IAutoMovieHumanLimbGoal = {
        point: at,
        rotation: AutoMovieEngineQuaternion.multiply(now.rotation, rotation),
        // The elbow hint a forearm's length below the wrist, as
        // `AutoMovieMotionHumanGrip.at` gives it.
        bend: { x: at.x, y: at.y - forearm, z: at.z },
      };
      const posture: IAutoMovieMotionHumanPosture = base(seconds);
      const pose: ReturnType<typeof resolveHumanPosture.seeded>["pose"] =
        resolveHumanPosture.seeded(
          context.body,
          {
            ...posture,
            limbs: { ...posture.limbs, [`${props.side}Arm`]: goal },
          },
          undefined,
          {},
          resolution,
          requested,
          projection,
        ).pose;
      const bone: IAutoMovieResolvedBone = poseBones(
        context.body,
        pose,
        resolution(),
        requested,
      ).get(hand)!;
      return { goal, bone, turn: now.rotation };
    }
    const first = fit(props.take);
    const held: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(first.turn),
      first.bone.worldRotation,
    );
    // The hand's far end, a hand's length out, moves by the wrist's miss and
    // the turn's arc: the planner's own reading of a turn in millimetres.
    const lever: number = context.body.measure.hand;
    // The wrist's miss the take itself leaves, which the reach's own recourse
    // closes and the swing is judged against.
    const missed: number = AutoMovieEngineVector3.distance(
      first.bone.worldPosition,
      first.goal.point,
    );
    // The fit's miss, metres at the hand's far end, and whether it loses the
    // handle there: the wrist farther than `HOLD` past the take's own miss,
    // or the hand turned off the take's attitude carried with the site.
    function miss(now: ReturnType<typeof fit>): {
      error: number;
      lost: boolean;
    } {
      const off: number = AutoMovieEngineVector3.distance(
        now.bone.worldPosition,
        now.goal.point,
      );
      const turned: number = angle(
        AutoMovieEngineQuaternion.multiply(now.turn, held),
        now.bone.worldRotation,
      );
      return {
        error: off + (lever * turned * Math.PI) / 180,
        lost: off > missed + HOLD || turned > AutoMovieEngineRomTolerance,
      };
    }

    // The swing's knots, read from the handle's closed-form frame alone with
    // no fit: the take, the rest, the largest turn of the leaf (where the
    // grasp's attitude asks most of the wrist) and the handle's farthest
    // point from the shoulder (where it asks most of the arm's reach).
    const shoulder: IAutoMovieVector3 = shoulderAt(
      context,
      props.side,
      base(props.take),
      resolution,
    );
    let largest: { seconds: number; value: number } = {
      seconds: props.take,
      value: 0,
    };
    let farthest: { seconds: number; value: number } = {
      seconds: props.take,
      value: 0,
    };
    for (
      let seconds: number = props.take;
      seconds <= props.rests + 1e-9;
      seconds += props.tick
    ) {
      const now: IAutoMovieRigidTransform = site(seconds);
      const turn: number = angle(now.rotation, taken.rotation);
      if (turn > largest.value) largest = { seconds, value: turn };
      const reach: number = AutoMovieEngineVector3.distance(
        AutoMovieEngineVector3.add(
          now.position,
          AutoMovieEngineQuaternion.rotateVector(now.rotation, point),
        ),
        shoulder,
      );
      if (reach > farthest.value) farthest = { seconds, value: reach };
    }
    const knots: number[] = [
      ...new Set([props.take, largest.seconds, farthest.seconds, props.rests]),
    ].sort((a: number, b: number): number => a - b);

    // The fit at the knots, and between two knots at the interval's middle
    // wherever the miss there is farther than `HOLD` from the line between
    // its ends (AutoKnots, Vitenti et al. 2024), down to one reading apart.
    const read: Map<number, { error: number; lost: boolean }> = new Map([
      [props.take, miss(first)],
    ]);
    function at(seconds: number): { error: number; lost: boolean } {
      const known = read.get(seconds);
      if (known !== undefined) return known;
      const value = miss(fit(seconds));
      read.set(seconds, value);
      return value;
    }
    function refine(a: number, b: number): number | undefined {
      if (b - a <= props.tick) return undefined;
      const middle: number = (a + b) / 2;
      const value = at(middle);
      if (value.lost) return middle;
      if (Math.abs(value.error - (at(a).error + at(b).error) / 2) <= HOLD)
        return undefined;
      return refine(a, middle) ?? refine(middle, b);
    }
    for (const knot of knots) if (at(knot).lost) return knot;
    for (let i: number = 1; i < knots.length; ++i) {
      const found: number | undefined = refine(knots[i - 1]!, knots[i]!);
      if (found !== undefined) return found;
    }
    return undefined;
  }
}

/*
 * The shoulder joint of a side on a posture, world metres.
 */
function shoulderAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  resolution: ReturnType<typeof prepareHumanPoseResolution>,
): IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = `${side}UpperArm`;
  const requested: ReadonlySet<AutoMovieHumanoidBone> = new Set([bone]);
  return poseBones(
    context.body,
    resolveHumanPosture.seeded(
      context.body,
      posture,
      undefined,
      {},
      resolution,
      requested,
    ).pose,
    resolution(),
    requested,
  ).get(bone)!.worldPosition;
}

/*
 * The angle between two rotations, degrees.
 */
function angle(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const dot: number = Math.min(
    1,
    Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w),
  );
  return (2 * Math.acos(dot) * 180) / Math.PI;
}
