import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStrikingAim,
  IAutoMovieMotionHumanStrikingReach,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieMotionHumanStrikingSkill,
  IAutoMovieMotionHumanStrikingStroke,
  IAutoMovieQuaternion,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoom } from "./StrikingRoom";
import { StrikingSkill } from "./StrikingSkill";
import { StrikingStance } from "./StrikingStance";
import { StrikingStroke } from "./StrikingStroke";
import { punchAnchored } from "./punchAnchored";
import { punchCompose } from "./punchCompose";
import { punchContact } from "./punchContact";
import { punchCorrected } from "./punchCorrected";
import { punchFootwork } from "./punchFootwork";
import type { punchLaunch } from "./punchLaunch";
import type { punchReach } from "./punchReach";

/*
 * A built punch: the stroke of the wrist from the launch through the contact
 * back to the guard, composed with the footwork into a posture per second.
 *
 * The contact is solved first (punchContact), the feet and the trunk
 * follow it (punchFootwork), and the wrist travels on superposed
 * minimum-jerk units through the contact point (StrikingStroke). A punch
 * stopped on a body holds for the dwell, then its arm and its trunk's turn
 * retrace the approach back to the launch, the wrist carried onto the guard it
 * returns to: every configuration of the approach up to the first contact was
 * clear of the body it met, so the way back is too, where a straight return to
 * the guard cuts through a covering glove.
 *
 * The arm travels between two named configurations
 * (`HumanPosture.IGoal.reference`): the one it launches in, read off the entry
 * pose, and the one it has at the contact, that instant's own solution read
 * once. Every goal of the stroke is anchored at full weight on their mix by the
 * fist's share of the way out, and back by its share of the return, so the
 * elbow stays on one side of the choice where two configurations nearly tie. A
 * reference that fades near the guard left that choice free there, and the
 * elbow jumped 15 cm between two solutions.
 */
export namespace punchGeometry {
  /*
   * A punch's out, back and sag shares at a second.
   */
  export interface IPhases {
    /*
     * Out to the shown reach.
     */
    out(seconds: number): number;

    /*
     * Back over the recoil.
     */
    back(seconds: number): number;

    /*
     * The guard's sag: in with the recoil, out again over the drop.
     */
    sag(seconds: number): number;
  }

  /*
   * A punch's phases on minimum-jerk shares: out over the time to the shown
   * reach, back over the recoil, and the guard sagging with the recoil and
   * rising again over the drop after it, none without a drop.
   * Parameter shown: When the punch shows its full reach, seconds.
   * Parameter recoil: The recoil's seconds.
   * Parameter drop: The guard's drop's seconds.
   * Returns: The shares.
   */
  export function phases(shown: number, recoil: number, drop: number): IPhases {
    function back(t: number): number {
      return AutoMovieEngineMotionSampling.minimumJerkShare(
        (t - shown) / recoil,
      );
    }
    return {
      out: (t: number): number =>
        AutoMovieEngineMotionSampling.minimumJerkShare(t / shown),
      back,
      sag: (t: number): number =>
        drop > 0
          ? back(t) -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - shown - recoil) / drop,
            )
          : 0,
    };
  }

  /*
   * How far a stopped punch has returned, and the stroke clock it shows.
   */
  export interface IReturn {
    /*
     * The return's share, 0 to 1.
     */
    w: number;

    /*
     * The stroke's clock, run back from the stop.
     */
    clock: number;
  }

  /*
   * A punch stopped at its contact returns to the guard after the dwell on a
   * minimum-jerk share over the rest of the punch, its stroke run back from the
   * stop by that share.
   * Parameter seconds: The punch's seconds.
   * Parameter stop: The stop's seconds.
   * Parameter duration: The punch's seconds in all.
   * Returns: The share and the clock.
   */
  export function returned(
    seconds: number,
    stop: number,
    duration: number,
  ): IReturn {
    const w: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (seconds - stop - StrikingStroke.DWELL) /
        Math.max(1e-3, duration - stop - StrikingStroke.DWELL),
    );
    return { w, clock: stop * (1 - w) };
  }

  /*
   * A punch's timing.
   */
  export interface ITiming {
    /*
     * The punching side.
     */
    side: AutoMovieHumanSide;

    /*
     * The stance's lead side.
     */
    lead: AutoMovieHumanSide;

    /*
     * Lead or rear hand.
     */
    which: TimingWhich;

    /*
     * Launch to contact, seconds.
     */
    delivery: number;

    /*
     * Launch to the contact or the feint's shown peak, seconds.
     */
    shown: number;

    /*
     * The return to the guard, seconds.
     */
    recoil: number;

    /*
     * The guard drop.
     */
    drop: IAutoMovieMotionHumanStrikingSkill.IGuardDrop;

    /*
     * The whole punch, seconds.
     */
    duration: number;
  }

  /*
   * A built punch.
   */
  export interface IGeometry {
    /*
     * The complete posture at local seconds, borrowing only current same-body
     * FK/ROM metadata.
     */
    posture(
      seconds: number,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      projection?: ReturnType<typeof prepareHumanPostureProjection>,
    ): IAutoMovieMotionHumanPosture;

    /*
     * The feet's contact windows.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];

    /*
     * What the punch decided.
     */
    record: IAutoMovieMotionHumanStrikingRecord.IRecord;
  }

  /*
   * Build a punch's geometry from its first posture evaluation.
   * Parameter context: The action's context.
   * Parameter timing: The punch's timing.
   * Parameter fixed: The committed stop's second, null when the arm met nothing,
   * undefined when the punch offers no weapon.
   * Parameter tangent: The varied point within a person's region, when the punch
   * varies.
   * Parameter entered: What the punch reads of its own entry alone (`punchLaunch`),
   * made once for the plan.
   * Returns: The geometry.
   */
  export function build(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
    timing: ITiming,
    fixed: number | null | undefined,
    tangent: IAutoMovieHumanoidSurfaces.ITangent | undefined,
    entered: punchLaunch.ILaunch,
  ): IGeometry {
    const p: IAutoMovieMotionHumanPunch.IParams = context.params;
    const { side, lead, shown, recoil, drop, duration }: ITiming = timing;
    const guardAt: ReturnType<typeof StrikingStance.prepareGuard> =
      StrikingStance.prepareGuard(context.body, { lead });
    const body: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>["body"] =
      context.body;
    const t0: number = context.start;
    const arm: punchCompose.BuildArm = side === "left" ? "leftArm" : "rightArm";
    const contact: punchContact.IContact = punchContact.solve(
      context,
      timing,
      tangent,
      entered,
    );
    const {
      line,
      rotation,
      socket,
      tracker,
      bones,
      solved,
    }: punchContact.IContact = contact;

    // The tracker's corrections arrived by a second since the start, each
    // carried into the step, the wrist at contact and the elbow's hint on
    // its own minimum-jerk window, so the punch is planned on the launch and
    // corrected only as each correction arrives. A feint tracks nothing.
    function corrections(t: number): readonly punchReach.ICorrection[] {
      return p.feint === undefined ? contact.corrected(t0 + t) : [];
    }
    const prepared: readonly punchReach.ICorrection[] = corrections(Infinity);
    function unitsOf(
      displacement: (correction: punchReach.ICorrection) => IAutoMovieVector3,
    ): IAutoMovieSuperposeMinimumJerk.IUnit[] {
      return prepared.map((correction: punchReach.ICorrection) => ({
        displacement: displacement(correction),
        start: correction.start,
        duration: correction.duration,
      }));
    }
    const advanceUnits: IAutoMovieSuperposeMinimumJerk.IUnit[] = unitsOf(
      (c: punchReach.ICorrection): IAutoMovieVector3 => ({
        x: c.advance,
        y: 0,
        z: 0,
      }),
    );
    const hints: IAutoMovieSuperposeMinimumJerk.IUnit[] = unitsOf(
      (c: punchReach.ICorrection): IAutoMovieVector3 => c.hint,
    );
    const advanced: IAutoMovieVector3 = { x: contact.advance, y: 0, z: 0 };
    function step(t: number): number {
      return AutoMovieEngineMotionTrajectory.superposeMinimumJerkPosition(
        advanced,
        advanceUnits,
        t0 + t,
      ).x;
    }
    function hint(t: number): IAutoMovieVector3 {
      return AutoMovieEngineMotionTrajectory.superposeMinimumJerkPosition(
        contact.hint,
        hints,
        t0 + t,
      );
    }

    const origin: IAutoMovieVector3 = bones.get(
      `${side}Hand` as AutoMovieHumanoidBone,
    )!.worldPosition;
    const startRotation: IAutoMovieQuaternion = bones.get(
      `${side}Hand` as AutoMovieHumanoidBone,
    )!.worldRotation;
    const startElbow: IAutoMovieVector3 = bones.get(
      `${side}LowerArm` as AutoMovieHumanoidBone,
    )!.worldPosition;

    // Shares through the punch: out to the contact, back to the guard.
    const { out, back, sag }: punchGeometry.IPhases = punchGeometry.phases(
      shown,
      recoil,
      drop.seconds,
    );
    function walk(advance: (t: number) => number): punchFootwork.IFootwork {
      return punchFootwork.create({
        context,
        timing,
        line,
        advance,
        turn: contact.turn,
        dip: contact.dip,
        fixed,
        out,
        back,
      });
    }
    const footwork: punchFootwork.IFootwork = walk(step);

    // The guard the hand returns to, and the stroke from the launch through
    // the contact back to it, stopping on the struck body's first surface.
    // Solved once here at the punch's end, where every correction that moves
    // the feet has arrived.
    const ended: IAutoMovieHumanLimbGoal = guardAt(footwork.base(duration))[
      arm
    ]!;
    function guardEnd(): IAutoMovieHumanLimbGoal {
      return ended;
    }
    function rotationAt(t: number): IAutoMovieQuaternion {
      return AutoMovieEngineQuaternion.slerp(
        AutoMovieEngineQuaternion.slerp(startRotation, rotation, out(t)),
        startRotation,
        back(t),
      );
    }
    const lag: number = StrikingSkill.lag(context.skill) * shown;

    // A feint is shown to its declared share, never into a person's guard.
    const landed: IAutoMovieVector3 =
      p.feint === undefined
        ? solved.end
        : AutoMovieEngineVector3.lerp(
            origin,
            solved.end,
            StrikingRoom.feint(context, p.at, {
              declared: AutoMovieEngineMotionSampling.minimumJerkShare(p.feint),
              aimed: contact.first,
              origin,
              end: solved.end,
              reach: AutoMovieEngineVector3.length(socket),
              line,
              launch: t0,
            }),
          );
    // The delivery aims where the arm lands on the launch plan, and each
    // correction carries the wrist to where its own solution lands.
    const reached: IAutoMovieVector3 = landed;
    const corrected: IAutoMovieMotionHumanStrikingAim.ITracker = punchCorrected(
      { tracker, contact },
    );
    const units = StrikingStroke.delivery({
      origin,
      impact: reached,
      direction:
        p.feint === undefined
          ? contact.direction
          : AutoMovieEngineVector3.subtract(reached, origin),
      launch: t0 + lag,
      contact: t0 + shown,
      speed: p.feint === undefined ? StrikingSkill.IMPACT_SPEED_SHARE.punch : 1,
      // The fist's own movement reaches the measured peak; the body turns
      // and steps over the whole delivery.
      ...(p.feint === undefined
        ? { peak: StrikingSkill.punchPeak(context.skill) }
        : {}),
    });
    // The stop is the performance's joint resolution of the arm's capsules
    // (`fixed`); the stroke scans nothing itself.
    const stroke: IAutoMovieMotionHumanStrikingStroke.IStroke =
      StrikingStroke.create(
        {
          origin,
          units,
          ...(p.feint === undefined ? { tracker: corrected } : {}),
          contact: t0 + shown,
          back: (): IAutoMovieVector3 => guardEnd().point,
          recoil,
          ...(fixed === undefined ? {} : { fixed }),
        },
        ended.point,
      );

    // The punch's posture for a wrist goal at a second, the arm's elbow and
    // the trunk's turn on a clock (the second itself unless withdrawing),
    // anchored between the arm's launch configuration and its solution at
    // the contact. Each solution's anchor is the arm resolved on it at the
    // contact, its own step under it; the anchor carried at a second
    // follows the corrections arrived by then.
    const launch: IAutoMovieHumanLimbReference = HumanLimbFit.reference(
      context.entry.pose,
      arm,
    );
    // Each reach's arm anchor is fitted once when the geometry is built
    // (`anchors`, below `compose`); a read only looks it up.
    function fitAnchor(reach: punchReach.IReach): IAutoMovieHumanLimbReference {
      const fixedStep: punchFootwork.IFootwork = walk(
        (): number => reach.advance,
      );
      return HumanLimbFit.reference(
        resolveHumanPosture(
          body,
          compose(shown, reach.solved.end, shown, {
            base: fixedStep.base,
            hint: (): IAutoMovieVector3 => reach.hint,
          }),
        ),
        arm,
      );
    }
    function anchor(reach: punchReach.IReach): IAutoMovieHumanLimbReference {
      return anchors.get(reach)!;
    }
    const anchored: (clock: number) => IAutoMovieHumanLimbReference =
      punchAnchored({ anchor, contact, corrections, t0, body, side });
    // The wrist's share of its way from the guard to where the arm lands on
    // the launch plan, on its free path at a clock: the delivery's own reach
    // of the hand, through the contact and held there after.
    const way: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      landed,
      origin,
    );
    const span: number = AutoMovieEngineVector3.dot(way, way);
    function travelled(clock: number): number {
      return clock >= shown || span <= 0
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              AutoMovieEngineVector3.dot(
                AutoMovieEngineVector3.subtract(
                  stroke.free(t0 + clock),
                  origin,
                ),
                way,
              ) / span,
            ),
          );
    }
    // The other hand comes up to its guard from where the entry held it
    // over the delivery: a punch thrown from a guard keeps it, one thrown
    // from a stand raises it, instead of the guard's goal being taken at the
    // launch and the arm thrown out round it.
    const off: BuildOff = arm === "leftArm" ? "rightArm" : "leftArm";
    const offSide: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const offHeld: IAutoMovieHumanLimbGoal | undefined =
      context.entry.posture.limbs[off];
    const shownOff: ReturnType<typeof poseBones> | undefined =
      offHeld === undefined
        ? poseBones(
            body,
            context.entry.pose,
            undefined,
            new Set<AutoMovieHumanoidBone>([
              `${offSide}LowerArm`,
              `${offSide}Hand`,
            ]),
          )
        : undefined;
    const entryOff: IAutoMovieHumanLimbGoal = offHeld ?? {
      point: shownOff!.get(`${offSide}Hand`)!.worldPosition,
      bend: shownOff!.get(`${offSide}LowerArm`)!.worldPosition,
      rotation: shownOff!.get(`${offSide}Hand`)!.worldRotation,
    };
    function raised(
      guard: ReturnType<typeof StrikingStance.guard>,
      clock: number,
    ): ReturnType<typeof StrikingStance.guard> {
      const to: IAutoMovieHumanLimbGoal | undefined = guard[off];
      const w: number = out(clock);
      if (to === undefined || w >= 1) return guard;
      return {
        ...guard,
        [off]: {
          ...to,
          point: AutoMovieEngineVector3.lerp(entryOff.point, to.point, w),
          bend: AutoMovieEngineVector3.lerp(entryOff.bend, to.bend, w),
          ...(entryOff.rotation !== undefined && to.rotation !== undefined
            ? {
                rotation: AutoMovieEngineQuaternion.slerp(
                  entryOff.rotation,
                  to.rotation,
                  w,
                ),
              }
            : {}),
        },
      };
    }
    const compose: (
      t: number,
      end: IAutoMovieVector3,
      clock?: number,
      bare?: punchCompose.IBuildComposeBare,
      source?: Parameters<typeof prepareHumanPoseResolution>[0],
      projection?: ReturnType<typeof prepareHumanPostureProjection>,
    ) => IAutoMovieMotionHumanPosture = punchCompose({
      anchored,
      travelled,
      back,
      footwork,
      raised,
      guardAt,
      startElbow,
      hint,
      arm,
      drop,
      sag,
      rotationAt,
      body,
      side,
      launch,
    });

    // The launch's anchor and each moved correction's, fitted once here: the
    // tracker's every correction (`contact.corrected(Infinity)`) is the set a
    // read over the whole punch can arrive at.
    const anchors: Map<punchReach.IReach, IAutoMovieHumanLimbReference> =
      new Map(
        [
          contact.launched,
          ...prepared
            .filter((c: punchReach.ICorrection): boolean => c.moved)
            .map((c: punchReach.ICorrection): punchReach.IReach => c.reach),
        ].map(
          (
            reach: punchReach.IReach,
          ): [punchReach.IReach, IAutoMovieHumanLimbReference] => [
            reach,
            fitAnchor(reach),
          ],
        ),
      );
    const landing: punchReach.IReach =
      prepared.at(-1)?.reach ?? contact.launched;
    return {
      contacts: footwork.contacts,
      record: {
        limb: side === "left" ? "leftHand" : "rightHand",
        offset: contact.offset,
        planned: tracker.planned,
        // Where the arm lands once every correction has arrived.
        get reached(): IAutoMovieVector3 {
          return AutoMovieEngineVector3.add(landing.solved.end, socket);
        },
        get status(): IAutoMovieMotionHumanStrikingReach.ISolution["status"] {
          return landing.solved.status;
        },
        stop: stroke.stop,
      },
      posture: (
        t: number,
        resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
        projection?: ReturnType<typeof prepareHumanPostureProjection>,
      ): IAutoMovieMotionHumanPosture => {
        const at: number | undefined = stroke.stop(t0 + t);
        if (at === undefined || t <= at - t0)
          return compose(
            t,
            stroke.end(t0 + t),
            t,
            undefined,
            resolution,
            projection,
          );

        // Held for the dwell, then the approach is retraced on a minimum-jerk
        // clock, the wrist carried onto the guard it returns to.
        const s: number = at - t0;
        const { w, clock }: punchGeometry.IReturn = punchGeometry.returned(
          t,
          s,
          duration,
        );
        return compose(
          t,
          AutoMovieEngineVector3.add(
            stroke.free(t0 + clock),
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(guardEnd().point, origin),
              w,
            ),
          ),
          clock,
          undefined,
          resolution,
          projection,
        );
      },
    };
  }
}

/*
 * The alternatives of `BuildOff`'s site.
 */
type BuildOff = "leftArm" | "rightArm";

/*
 * The alternatives of `TimingWhich`'s site.
 */
type TimingWhich = "lead" | "rear";
