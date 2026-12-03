import {
  AutoMovieEngineBoneIndex,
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
import type { IHumanGripChoiceChosen } from "../../compose/internal/IHumanGripChoiceChosen";
import { motionHumanGripChoice } from "../../compose/internal/motionHumanGripChoice";
import { prepareHumanTrunkPoseTip } from "../../compose/internal/prepareHumanTrunkPoseTip";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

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
 * `AutoMovieMotionHumanReach.measure`, laid by `humanTrunkPoseTip`), as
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
    const left: boolean = props.side === "left";
    const site: (t: number) => IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.handle });
    const taken: IAutoMovieRigidTransform = site(props.take);
    const unturned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      taken.rotation,
    );
    const chosen: IHumanGripChoiceChosen = motionHumanGripChoice(context, {
      prop: props.handle.entity ?? context.subject,
      site: props.handle.site,
      side: props.side,
      time: props.take,
    });
    // The wrist in the site's frame at the take, bound there.
    const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      unturned,
      AutoMovieEngineVector3.subtract(chosen.wrist.point, taken.position),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      unturned,
      chosen.wrist.rotation,
    );
    const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
    const handAt: number = left
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
    const projection: IAutoMovieMotionHumanPosture.Projection =
      context.body.projection;
    const forearm: number = context.body.measure.forearm;
    // The lean the reach takes the grasp with at the take: none within the
    // standing reach, else the least forward hinge about the hips that brings
    // the grip socket within it.
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      chosen.wrist.point,
      AutoMovieEngineQuaternion.rotateVector(
        chosen.wrist.rotation,
        HumanHand.prepareOffset(context.body, props.side, "grip")().point,
      ),
    );
    const reach: IAutoMovieMotionHumanReach.IMeasured =
      AutoMovieMotionHumanReach.prepareMeasure(context, {
        limb: left ? "leftArm" : "rightArm",
        side: props.side,
        target: {
          type: "world",
          transform: { position: socket, rotation: chosen.wrist.rotation },
        },
        effector: { type: "hand", side: props.side, surface: "grip" },
      })(props.take);
    const lean: number = reach.slack < 0 ? reach.lean : 0;
    const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
      prepareHumanTrunkPoseTip(context.body);
    function standing(t: number): IAutoMovieMotionHumanPosture {
      return props.standing.posture(t, projection);
    }
    const base: (t: number) => IAutoMovieMotionHumanPosture =
      lean > 0 ? (t) => tip(standing(t), lean, 0) : standing;
    const reached: (
      posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
    ) => IAutoMovieMotionHumanPosture = left
      ? (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, leftArm: goal },
        })
      : (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, rightArm: goal },
        });
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body, [hand]);
    const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
      [hand],
    );

    // The arm's fit to the bound grasp at a second, on the standing posture.
    function fit(t: number): IFit {
      const now: IAutoMovieRigidTransform = site(t);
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
      const bone: IAutoMovieResolvedBone = bonesOf(
        resolve(reached(base(t), goal)).pose,
      )[handAt]!;
      return { goal, bone, turn: now.rotation };
    }
    const first: IFit = fit(props.take);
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
    function miss(now: IFit): IMiss {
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
    const shoulder: IAutoMovieVector3 = prepareShoulder(
      context.body,
      left,
    )(base(props.take));
    let largest: IPeak = { time: props.take, value: 0 };
    let farthest: IPeak = { time: props.take, value: 0 };
    for (
      let t: number = props.take;
      t <= props.rests + 1e-9;
      t += props.tick
    ) {
      const now: IAutoMovieRigidTransform = site(t);
      const turn: number = angle(now.rotation, taken.rotation);
      if (turn > largest.value) largest = { time: t, value: turn };
      const reach: number = AutoMovieEngineVector3.distance(
        AutoMovieEngineVector3.add(
          now.position,
          AutoMovieEngineQuaternion.rotateVector(now.rotation, point),
        ),
        shoulder,
      );
      if (reach > farthest.value) farthest = { time: t, value: reach };
    }
    const knots: number[] = [
      ...[props.take, largest.time, farthest.time, props.rests],
    ].sort((a: number, b: number): number => a - b);

    // The fit at the knots, and between two knots at the interval's middle
    // wherever the miss there is farther than `HOLD` from the line between
    // its ends (AutoKnots, Vitenti et al. 2024), down to one reading apart.
    function refine(a: IFittedKnot, b: IFittedKnot): number | undefined {
      if (b.time - a.time <= props.tick) return undefined;
      const middle: number = (a.time + b.time) / 2;
      const value: IMiss =
        middle === a.time ? a : middle === b.time ? b : miss(fit(middle));
      if (value.lost) return middle;
      if (Math.abs(value.error - (a.error + b.error) / 2) <= HOLD)
        return undefined;
      const knot: IFittedKnot = { time: middle, ...value };
      return refine(a, knot) ?? refine(knot, b);
    }
    const anchor: IMiss = miss(first);
    const fitted: IFittedKnot[] = [];
    for (const time of knots) {
      if (fitted.at(-1)?.time === time) continue;
      const value: IMiss = time === props.take ? anchor : miss(fit(time));
      if (value.lost) return time;
      fitted.push({ time, ...value });
    }
    for (let i: number = 1; i < fitted.length; ++i) {
      const found: number | undefined = refine(fitted[i - 1]!, fitted[i]!);
      if (found !== undefined) return found;
    }
    return undefined;
  }
}

/*
 * The arm's fit to the bound grasp at a second: its goal, its hand and the
 * site's rotation.
 */
interface IFit {
  goal: IAutoMovieHumanLimbGoal;
  bone: IAutoMovieResolvedBone;
  turn: IAutoMovieQuaternion;
}

/* A fitted endpoint reused by both neighbouring intervals. */
interface IFittedKnot extends IMiss {
  time: number;
}

/*
 * A fit's miss, metres at the hand's far end, and whether it loses the handle.
 */
interface IMiss {
  error: number;
  lost: boolean;
}

/*
 * A reading's greatest value so far and its second.
 */
interface IPeak {
  time: number;
  value: number;
}

/*
 * The shoulder joint of a side on a posture, world metres.
 */
function prepareShoulder(
  body: IAutoMovieMotionHumanActionContext["body"],
  left: boolean,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = left ? "leftUpperArm" : "rightUpperArm";
  const index: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, [bone]);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    bone,
  ]);
  return (posture) => bonesOf(resolve(posture).pose)[index]!.worldPosition;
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
