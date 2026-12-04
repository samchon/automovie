import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkFootEnd } from "../../compose/locomotion/IWalkFootEnd";
import type { IWalkReachGround } from "../../compose/locomotion/IWalkReachGround";
import { prepareWalkFootSwing } from "../../compose/locomotion/prepareWalkFootSwing";
import { prepareWalkReachGround } from "../../compose/locomotion/prepareWalkReachGround";
import { prepareWalkReachHeldTilt } from "../../compose/locomotion/prepareWalkReachHeldTilt";
import { prepareWalkReachPelvis } from "../../compose/locomotion/prepareWalkReachPelvis";
import { walkReachPrepareSwing } from "../../compose/locomotion/walkReachPrepareSwing";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import type { IStaggerDorsalFoot } from "../../internal/human-reaction/balance/IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "../../internal/human-reaction/balance/IStaggerDorsalPlant";
import type { IStaggerDorsalSwing } from "../../internal/human-reaction/balance/IStaggerDorsalSwing";
import { prepareStaggerDorsal } from "../../internal/human-reaction/balance/prepareStaggerDorsal";
import { staggerBounds } from "./staggerBounds";
import { staggerKnots } from "./staggerKnots";
import { staggerLean } from "../../internal/human-reaction/balance/staggerLean";
import { staggerRecover } from "./staggerRecover";
import { staggerSwingBow } from "./staggerSwingBow";

/*
 * A stagger's feet and pelvis at every second of its plan (`stagger`): the
 * pelvis carried by the recovery's centre of mass trajectory, the feet standing
 * where the steps put them, and each step's swing as a walking foot swings,
 * risen first by the least toe clearance of walking and bowed around the
 * standing foot where it would pass into it.
 *
 * Every reading is a prepared curve evaluated at the second plus the walk's own
 * settling of the pelvis over its feet: the trunk leans and the root carries
 * the centre of mass's travel less the lean's shift of it (`staggerLean`),
 * lowered to the height its planted legs allow (`walkReachGround`, a scalar
 * root of each leg's closed-form reach claim, its heel rising about the ball
 * where the ankle runs out of room); a swinging foot follows its prepared
 * walking-foot curve (`walkFoot.prepareSwing`) between its two settled ends,
 * its bow fixed in closed form for its step (`staggerSwingBow`), and is held
 * inside its leg's ranges under that pelvis (`walkReach.prepareSwing`). The
 * legs' admission (`staggerAdmission`) already read this same pelvis at every
 * step's mid-swing and landing.
 *
 * The preparation takes the body-only swing reach once, and under the plan's
 * level shift of the root every step's endpoints, swing reader and bow.
 */
export interface StaggerFeet {
  /*
   * The pelvis and stances at a second: the root carrying the centre of mass's
   * travel less the trunk lean's shift of it, moved by the plan's balance
   * shift, settled over the feet as the walk settles its pelvis on the hip
   * joints the trunk's tilt about the hips carries (`walkReachHeld.tilt`): the
   * pelvis as the plan shows it. Settled on the upright hips of the unshifted
   * root and then shifted and tilted, a leg standing at its knee's least bend
   * was asked for a hip some millimetres further than it reaches, and its foot
   * left the floor.
   * Parameter t: Seconds since the push.
   * Parameter feet: The scheduled feet at that second.
   * Parameter at: The lean's reading at the second (`staggerLean`): the upright
   * root before lowering, the trunk's tilt and the reaction's share, over
   * which the lowering comes in from the entry's height; read when absent.
   * Parameter shift: The plan's level shift of the root at the second, world
   * metres; none when absent.
   * Returns: The settled pelvis (its root shifted, its rotation the tilted
   * one), feet and contacts.
   */
  readonly settle: (
    t: number,
    feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot>,
    at?: ReturnType<ReturnType<typeof staggerLean>>,
    shift?: IAutoMovieVector3,
  ) => IWalkReachGround;

  /*
   * The standing feet, each at the placement its latest landed step supplied.
   */
  readonly standing: (
    t: number,
  ) => Record<AutoMovieHumanSide, IStaggerDorsalPlant>;

  /*
   * The standing schedule with each active walking-foot swing written over it.
   */
  readonly scheduled: (
    t: number,
  ) => Record<AutoMovieHumanSide, IStaggerDorsalFoot>;

  /*
   * The feet, the pelvis and the reached feet at a second: a swinging foot held
   * inside its leg's ranges under the settled pelvis and off the floor
   * (`walkReach.swing`).
   * Parameter t: Seconds since the push.
   * Parameter shift: The plan's level shift of the root at the second, world
   * metres; none when absent.
   * Returns: The scheduled, settled and reached feet.
   */
  readonly solve: (t: number, shift?: IAutoMovieVector3) => ISolveResult;
}

export namespace StaggerFeet {
  /*
   * Prepare one plan's feet on its body, entry posture and recovery.
   * Parameter body: The body.
   * Parameter entry: The context's entry.
   * Parameter recovery: The admitted recovery.
   * Parameter bend: The centre of mass's shift per sine of the trunk's pitch and
   * roll, metres.
   * Returns: The stage that takes the plan's level shift of the root, a world
   * metre reader by second since the push, level (none when absent), and
   * prepares every step's endpoints, swing and bow under it.
   *
   * A swing runs between its foot's stance at the step's start and at its
   * landing, and those two stances are the ones the pose shows at those seconds
   * only when they are settled under the same pelvis. The pose settles the
   * pelvis on the shifted root; the ends settled on the unshifted one leave a
   * foot touched down on a stance some millimetres from the swing's last pose:
   * measured, a body pushed forward showed its stepping leg's knee jump 12.8 mm
   * at the landing, 0.52 s.
   */
  export function prepare(
    body: IAutoMovieMotionHumanActionContext["body"],
    entry: IAutoMovieMotionHumanActionContext["entry"],
    recovery: staggerRecover.IRecovery,
    bend: Record<StaggerFeetBendEntry, IAutoMovieVector3>,
  ): (shift?: (t: number) => IAutoMovieVector3) => StaggerFeet {
    const posture: IAutoMovieMotionHumanPosture = entry.posture;
    const lean: ReturnType<typeof staggerLean> = staggerLean(
      body,
      entry,
      recovery,
      bend,
    );
    const entered: ReturnType<typeof StrikingTarget.feet> =
      StrikingTarget.feet(entry);
    const rising: number = staggerKnots.risingOf(body);
    const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const ground: ReturnType<typeof prepareWalkReachGround> =
      prepareWalkReachGround(body);
    const pelvis: ReturnType<typeof prepareWalkReachPelvis> =
      prepareWalkReachPelvis(body);
    const tilt: ReturnType<typeof prepareWalkReachHeldTilt> =
      prepareWalkReachHeldTilt(body);
    const swingReaches: Record<
      AutoMovieHumanSide,
      ReturnType<typeof walkReachPrepareSwing>
    > = {
      left: walkReachPrepareSwing(body, "left"),
      right: walkReachPrepareSwing(body, "right"),
    };
    const dorsal: ReturnType<typeof prepareStaggerDorsal> =
      prepareStaggerDorsal(body);
    const initial: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalPlant>> = {
      left: dorsal.place.left(entered.left),
      right: dorsal.place.right(entered.right),
    };
    const landings: readonly IStaggerDorsalPlant[] = recovery.steps.map(
      (step: staggerRecover.IStep): IStaggerDorsalPlant =>
        dorsal.place[step.side](step.to),
    );
    const schedule: Record<AutoMovieHumanSide, staggerRecover.IFoot> = {
      left: staggerRecover.prepareFoot(recovery.steps, "left"),
      right: staggerRecover.prepareFoot(recovery.steps, "right"),
    };
    const heading: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: posture.yaw,
    })({ x: 0, y: 0, z: 1 });

    function settle(
      t: number,
      feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot>,
      at: ReturnType<typeof lean> = lean(t),
      shift?: IAutoMovieVector3,
    ): IWalkReachGround {
      const root: IAutoMovieVector3 =
        shift === undefined
          ? at.root
          : { x: at.root.x + shift.x, y: at.root.y, z: at.root.z + shift.z };
      return ground(
        root,
        pelvis(
          root,
          posture.yaw,
          posture.joints.hips ?? [0, 0, 0],
          feet,
        ),
        feet,
        {},
        undefined,
        (
          root: IAutoMovieVector3,
          yaw: number,
          joints: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
        ): ReturnType<typeof tilt> => tilt(root, yaw, joints, at.trunk),
        // Each planted ankle bends as far as the weight it bears lets it
        // (`staggerDorsal`).
        dorsal.read(recovery.pressure(t), feet),
      );
    }
    function standing(
      t: number,
    ): Record<AutoMovieHumanSide, IStaggerDorsalPlant> {
      return {
        left: { ...landed("left", t) },
        right: { ...landed("right", t) },
      };
    }
    function landed(
      side: AutoMovieHumanSide,
      t: number,
    ): IStaggerDorsalPlant {
      const place: number | undefined = schedule[side].landed(t);
      return place === undefined ? initial[side] : landings[place]!;
    }
    return (shift?: (t: number) => IAutoMovieVector3): StaggerFeet => {
      // Every recovery step's settled endpoints, raised-start walking swing
      // curve, nonzero-travel normal and bow under the plan's shift, each
      // endpoint settled as the pose settles it.
      function end(side: AutoMovieHumanSide, t: number): IWalkFootEnd {
        return settle(t, standing(t), undefined, shift?.(t)).stances[side]().end;
      }
      const prepared: IStaggerFeetStep[] = recovery.steps.map(
        (step: staggerRecover.IStep): IStaggerFeetStep => {
          const from: IWalkFootEnd = end(step.side, step.start);
          const to: IWalkFootEnd = end(step.side, step.land);
          const raised: IWalkFootEnd = {
            ...from,
            ankle: { ...from.ankle, y: from.ankle.y + staggerBounds.CLEARANCE },
          };
          const travel: IAutoMovieVector3 = {
            x: to.ankle.x - from.ankle.x,
            y: 0,
            z: to.ankle.z - from.ankle.z,
          };
          const size: number = AutoMovieEngineVector3.length(travel);
          const normal: IAutoMovieVector3 =
            size > 1e-9
              ? { x: -travel.z / size, y: 0, z: travel.x / size }
              : heading;
          const at: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
            prepareWalkFootSwing(body, step.side, {
              from: raised,
              velocity: { x: 0, y: 0, z: 0 },
              to,
              end: (1 - rising) * (step.land - step.start),
              lift: staggerBounds.LIFT,
            });

          // The step's closed-form bow around the foot standing through its
          // swing (`staggerSwingBow`).
          const stance: AutoMovieHumanSide =
            step.side === "left" ? "right" : "left";
          const bow: number = staggerSwingBow(
            body,
            step,
            standing(step.start)[stance].placement,
            normal,
            prepareSwungAt(jerk.share, rising, step, from, at, normal, 0),
          );
          return {
            normal,
            bow,
            swung: prepareSwungAt(jerk.share, rising, step, from, at, normal, bow),
          };
        },
      );
      function scheduled(
        t: number,
      ): Record<AutoMovieHumanSide, IStaggerDorsalFoot> {
        const out: Record<AutoMovieHumanSide, IStaggerDorsalFoot> = standing(t);
        for (const side of ["left", "right"] as const) {
          const place: number | undefined = schedule[side].swinging(t);
          if (place !== undefined) out[side] = prepared[place]!.swung(t);
        }
        return out;
      }
      return {
        settle,
        standing,
        scheduled,
        solve: (t: number, shifted?: IAutoMovieVector3): ISolveResult => {
          const feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot> =
            scheduled(t);
          const at: ReturnType<typeof lean> = lean(t);
          const trunk: ISolveTrunk = at.trunk;

          // The pelvis reads a swinging foot's claim where it stands, not where
          // it flies: at the place it left until mid-swing and at its landing
          // after, the claim's weight being none at mid-swing
          // (`walkReach.weight`), so the lowering is continuous at lift-off and
          // touch-down alike.
          const claims: Record<AutoMovieHumanSide, IStaggerDorsalFoot> = {
            ...feet,
          };
          for (const side of ["left", "right"] as const) {
            const foot: IStaggerDorsalFoot = feet[side];
            if (foot.swing === undefined) continue;
            const { step, swing, ratio }: IStaggerDorsalSwing = foot;
            claims[side] = {
              placement: swing.u < 0.5 ? step.from : step.to,
              toes: 0,
              swing,
              ratio,
              step,
            };
          }
          const settled: IWalkReachGround = settle(t, claims, at, shifted);
          const stances: ISolveResult["stances"] = {
            left: settled.stances.left(),
            right: settled.stances.right(),
          };
          const reached: Record<AutoMovieHumanSide, IWalkFootEnd> = {
            left: stances.left.end,
            right: stances.right.end,
          };
          for (const side of ["left", "right"] as const) {
            const foot: IStaggerDorsalFoot = feet[side];
            if (foot.swing === undefined) continue;
            reached[side] = swingReaches[side](
              settled,
              foot,
              foot.ratio,
            );
          }
          return { feet, settled, stances, reached, trunk, ease: at.ease };
        },
      };
    };
  }

  /*
   * Prepare a step's raised-start walking swing at action-local seconds under a
   * signed lateral bow in metres: the foot rises by CLEARANCE over the rising
   * share, then follows the prepared swing plus the 16_share^2_(1-share)^2
   * lateral bump, resting at both endpoints, so it is continuous at lift-off
   * and at touch-down.
   * Parameter rising: The share of a swing a foot rises in.
   * Parameter step: The recovery step.
   * Parameter from: The foot's settled end at the step's start.
   * Parameter at: The prepared walking swing by its share.
   * Parameter normal: The unit the bow displaces the ankle along: the step's
   * travel turned a quarter turn, or the entry's heading for a step in place.
   * Parameter bow: The signed lateral bow, metres.
   * Returns: The reader of the swinging foot at a second.
   */
  function prepareSwungAt(
    minimumJerk: (u: number) => number,
    rising: number,
    step: staggerRecover.IStep,
    from: IWalkFootEnd,
    at: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
    normal: IAutoMovieVector3,
    bow: number,
  ): (t: number) => IStaggerDorsalSwing {
    const { CLEARANCE }: typeof staggerBounds = staggerBounds;
    const swingTime: number = step.land - step.start;
    const travel: number = 1 - rising;
    return (t: number): IStaggerDorsalSwing => {
      const u: number = (t - step.start) / swingTime;
      const ratio: number = Math.max(0, (u - rising) / travel);
      const swung: IAutoMovieMotionHumanWalkFoot.IFoot =
        u < rising
          ? {
              placement: {
                ankle: {
                  ...from.ankle,
                  y:
                    from.ankle.y +
                    CLEARANCE * minimumJerk(u / rising),
                },
                rotation: from.rotation,
              },
              toes: from.toes,
            }
          : at(ratio);
      const bump: number = 16 * ratio * ratio * (1 - ratio) * (1 - ratio);
      return {
        ...swung,
        placement: {
          ...swung.placement,
          ankle: AutoMovieEngineVector3.add(
            swung.placement.ankle,
            AutoMovieEngineVector3.scale(normal, bow * bump),
          ),
        },

        // The pelvis reads the swing from its lift-off on: a foot still
        // rising bears its claim on the hips as a stance does.
        swing: { u: ratio, off: step.start, on: step.land },
        ratio: u,
        step,
      };
    };
  }
}

/*
 * The record of `IStaggerFeetStep`'s site: one step's prepared swing reader,
 * normal and bow.
 */
type IStaggerFeetStep = {
  normal: IAutoMovieVector3;
  bow: number;
  swung: (t: number) => IStaggerDorsalSwing;
};

/*
 * The record of `ISolveTrunk`'s site.
 */
type ISolveTrunk = { pitch: number; roll: number };

/*
 * The record of `ISolveResult`'s site.
 */
type ISolveResult = {
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>;
  settled: IWalkReachGround;
  stances: Record<AutoMovieHumanSide, ReturnType<IWalkReachGround["stances"]["left"]>>;
  reached: Record<AutoMovieHumanSide, IWalkFootEnd>;
  trunk: ISolveTrunk;
  ease: number;
};

/*
 * The alternatives of `StaggerFeetBendEntry`'s site.
 */
type StaggerFeetBendEntry = "pitch" | "roll";
