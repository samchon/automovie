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
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRange,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanHandForm } from "../../compose/internal/humanHandForm";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmObservationReaching } from "../../compose/internal/AutoMovieMotionHumanArmObservation";
import { humanArmTargetGoal } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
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
    const count: number =
      p.count ?? (kind === "fistPump" ? 3 : kind.endsWith("Roll") ? 2 : 1);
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
              grid: PLACES[kind],
              shape: kind === "victory" ? "fist" : "flat",
              pump: false,
            }),
          )
        : kind === "fistPump"
          ? [
              {
                side: p.hand ?? "right",
                grid: PLACES.fistPump,
                shape: "fist",
                pump: true,
              },
            ]
          : [];

    // An arm's goal on a posture: the hand laid on its place, dropped by
    // `drop` metres below it.
    function placed(
      posture: IAutoMovieMotionHumanPosture,
      r: IRaised,
      drop: number,
    ): IAutoMovieHumanLimbGoal {
      const place = humanTargetFallback(
        body,
        posture,
        placeHumanTargetGrid(body, r.side, r.grid),
      );
      return humanArmTargetGoal(
        body,
        r.side,
        humanTargetHand(
          body,
          posture,
          r.side,
          {
            point: { ...place.point, y: place.point.y - drop },
            normal: r.pump
              ? AutoMovieEngineVector3.subtract(
                  humanTargetFallback(
                    body,
                    posture,
                    placeHumanTargetGrid(body, r.side, ELBOW),
                  ).point,
                  place.point,
                )
              : { x: 0, y: -1, z: 0 },
          },
          {
            surface: r.shape === "fist" ? "fist" : "palm",
            shape: r.shape,
            bend: "raised",
          },
        ),
      );
    }

    // The rise lasts the free-space transport of the hand's travel, and at
    // least as long as each raised arm's path needs to keep within the
    // audit's travel bound (`humanArmObservationReaching`), from
    // its arm at the entry to the arm on its place.
    const rise: number =
      kind === "neckRoll" || kind === "shoulderRoll"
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
                    limbs: {
                      ...entry.limbs,
                      [`${r.side}Arm`]: placed(entry, r, 0),
                    },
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
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];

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
    function raise(r: IRaised): void {
      const side: AutoMovieHumanSide = r.side;
      primitives.push(
        humanArmCarryCarried({
          body,
          side,
          ...(together === undefined ? {} : { beside: together }),
          from: 0,
          to: clock.duration,
          rest: humanArmAnglesAngles(context.entry.pose, side),
          weight: (seconds: number): number =>
            clock.envelope(["start", "ready"], ["relax", "end"], seconds),
          // The raise, the hold and the lowering, planned over the clock's
          // instants.
          span: {
            start: clock.at("start"),
            ready: clock.at("ready"),
            relax: clock.at("relax"),
            end: clock.at("end"),
          },
          // The pump's fist drops a fifth of the arm and rises again
          // `count` times over the stroke.
          goal: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieHumanLimbGoal =>
            placed(
              posture,
              r,
              r.pump
                ? 0.2 *
                    arm *
                    modifiers.extent *
                    Math.sin(
                      Math.PI *
                        count *
                        clock.linear("strokeStart", "strokeEnd", seconds),
                    ) **
                      2
                : 0,
            ),
        }),
        humanHandForm(
          clock,
          side,
          ["start", "ready"],
          ["relax", "end"],
          r.shape,
        ),
      );
    }
    function circle(
      angles: (cos: number, sin: number) => IAutoMovieMotionHumanJoints.Angles,
    ): IAutoMovieMotionHumanPrimitive {
      const probe: IAutoMovieMotionHumanJoints.Angles = angles(1, 1);
      return humanJointsAdd({
        channels: humanJointsChannels(probe),
        from: 0,
        to: clock.duration,
        delta: (seconds: number): IAutoMovieMotionHumanJoints.Angles => {
          const w: number = clock.envelope(
            ["start", "ready"],
            ["relax", "end"],
            seconds,
          );
          const phase: number =
            2 *
            Math.PI *
            count *
            clock.linear("strokeStart", "strokeEnd", seconds);
          return angles(w * Math.cos(phase), w * Math.sin(phase));
        },
      });
    }

    switch (kind) {
      case "stretch":
      case "victory":
      case "fistPump":
        raised.forEach(raise);
        break;
      case "neckRoll": {
        const flex: number = humanRangeDegrees(
          "neck",
          "flexion",
          "light",
        );
        const side: number = humanRangeDegrees(
          "neck",
          "abduction",
          "light",
        );
        primitives.push(
          circle((c: number, s: number) => ({
            neck: [flex * c * modifiers.extent, side * s * modifiers.extent, 0],
          })),
        );
        break;
      }
      case "shoulderRoll": {
        function lift(
          bone: PlanLiftBone,
          motion: IAutoMovieMotionHumanRange.Motion,
        ): number {
          return (
            humanRangeDegrees(bone, motion, "light") *
            modifiers.extent
          );
        }
        primitives.push(
          circle((c: number, s: number) => ({
            leftShoulder: [
              lift("leftShoulder", "flexion") * c,
              lift("leftShoulder", "abduction") * s,
              0,
            ],
            rightShoulder: [
              lift("rightShoulder", "flexion") * c,
              lift("rightShoulder", "abduction") * s,
              0,
            ],
          })),
        );
        break;
      }
    }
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
   * An arm a kind raises: its side, its place, the hand's shape and whether its
   * fist pumps.
   */
  interface IRaised {
    /*
     * The arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The place of the air the hand goes to.
     */
    grid: IAutoMovieMotionHumanTargetGridGrid;

    /*
     * The hand's shape: flat palms or a fist.
     */
    shape: IAutoMovieMotionHumanHand.Shape;

    /*
     * Whether the fist drops and rises over the stroke.
     */
    pump: boolean;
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
