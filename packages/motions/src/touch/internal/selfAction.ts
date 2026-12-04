import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRange,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { HUMAN_TIMING_PAUSES } from "../../compose/internal/HUMAN_TIMING_PAUSES";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanHandForm } from "../../compose/internal/humanHandForm";
import { humanJointsAdd } from "../../compose/internal/humanJointsAdd";
import { humanJointsChannels } from "../../compose/internal/humanJointsChannels";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import {
  prepareHumanArmObservationReaching,
} from "../../compose/internal/prepareHumanArmObservationReaching";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareHumanRangeDegrees } from "../../internal/reach-range/prepareHumanRangeDegrees";
import { prepareHumanTargetFallback } from "../../compose/internal/prepareHumanTargetFallback";
import { preparePlaceHumanTargetGrid } from "../../compose/internal/preparePlaceHumanTargetGrid";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanHandPlacedTarget,
} from "../../posture/internal/prepareHumanHandPlacedTarget";
import { prepareHumanHandTarget } from "../../posture/internal/prepareHumanHandTarget";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * A whole-body self action while standing: the yawn-and-stretch with both arms
 * overhead, both arms raised in victory, a fist pump, a neck roll and a
 * shoulder roll. The body-directed touches of the same family (pats, rubs,
 * scratches, covers, pain holds) are rows of the `touch` law.
 *
 * Each action is a phrase: the parts rise to their place over the free-space
 * transport of the hand's travel (`humanTimingTransport`), and
 * at least as long as each raised arm's path needs to keep within the audit's
 * travel bound (`humanArmObservationReaching`), or 0.4 s for the
 * head and the shoulders, perform the stroke, hold and return in the rise's
 * time. Each arm's raise, hold and lowering are planned as one trajectory over
 * the clock's instants (`humanArmCarryCarried`), from the entry's
 * angles to a named place of the air (`placeHumanTargetGrid`):
 * overhead above the shoulders for the stretch, palms up; overhead and outside
 * them for victory, the hands fists, as winners raise their arms above the
 * shoulders and away from the body with fists clenched (Hwang and Matsumoto
 * 2014, Motivation and Emotion: medal winners at the 2004 and 2008 Olympic and
 * 2004 Paralympic judo events, blind athletes among them); at eye height a
 * forearm ahead of the shoulder for the fist pump, the forearm rising to it
 * from an elbow near the body; its fist drops a fifth of the arm and rises
 * again `count` times. A neck roll circles the head through a light share of
 * the neck's flexion and lateral range, a shoulder roll circles both shoulder
 * girdles through a light share of theirs. The stretch lasts 6 s in all, the
 * yawn's duration of Provine 1986 (unverified); every other time and size is
 * provisional.
 *
 * Events: the phrase instants.
 */
export namespace selfAction {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "selfAction";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "touch", window: "fromRelax", blend: "smooth" },
        { target: "gesture", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "flinch", window: "anytime", blend: "reflex" },
      ],
    });

  /*
   * The yawn-and-stretch's whole duration, seconds (Provine 1986, unverified).
   */
  export const YAWN: number = 6;

  /*
   * May be performed over a carrier: it claims only the parts it moves.
   */
  export const overlay: boolean = true;

  /*
   * Plan a self action.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the count is not a positive whole number.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanSelfAction.IParams = context.params;
    const body = context.body;
    const kind: IAutoMovieMotionHumanSelfAction.Kind = p.kind;
    const rolls: boolean = kind === "neckRoll" || kind === "shoulderRoll";
    const count: number = p.count ?? (kind === "fistPump" ? 3 : rolls ? 2 : 1);
    AutoMovieMotionHumanRefusal.Bound.whole("count", count);
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const m = body.measure;
    const arm: number = m.upperArm + m.forearm;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;

    // The arms the kind raises: both palms for the stretch, both fists for
    // victory, as the winners' display does (the law's doc names the
    // source), one fist for the pump.
    function prepareRaised(
      side: AutoMovieHumanSide,
      shape: IAutoMovieMotionHumanHand.Shape,
      grid: IAutoMovieMotionHumanTargetGridGrid,
      pump: boolean,
    ): IRaised {
      const angles = prepareHumanArmAnglesAngles(side);
      return {
        side,
        shape,
        pump,
        placed: preparePlaced(body, side, grid, shape, pump),
        angles,
        rest: angles(context.entry.pose),
      };
    }
    const raised: readonly IRaised[] =
      kind === "stretch" || kind === "victory"
        ? (["right", "left"] as const).map(
            (side: AutoMovieHumanSide): IRaised =>
              prepareRaised(
                side,
                kind === "victory" ? "fist" : "flat",
                PLACES[kind],
                false,
              ),
          )
        : kind === "fistPump"
          ? [prepareRaised(p.hand ?? "right", "fist", PLACES.fistPump, true)]
          : [];

    // The rise lasts the free-space transport of the hand's travel, and at
    // least as long as each raised arm's path needs to keep within the
    // audit's travel bound (`humanArmObservationReaching`), from
    // its arm at the entry to the arm on its place.
    const resolve = rolls ? undefined : prepareResolveHumanPosture(body);
    const rise: number =
      rolls
        ? HUMAN_TIMING_PAUSES.beat
        : Math.max(
            humanTimingTransport(arm * 1.5),
            ...raised.map((r: IRaised): number =>
              prepareHumanArmObservationReaching(body, r.side)(
                entry,
                r.rest,
                r.angles(
                  resolve!({
                    ...entry,
                    limbs:
                      r.side === "left"
                        ? { ...entry.limbs, leftArm: r.placed(entry, 0) }
                        : { ...entry.limbs, rightArm: r.placed(entry, 0) },
                  }).pose,
                ),
              ),
            ),
          );
    const attack: number =
      kind === "stretch"
        ? Math.max(0.5, YAWN - 2 * rise)
        : kind === "victory"
          ? HUMAN_TIMING_PAUSES.long
          : count *
            humanTimingSeconds("beat") *
            (kind === "fistPump" ? 1 : 2.5);
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: rise,
        attack,
        hold: HUMAN_TIMING_PAUSES.brief,
        retract: rise,
      }),
      modifiers,
    );
    const weight: (t: number) => number = clock.envelope(RISE, FALL);
    const strokeLinear: (t: number) => number = clock.linear(
      "strokeStart",
      "strokeEnd",
    );

    // Two arms raised over one span are planned on one base, each beside
    // the other at its rest (`IAutoMovieMotionHumanArmCarry.beside`): they
    // rise on their own sides and never share space. Planned one after the
    // other, the right arm was solved beside a left arm at rest and the left
    // beside the right arm's solved trajectory, so the stretch's two arms were
    // not each other's mirror: the little fingers stood 0.24 m apart from
    // their mirror places (measured). As one problem of both arms they
    // mirrored, at several times the cost of two.
    const together: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
      humanArmPlannedTogether(context.handover, true, context.tempo);
    // The pump's fist drops a fifth of the arm and rises again `count` times
    // over the stroke.
    const dip: number = 0.2 * arm * modifiers.extent;
    const waves: number = Math.PI * count;
    const raise = (r: IRaised): IAutoMovieMotionHumanPrimitive[] => [
      humanArmCarryCarried({
        body,
        side: r.side,
        ...(together === undefined ? {} : { beside: together }),
        start: 0,
        end: clock.end,
        rest: r.rest,
        weight,
        // The raise, the hold and the lowering, planned over the clock's
        // instants.
        span: {
          start: clock.time("start"),
          ready: clock.time("ready"),
          relax: clock.time("relax"),
          end: clock.time("end"),
        },
        goal: r.pump
          ? (
              posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieHumanLimbGoal =>
              r.placed(
                posture,
                dip *
                  Math.sin(waves * strokeLinear(t)) ** 2,
              )
          : (
              posture: IAutoMovieMotionHumanPosture,
            ): IAutoMovieHumanLimbGoal => r.placed(posture, 0),
      }),
      humanHandForm(clock, r.side, RISE, FALL, r.shape),
    ];
    const turns: number = 2 * Math.PI * count;
    function circle(
      angles: (cos: number, sin: number) => IAutoMovieMotionHumanJoints.Angles,
    ): IAutoMovieMotionHumanPrimitive {
      const probe: IAutoMovieMotionHumanJoints.Angles = angles(1, 1);
      return humanJointsAdd({
        channels: humanJointsChannels(probe),
        start: 0,
        end: clock.end,
        delta: (t: number): IAutoMovieMotionHumanJoints.Angles => {
          const w: number = weight(t);
          const turn: number = turns * strokeLinear(t);
          return angles(w * Math.cos(turn), w * Math.sin(turn));
        },
      });
    }

    function act(): IAutoMovieMotionHumanPrimitive[] {
      switch (kind) {
        case "stretch":
        case "victory":
        case "fistPump":
          return raised.flatMap(raise);
        case "neckRoll": {
          const flex: number = prepareHumanRangeDegrees("neck", "flexion")(
            "light",
          );
          const side: number = prepareHumanRangeDegrees("neck", "abduction")(
            "light",
          );
          return [
            circle((c: number, s: number) => ({
              neck: [
                flex * c * modifiers.extent,
                side * s * modifiers.extent,
                0,
              ],
            })),
          ];
        }
        case "shoulderRoll": {
          const lift = (
            bone: PlanLiftBone,
            motion: IAutoMovieMotionHumanRange.Motion,
          ): number =>
            prepareHumanRangeDegrees(bone, motion)("light") * modifiers.extent;
          const leftFlexion: number = lift("leftShoulder", "flexion");
          const leftAbduction: number = lift("leftShoulder", "abduction");
          const rightFlexion: number = lift("rightShoulder", "flexion");
          const rightAbduction: number = lift("rightShoulder", "abduction");
          return [
            circle((c: number, s: number) => ({
              leftShoulder: [leftFlexion * c, leftAbduction * s, 0],
              rightShoulder: [rightFlexion * c, rightAbduction * s, 0],
            })),
          ];
        }
      }
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = act();
    return composeMotionHumanAction({
      base: humanBaseUnder(context, clock.end),
      clock,
      primitives,
      contact: "stroke",
    });
  }

  /*
   * Each arm action's place for the right hand (the left mirrors).
   */
  const PLACES: Readonly<
    Record<PLACESEntryItem, IAutoMovieMotionHumanTargetGridGrid>
  > = {
    stretch: { height: "overhead", lateral: "shoulder", distance: "close" },
    victory: { height: "overhead", lateral: "outside", distance: "close" },
    fistPump: { height: "eye", lateral: "outside", distance: "mid" },
  };

  /*
   * Where the pumping arm's elbow hangs, which the fist's forearm rises from:
   * the knuckles face away from it. With the fist a forearm ahead of the
   * shoulder, the whole drop stays within the elbow's flexion range.
   */
  const ELBOW: IAutoMovieMotionHumanTargetGridGrid = {
    height: "shoulder",
    lateral: "outside",
    distance: "near",
  };

  /*
   * The window an action's parts rise over and the one they fall over.
   */
  const RISE: readonly [string, string] = ["start", "ready"];
  const FALL: readonly [string, string] = ["relax", "end"];

  /*
   * A reader of an arm's goal on a posture: the hand laid on its place, dropped
   * by `drop` metres below it.
   */
  function preparePlaced(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    grid: IAutoMovieMotionHumanTargetGridGrid,
    shape: IAutoMovieMotionHumanHand.Shape,
    pump: boolean,
  ): IRaised["placed"] {
    const gridAt = preparePlaceHumanTargetGrid(body, side);
    const hand = prepareHumanTargetFallback(body, gridAt(grid));
    const options: IAutoMovieMotionHumanTarget.IHand = {
      surface: shape === "fist" ? "fist" : "palm",
      shape,
      bend: "raised",
    };
    const goal = prepareHumanArmTargetGoal(body, side);
    if (!pump) {
      const target = prepareHumanHandTarget(
        body,
        side,
        { x: 0, y: -1, z: 0 },
        options,
      );
      return (posture, drop) => {
        const point = hand(posture).point;
        return goal(target(posture, { ...point, y: point.y - drop }));
      };
    }
    const elbow = prepareHumanTargetFallback(body, gridAt(ELBOW));
    const target = prepareHumanHandPlacedTarget(body, side, options);
    return (
      posture: IAutoMovieMotionHumanPosture,
      drop: number,
    ): IAutoMovieHumanLimbGoal => {
      const { point }: IAutoMovieMotionHumanTarget.IPlace = hand(posture);
      return goal(
        target(posture, {
          point: { ...point, y: point.y - drop },
          normal: AutoMovieEngineVector3.subtract(elbow(posture).point, point),
        }),
      );
    };
  }

  /*
   * An arm a kind raises: its side, the hand's shape, whether its fist pumps
   * and its goal on its place.
   */
  interface IRaised {
    angles: ReturnType<typeof prepareHumanArmAnglesAngles>;
    rest: IAutoMovieMotionHumanArmAngles.IAngles;

    /*
     * The arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The hand's shape: flat palms or a fist.
     */
    shape: IAutoMovieMotionHumanHand.Shape;

    /*
     * Whether the fist drops and rises over the stroke.
     */
    pump: boolean;

    /*
     * The arm's goal on a posture, the hand on its place of the air, dropped by
     * metres below it.
     */
    placed: (
      posture: IAutoMovieMotionHumanPosture,
      drop: number,
    ) => IAutoMovieHumanLimbGoal;
  }
}

/*
 * The alternatives of `PlanLiftBone`'s site.
 */
type PlanLiftBone = "leftShoulder" | "rightShoulder";

/*
 * The alternatives of `PLACESEntryItem`'s site.
 */
type PLACESEntryItem = "stretch" | "victory" | "fistPump";
