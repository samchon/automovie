import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLunge,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropHold,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../../compose/internal/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanLungeChangeTarget,
  prepareHumanLungeChangeClosing,
  prepareHumanLungeChangeHolds,
  humanLungeChangeAdmit,
  type IHumanLungeChangeTimeline,
  type IHumanLungeChangeWindows,
  humanLungeChangeWindows,
  type IHumanLungeChangeTarget,
  humanLungeChangeGrip,
} from "./HumanLungeChange";
import {
  prepareHumanLungeHandsWhip,
  prepareHumanLungeHandsVerify,
  humanLungeHandsPlants,
} from "./HumanLungeHands";
import { type IHumanLungePivotStep } from "./HumanLungePivot";
import { type IHumanLungeStanceStance } from "./HumanLungeStance";
import { prepareHumanMountRiderHold } from "../../rider-placement/mount-transfers/HumanMountRider";
import { HumanRideHands, type IHumanRideHandsMaterialGrip } from "../../rider-placement/riding/HumanRideHands";
import type { IHumanRideHandsHands } from "../../rider-placement/riding/IHumanRideHandsHands";
import { prepareHumanLungeStance } from "./prepareHumanLungeStance";

/*
 * Lunge a horse from the circle's centre (`IAutoMovieMotionHumanLunge`): the
 * handler turns on the spot to face the horse's root as it circles, the line
 * hand on the lunge line where the horse's ride lays it and the whip hand low
 * and aimed at the quarters.
 *
 * The pelvis faces the horse's bearing from the centre between the feet at
 * every second, turning to it from the entry's heading over `transition`; the
 * feet pivot round that centre in steps (`HumanLungePivot`), each foot's ankle
 * and sole turned about the centre on a minimum-jerk share and lifted on a
 * half-sine of `LIFT` of stature while it swings, and the legs reach them
 * through the stance's leg goals (`StrikingStance.legs`). The line hand closes
 * on the horse's line contact as a lead is held (`HumanRideHands`,
 * `HumanMountRider.hold`), the palm on the line; the whip hand holds the whip
 * out to its side at hip height, its shaft turned toward the quarters from the
 * bearing and below level (`HumanLungeHands.whip`). At a change of rein the
 * hands change over (`HumanLungeChange`): the whip hand comes to the line and
 * closes beside the line hand, the line hand takes the whip from it, and each
 * goes out to its new side as the horse's ride carries the line over. Both arms
 * are laid on one planned trajectory (`trajectoryArmGoal`). A pivot step takes two of
 * `step.period`'s swings, one per foot.
 */
export const HumanLunge: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLunge> =
  {
    name: "lungeHorse",
    interrupts: {},
    plan: planHumanLunge,
  };

/*
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLunge>;

/*
 * What one hand reads of the timeline, the whip's aim and the line check at a
 * second, each prepared for the hand.
 */
interface IHandReaders {
  /*
   * The hand's target.
   */
  target: ReturnType<typeof prepareHumanLungeChangeTarget>;

  /*
   * How far its fingers have closed.
   */
  closing: ReturnType<typeof prepareHumanLungeChangeClosing>;

  /*
   * Whether its line window is open.
   */
  holds: ReturnType<typeof prepareHumanLungeChangeHolds>;

  /*
   * The whip's grip for it.
   */
  whip: ReturnType<typeof prepareHumanLungeHandsWhip>;

  /*
   * The line check of the displayed hand.
   */
  verify: ReturnType<typeof prepareHumanLungeHandsVerify>;

  /*
   * The hand's hold on a grip.
   */
  hold: ReturnType<typeof prepareHumanMountRiderHold>;
}

/*
 * Admit the lunge, plan the pivot steps on the horse's bearing, and sample.
 */
function planHumanLunge(context: Context): IAutoMovieMotionHumanActionPlan {
  const {
    on,
    line,
    point = "lead",
    whip,
    change,
    duration,
    transition,
  } = context.params;
  if (transition <= 0 || 2 * transition >= duration)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transition",
      value: transition,
      feasible: null,
      reason: "a lunge needs positive take-up, hold and let-go intervals",
      fix: "Give a transition shorter than half the total seconds.",
    });
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  const rope: IAutoMovieAffordance | undefined = support.prop.affordances?.find(
    (contact: IAutoMovieAffordance): boolean => contact.id === point,
  );
  if (rope?.kind !== "rein" || rope.symmetry !== "round" || (rope.aperture ?? 0) <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: point,
      feasible: null,
      reason: `${on}.${point} does not describe a round line with an actual aperture`,
      fix: "Name the horse's lunge line contact.",
    });
  humanLungeChangeAdmit(change, whip !== undefined, transition, duration);
  const other: AutoMovieHumanSide = line === "left" ? "right" : "left";
  if (whip !== undefined) context.prop(whip);
  const body: Context["body"] = context.body;
  const {
    centre,
    schedule,
    at: stance,
  }: IHumanLungeStanceStance = prepareHumanLungeStance(
    context,
    support,
    duration,
    transition,
  );

  const timeline: IHumanLungeChangeTimeline = {
    line,
    other,
    transition,
    duration,
    ...(change === undefined ? {} : { change }),
  };
  const hands: readonly AutoMovieHumanSide[] =
    whip === undefined ? [line] : [line, other];
  // What each hand's timeline, whip grip and line check read, prepared once.
  function prepareHand(side: AutoMovieHumanSide): IHandReaders {
    return {
      target: prepareHumanLungeChangeTarget(timeline, side),
      closing: prepareHumanLungeChangeClosing(timeline, side),
      holds: prepareHumanLungeChangeHolds(timeline, side),
      whip: prepareHumanLungeHandsWhip(body, side),
      verify: prepareHumanLungeHandsVerify(body, side, `${on}.${point}`),
      hold: prepareHumanMountRiderHold(body, side),
    };
  }
  const readers: Record<AutoMovieHumanSide, IHandReaders> = {
    left: prepareHand("left"),
    right: prepareHand("right"),
  };
  const initial: IAutoMovieRigidTransform = support.frame(context.offset);
  const first: IHumanRideHandsHands = HumanRideHands(
    {
      ...context,
      params: {
        on,
        duration,
        hands: line === "left" ? { left: point } : { right: point },
      },
    },
    on,
    support,
    stance(0, initial),
    initial,
    transition,
  );
  // The other hand takes the line at the change: the side its fingers close over and their closure are read where it takes it, not where the first hand took it.
  const taking: number | undefined =
    change === undefined ? undefined : change + transition;
  const second: IHumanRideHandsHands | undefined =
    taking === undefined ? undefined : prepareSecond(taking);
  function prepareSecond(time: number): IHumanRideHandsHands {
    const offset: number = context.offset + time;
    const horse: IAutoMovieRigidTransform = support.frame(offset);
    return HumanRideHands(
      {
        ...context,
        offset,
        params: {
          on,
          duration: duration - time,
          hands: other === "left" ? { left: point } : { right: point },
        },
      },
      on,
      support,
      stance(time, horse),
      horse,
      transition,
    );
  }
  function gripsAt(
    t: number,
    frame: IAutoMovieRigidTransform,
  ): ReturnType<IHumanRideHandsHands["gripsAt"]> {
    return {
      ...first.gripsAt(t, frame),
      ...(second?.gripsAt(t, frame) ?? {}),
    };
  }
  const closures: IHumanRideHandsHands["closures"] = {
    ...first.closures,
    ...(second?.closures ?? {}),
  };
  // A hand's closed fingers, none while it has none.
  function closed(
    side: AutoMovieHumanSide,
  ): NonNullable<IHumanRideHandsHands["closures"][AutoMovieHumanSide]> {
    return (side === "left" ? closures.left : closures.right) ?? {};
  }
  const windows: IHumanLungeChangeWindows = humanLungeChangeWindows(
    timeline,
    on,
    whip,
  );
  const events: IAutoMovieMotionEvent[] = [
    { name: "lineOn", time: transition },
    { name: "lineOff", time: duration - transition },
    ...(change === undefined
      ? []
      : [
          { name: "changeHands", time: change },
          {
            name: "whipPassed",
            time: (change + 2 * transition),
          },
        ]),
    ...schedule.steps.map(
      (pivot: IHumanLungePivotStep, k: number): IAutoMovieMotionEvent => ({
        name: `pivot${k + 1}`,
        time: pivot.start,
      }),
    ),
  ];
  // The law's goals: each hand on the line or aiming the whip as the timeline has it, the fingers closing on the line and opening over the transitions.
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events,
    contacts: [
      ...windows.contacts,
      ...humanLungeHandsPlants(schedule, duration),
    ],
    hands,
    holds: windows.holds.map(
      (hold: IAutoMovieMotionPropHold): IAutoMovieMotionPropHold =>
        hold.side === other
          ? {
              ...hold,
              ...(context.entry.uses[other] === undefined
                ? {}
                : { use: context.entry.uses[other] }),
            }
          : { ...hold, fingers: closed(line) },
    ),
    posture(t): IAutoMovieMotionHumanPosture {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const film: number = context.offset + clamped;
      const horse: IAutoMovieRigidTransform = support.frame(film);
      const shown: IAutoMovieMotionHumanPosture = stance(clamped, horse);
      const grips: ReturnType<IHumanRideHandsHands["gripsAt"]> = gripsAt(
        film,
        horse,
      );
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: horse.position.x - centre.x,
        y: 0,
        z: horse.position.z - centre.z,
      });
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...shown.limbs,
      };
      const fingers: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const side of hands) {
        const target: IHumanLungeChangeTarget = readers[side].target(clamped);
        const aim: IHumanRideHandsMaterialGrip = readers[side].whip(shown);
        const onLine: IHumanRideHandsMaterialGrip | undefined = grips[side];
        const grip: IHumanRideHandsMaterialGrip =
          onLine === undefined
            ? aim
            : humanLungeChangeGrip(onLine, aim, target, out);
        const held: IAutoMovieMotionHumanMountRider.IHoldResult = readers[
          side
        ].hold(shown, grip, 1, {});
        if (side === "left") limbs.leftArm = held.arm;
        else limbs.rightArm = held.arm;
        const closing: number = readers[side].closing(clamped);
        for (const [bone, shut] of Object.entries(closed(side))) {
          const open: readonly [number, number, number] = shown.joints[
            bone as AutoMovieHumanoidBone
          ] ?? [0, 0, 0];
          // The whip hand's own closure is the one it entered with; the first hand keeps the line's on the whip.
          const weight: number = (side === line ? 1 : target.line) * closing;
          fingers[bone as AutoMovieHumanoidBone] = [
            open[0] + (shut[0] - open[0]) * weight,
            open[1] + (shut[1] - open[1]) * weight,
            open[2] + (shut[2] - open[2]) * weight,
          ];
        }
      }
      const posture: IAutoMovieMotionHumanPosture = {
        ...shown,
        limbs,
        joints: { ...shown.joints, ...fingers },
      };
      return posture;
    },
  };

  // Both arms reach, hold and let go on one planned trajectory.
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    plan: goals,
    side: line,
    span: {
      start: 0,
      ready: transition,
      relax: duration - transition,
      end: duration,
    },
    ...(whip === undefined
      ? {}
      : {
          with: [
            {
              side: other,
              rest: prepareHumanArmAnglesAngles(other)(context.entry.pose),
            },
          ],
        }),
  });

  // The displayed hand, as the trajectory lays it, must lie on the line wherever a hand fully holds it.
  function prepareVerified(
    read: IAutoMovieMotionHumanActionPlan.Read,
    sides: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    if (sides.length === 0) return read;
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const clamped: number = Math.max(0, Math.min(duration, t));
      const holding = sides.filter((side) => readers[side].holds(clamped));
      if (holding.length === 0) return posture;
      const film: number = context.offset + clamped;
      const horse: IAutoMovieRigidTransform = support.frame(film);
      const grips: ReturnType<IHumanRideHandsHands["gripsAt"]> = gripsAt(
        film,
        horse,
      );
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: horse.position.x - centre.x,
        y: 0,
        z: horse.position.z - centre.z,
      });
      for (const side of holding) {
        const target: IHumanLungeChangeTarget = readers[side].target(clamped);
        const onLine: IHumanRideHandsMaterialGrip | undefined = grips[side];
        if (
          onLine === undefined ||
          target.line < 1 ||
          readers[side].closing(clamped) < 1
        )
          continue;
        readers[side].verify(
          posture,
          humanLungeChangeGrip(onLine, onLine, target, out),
          film,
        );
      }
      return posture;
    };
  }
  function verifyPlan(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, preparePosture, ...plan } = source;
    return {
      ...plan,
      goals: source.goals ?? goals,
      posture: prepareVerified(source.posture.bind(source), hands),
      preparePosture(channels): IAutoMovieMotionHumanActionPlan.Read {
        const sides: readonly AutoMovieHumanSide[] = hands.filter(
          (side) =>
            channels.includes(`${side}Arm`) || channels.includes(`${side}Hand`),
        );
        const needed: readonly AutoMovieMotionHumanChannel[] =
          sides.length === 0
            ? channels
            : [...new Set<AutoMovieMotionHumanChannel>([
                ...channels,
                "root",
                "trunk",
                ...sides.map((side) => `${side}Arm` as const),
              ])];
        const read: IAutoMovieMotionHumanActionPlan.Read =
          preparePosture?.call(source, needed) ?? source.posture.bind(source);
        return prepareVerified(read, sides);
      },
      ...(prepare === undefined
        ? {}
        : { prepare: () => verifyPlan(prepare.call(source)) }),
    };
  }
  return verifyPlan(traced);
}
