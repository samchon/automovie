import { AutoMovieEngineVector3, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { walkReachGround } from "../../compose/locomotion/walkReachGround";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import { staggerBounds } from "./staggerBounds";
import { prepareStaggerDorsal } from "./staggerDorsal";
import { staggerKnots } from "./staggerKnots";
import { staggerLean } from "./staggerLean";
import { staggerRecover } from "./staggerRecover";
import { staggerSwingBow } from "./staggerSwingBow";
import { walkReachPrepareSwing } from "../../compose/locomotion/walkReach";
import { walkReachPelvis } from "../../compose/locomotion/walkReach";
import { walkReachHeldTilt } from "../../compose/locomotion/walkReachHeld";
import { prepareWalkFootSwing } from "../../compose/locomotion/walkFoot";
import type { IWalkReachGround } from "../../compose/locomotion/walkReach";
import type { IWalkFootEnd } from "../../compose/locomotion/walkFoot";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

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
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>,
    at?: ReturnType<ReturnType<typeof staggerLean>>,
    shift?: IAutoMovieVector3,
  ) => IWalkReachGround;

  /*
   * The standing feet, each at the placement its latest landed step supplied.
   */
  readonly standing: (
    t: number,
  ) => Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>;

  /*
   * The standing schedule with each active walking-foot swing written over it.
   */
  readonly scheduled: (
    t: number,
  ) => Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>;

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
    const swingReaches: Record<
      AutoMovieHumanSide,
      ReturnType<typeof walkReachPrepareSwing>
    > = {
      left: walkReachPrepareSwing(body, "left"),
      right: walkReachPrepareSwing(body, "right"),
    };
    const dorsal: ReturnType<typeof prepareStaggerDorsal> =
      prepareStaggerDorsal(body);
    const schedule: Record<AutoMovieHumanSide, staggerRecover.IFoot> = {
      left: staggerRecover.prepareFoot(recovery.steps, "left"),
      right: staggerRecover.prepareFoot(recovery.steps, "right"),
    };
    const heading: IAutoMovieVector3 = humanFramePoint(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      { x: 0, y: 0, z: 1 },
    );

    function settle(
      t: number,
      feet: Record<
        AutoMovieHumanSide,
        IAutoMovieMotionHumanWalkFoot.IScheduled
      >,
      at: ReturnType<typeof lean> = lean(t),
      shift?: IAutoMovieVector3,
    ): IWalkReachGround {
      const root: IAutoMovieVector3 =
        shift === undefined
          ? at.root
          : { x: at.root.x + shift.x, y: at.root.y, z: at.root.z + shift.z };
      return walkReachGround(
        body,
        root,
        walkReachPelvis(
          body,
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
        ): ReturnType<typeof walkReachHeldTilt> =>
          walkReachHeldTilt(body, root, yaw, joints, at.trunk),
        // Each planted ankle bends as far as the weight it bears lets it
        // (`staggerDorsal`).
        dorsal(recovery.pressure(t), feet),
      );
    }
    function standing(
      t: number,
    ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled> {
      return {
        left: { placement: landed("left", t), toes: 0 },
        right: { placement: landed("right", t), toes: 0 },
      };
    }
    function landed(
      side: AutoMovieHumanSide,
      t: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      const place: number | undefined = schedule[side].landed(t);
      return place === undefined ? entered[side] : recovery.steps[place]!.to;
    }
    return (shift?: (t: number) => IAutoMovieVector3): StaggerFeet => {
      // Every recovery step's settled endpoints, raised-start walking swing
      // curve, nonzero-travel normal and bow under the plan's shift, each
      // endpoint settled as the pose settles it.
      function end(side: AutoMovieHumanSide, t: number): IWalkFootEnd {
        return settle(t, standing(t), undefined, shift?.(t)).feet[side];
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
              seconds: (1 - rising) * (step.land - step.start),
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
            prepareSwungAt(rising, step, from, at, normal, 0),
          );
          return {
            normal,
            bow,
            swung: prepareSwungAt(rising, step, from, at, normal, bow),
          };
        },
      );
      function scheduled(
        t: number,
      ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled> {
        const out: Record<
          AutoMovieHumanSide,
          IAutoMovieMotionHumanWalkFoot.IScheduled
        > = standing(t);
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
          const feet: Record<
            AutoMovieHumanSide,
            IAutoMovieMotionHumanWalkFoot.IScheduled
          > = scheduled(t);
          const at: ReturnType<typeof lean> = lean(t);
          const trunk: ISolveTrunk = at.trunk;

          // The pelvis reads a swinging foot's claim where it stands, not where
          // it flies: at the place it left until mid-swing and at its landing
          // after, the claim's weight being none at mid-swing
          // (`walkReach.weight`), so the lowering is continuous at lift-off and
          // touch-down alike.
          const claims: Record<
            AutoMovieHumanSide,
            IAutoMovieMotionHumanWalkFoot.IScheduled
          > = { ...feet };
          for (const side of ["left", "right"] as const) {
            const place: number | undefined = schedule[side].swinging(t);
            if (place === undefined) continue;
            const step: staggerRecover.IStep = recovery.steps[place]!;
            const swing: IAutoMovieMotionHumanWalkFoot.IScheduled["swing"] =
              feet[side].swing;
            claims[side] = {
              placement: (swing?.u ?? 0) < 0.5 ? step.from : step.to,
              toes: 0,
              ...(swing === undefined ? {} : { swing }),
            };
          }
          const settled: IWalkReachGround = settle(t, claims, at, shifted);
          const reached: Record<AutoMovieHumanSide, IWalkFootEnd> = {
            ...settled.feet,
          };
          for (const side of ["left", "right"] as const)
            if (feet[side].swing !== undefined) {
              const place: number | undefined = schedule[side].swinging(t);
              const step: staggerRecover.IStep | undefined =
                place === undefined ? undefined : recovery.steps[place];
              reached[side] = swingReaches[side](
                settled,
                feet[side],
                step === undefined
                  ? 0
                  : (t - step.start) / (step.land - step.start),
              );
            }
          return { feet, settled, reached, trunk, ease: at.ease };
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
    rising: number,
    step: staggerRecover.IStep,
    from: IWalkFootEnd,
    at: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
    normal: IAutoMovieVector3,
    bow: number,
  ): (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled {
    const { CLEARANCE }: typeof staggerBounds = staggerBounds;
    return (t: number): IAutoMovieMotionHumanWalkFoot.IScheduled => {
      const u: number = (t - step.start) / (step.land - step.start);
      const share: number = Math.max(0, (u - rising) / (1 - rising));
      const swung: IAutoMovieMotionHumanWalkFoot.IFoot =
        u < rising
          ? {
              placement: {
                ankle: {
                  ...from.ankle,
                  y:
                    from.ankle.y +
                    CLEARANCE *
                      AutoMovieEngineMotionSampling.minimumJerkShare(
                        u / rising,
                      ),
                },
                rotation: from.rotation,
              },
              toes: from.toes,
            }
          : at(share);
      const bump: number = 16 * share * share * (1 - share) * (1 - share);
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
        swing: { u: share, off: step.start, on: step.land },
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
  swung: (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled;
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
  reached: Record<AutoMovieHumanSide, IWalkFootEnd>;
  trunk: ISolveTrunk;
  ease: number;
};


/*
 * The alternatives of `StaggerFeetBendEntry`'s site.
 */
type StaggerFeetBendEntry = "pitch" | "roll";
