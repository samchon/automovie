import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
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
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanHandForm } from "../../compose/internal/humanHandForm";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmObservationReaching } from "../../compose/internal/humanArmObservationReaching";
import { humanArmTargetGoal } from "../../compose/internal/humanArmTargetGoal";
import { humanJointsAdd } from "../../compose/internal/humanJointsAdd";
import { humanJointsChannels } from "../../compose/internal/humanJointsChannels";
import { humanRangeDegrees } from "../../compose/internal/humanRangeDegrees";
import { humanTargetFallback } from "../../compose/internal/humanTargetFallback";
import { humanTargetHand } from "../../compose/internal/humanTargetHand";
import { placeHumanTargetGrid } from "../../compose/internal/placeHumanTargetGrid";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionManner } from "../../compose/internal/motionManner";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { HUMAN_TIMING_PAUSES } from "../../compose/internal/HUMAN_TIMING_PAUSES";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";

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
    const raised: readonly IRaised[] =
      kind === "stretch" || kind === "victory"
        ? (["right", "left"] as const).map(
            (side: AutoMovieHumanSide): IRaised => ({
              side,
              shape: kind === "victory" ? "fist" : "flat",
              pump: false,
              placed: preparePlaced(
                body,
                side,
                PLACES[kind],
                kind === "victory" ? "fist" : "flat",
                false,
              ),
            }),
          )
        : kind === "fistPump"
          ? [
              {
                side: p.hand ?? "right",
                shape: "fist",
                pump: true,
                placed: preparePlaced(
                  body,
                  p.hand ?? "right",
                  PLACES.fistPump,
                  "fist",
                  true,
                ),
              },
            ]
          : [];

    // The rise lasts the free-space transport of the hand's travel, and at
    // least as long as each raised arm's path needs to keep within the
    // audit's travel bound (`humanArmObservationReaching`), from
    // its arm at the entry to the arm on its place.
    const rise: number =
      rolls
        ? HUMAN_TIMING_PAUSES.beat
        : Math.max(
            humanTimingTransport(arm * 1.5),
            ...raised.map((r: IRaised): number =>
              humanArmObservationReaching(
                body,
                entry,
                r.side,
                humanArmAnglesAngles(context.entry.pose, r.side),
                humanArmAnglesAngles(
                  resolveHumanPosture(body, {
                    ...entry,
                    limbs:
                      r.side === "left"
                        ? { ...entry.limbs, leftArm: r.placed(entry, 0) }
                        : { ...entry.limbs, rightArm: r.placed(entry, 0) },
                  }).pose,
                  r.side,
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
    const weight = (t: number): number => clock.envelope(RISE, FALL, t);

    // Two arms raised over one span are planned on one base, each beside
    // the other at its rest (`IAutoMovieMotionHumanArmCarry.beside`): they
    // rise on their own sides and never share space. Planned one after the
    // other, the right arm was solved beside a left arm at rest and the left
    // beside the right arm's solved trajectory, so the stretch's two arms were
    // not each other's mirror: the little fingers stood 0.24 m apart from
    // their mirror places (measured). As one problem of both arms they
    // mirrored, at several times the cost of two.
    const together: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
      humanArmPlannedTogether(
        context.handover,
        true,
        context.tempo,
      );
    // The pump's fist drops a fifth of the arm and rises again `count` times
    // over the stroke.
    const dip: number = 0.2 * arm * modifiers.extent;
    const waves: number = Math.PI * count;
    const raise = (r: IRaised): IAutoMovieMotionHumanPrimitive[] => [
      humanArmCarryCarried({
        body,
        side: r.side,
        ...(together === undefined ? {} : { beside: together }),
        from: 0,
        to: clock.duration,
        rest: humanArmAnglesAngles(context.entry.pose, r.side),
        weight,
        // The raise, the hold and the lowering, planned over the clock's
        // instants.
        span: {
          start: clock.at("start"),
          ready: clock.at("ready"),
          relax: clock.at("relax"),
          end: clock.at("end"),
        },
        goal: r.pump
          ? (
              posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieHumanLimbGoal =>
              r.placed(
                posture,
                dip *
                  Math.sin(
                    waves * clock.linear("strokeStart", "strokeEnd", t),
                  ) **
                    2,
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
        from: 0,
        to: clock.duration,
        delta: (t: number): IAutoMovieMotionHumanJoints.Angles => {
          const w: number = weight(t);
          const turn: number =
            turns * clock.linear("strokeStart", "strokeEnd", t);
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
          const flex: number = humanRangeDegrees("neck", "flexion", "light");
          const side: number = humanRangeDegrees("neck", "abduction", "light");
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
            humanRangeDegrees(bone, motion, "light") * modifiers.extent;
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
      base: humanBaseUnder(context, clock.duration),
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
    const hand: IAutoMovieMotionHumanTarget.IDefault = placeHumanTargetGrid(
      body,
      side,
      grid,
    );
    const options: IAutoMovieMotionHumanTarget.IHand = {
      surface: shape === "fist" ? "fist" : "palm",
      shape,
      bend: "raised",
    };
    const elbow: IAutoMovieMotionHumanTarget.IDefault | undefined = pump
      ? placeHumanTargetGrid(body, side, ELBOW)
      : undefined;
    const normal: (
      posture: IAutoMovieMotionHumanPosture,
      point: IAutoMovieVector3,
    ) => IAutoMovieVector3 =
      elbow === undefined
        ? (): IAutoMovieVector3 => ({ x: 0, y: -1, z: 0 })
        : (
            posture: IAutoMovieMotionHumanPosture,
            point: IAutoMovieVector3,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(
              humanTargetFallback(body, posture, elbow).point,
              point,
            );
    return (
      posture: IAutoMovieMotionHumanPosture,
      drop: number,
    ): IAutoMovieHumanLimbGoal => {
      const { point }: IAutoMovieMotionHumanTarget.IPlace = humanTargetFallback(
        body,
        posture,
        hand,
      );
      return humanArmTargetGoal(
        body,
        side,
        humanTargetHand(
          body,
          posture,
          side,
          {
            point: { ...point, y: point.y - drop },
            normal: normal(posture, point),
          },
          options,
        ),
      );
    };
  }

  /*
   * An arm a kind raises: its side, the hand's shape, whether its fist pumps
   * and its goal on its place.
   */
  interface IRaised {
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
