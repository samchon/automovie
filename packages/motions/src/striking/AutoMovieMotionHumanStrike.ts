import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFlight } from "../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFoot } from "../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { STRIKING_RANGES } from "./internal/STRIKING_RANGES";
import { STRIKING_STANCE } from "./internal/STRIKING_STANCE";

const GUARD_FORM: number = 0.6;
const KNEE_DELIVERY_SHARE: number = (0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02);
const PUNCH_TURN: Readonly<Record<IAutoMovieMotionHumanPunch.Hand, number>> = {
  rear: 2 * STRIKING_STANCE.turn,
  lead: -STRIKING_STANCE.turn,
};
const CLOSE_TURN: Readonly<Record<
  IAutoMovieMotionHumanCloseStrike.Technique,
  Readonly<Record<"lead" | "rear", number>>
>> = {
  horizontalElbow: { rear: 50, lead: -40 },
  risingElbow: { rear: 30, lead: -24 },
  descendingElbow: { rear: 20, lead: -16 },
  spinningElbow: { rear: 0, lead: 0 },
  spinningBackfist: { rear: 0, lead: 0 },
  headbutt: { rear: 0, lead: 0 },
};
const FOOT_TURN: Readonly<Record<IAutoMovieMotionHumanFootStrike.Technique, number>> = {
  side: 90,
  back: 180,
  hook: 0,
  crescent: 0,
  axe: 0,
  stomp: 0,
  sweep: 0,
};

/**
 * The striking templates: the fighting stance and the strikes thrown from it.
 * Each returns its prepared motion; its descriptor is its row of
 * `AutoMovieMotionHumanStrikeTable`.
 */
export namespace AutoMovieMotionHumanStrike {
  /**
   * Play the stage footwork between two floor marks.
   *
   * @mechanics delegated
   */
  export function stageBladeFootwork(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["stageBladeFootwork"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "stageBladeFootwork",
        params: context.params,
      }),
    );
  }

  /**
   * Play the staged blade's guard.
   *
   * @mechanics delegated
   */
  export function enGarde(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["enGarde"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "enGarde",
        params: context.params,
      }),
    );
  }

  /**
   * Play the staged opening cut.
   *
   * @mechanics delegated
   */
  export function cut(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["cut"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "cut",
        params: context.params,
      }),
    );
  }

  /**
   * Play the staged lunge.
   *
   * @mechanics delegated
   */
  export function lunge(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["lunge"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "lunge",
        params: context.params,
      }),
    );
  }

  /**
   * Play a parry of the action named by the scene.
   *
   * @mechanics delegated
   */
  export function parry(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["parry"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "parry",
        params: context.params,
      }),
    );
  }

  /**
   * Play the parry and keep its staged hold.
   *
   * @mechanics delegated
   */
  export function bind(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["bind"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "bind",
        params: context.params,
      }),
    );
  }

  /**
   * Play the staged reply after a parry.
   *
   * @mechanics delegated
   */
  export function riposte(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["riposte"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "riposte",
        params: context.params,
      }),
    );
  }

  /**
   * Keep the staged blade at the place where the named parry left it.
   *
   * @mechanics delegated
   */
  export function taken(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["taken"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      AutoMovieMotionHumanWeapon.stageBlade(context, {
        type: "taken",
        params: context.params,
      }),
    );
  }

  /**
   * Step in the stance's forward, back or sideways direction with both hands
   * keeping the guard. The foot on the side of travel moves first, and the
   * far foot follows to restore the stance without crossing.
   *
   * Each step takes `step.period`, with its two feet moving in sequence. A
   * turn without travel pivots on the lead foot, and a lead change mirrors
   * the last landing. An interrupted step's airborne foot lands first.
   *
   * @param context The occurrence, with the direction and optional length,
   *   count, turn, lead change and guard style.
   * @returns The prepared motion and its cuts to other guard actions.
   * @mechanics delegated
   */
  export function step(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...AutoMovieMotionHumanGuard.prepareStep(context),
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "step", window: "anytime", blend: 0.1 },
          { target: "guard", window: "anytime", blend: 0.15 },
          { target: "punch", window: "anytime", blend: 0.1 },
          { target: "kick", window: "anytime", blend: 0.1 },
          { target: "defend", window: "anytime", blend: 0.1 },
        ],
      }),
    });
  }

  /**
   * Take the fighting stance and hold it.
   *
   * The feet step to the stance's places, the root sinks and turns, the chin
   * tucks and the stance bounces (`AutoMovieMotionHumanGuard.take`), while both
   * fists close and come up to the guard (`AutoMovieMotionHumanGuard.hold`,
   * `AutoMovieMotionHumanHand.shape`). The stance sets in `form`, 0.6 s, about
   * two of a fighter's footwork steps (provisional, missing: a measured time to
   * take a fighting stance); the guard holds through `set`, for the rest of
   * `duration` (1 s when absent).
   *
   * Events: `set` as the stance is taken.
   *
   * @param context The occurrence, with the stance's `stance` (`orthodox` leads
   *   with the left foot; the entry's lead when absent), `facing` and `style`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `duration`) for a
   *   duration under the 0.6 s the stance takes; give 0.6 s or more.
   * @mechanics delegated
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanGuard.IParams = context.params;
    const duration: number = AutoMovieMotionHumanRefusal.Bound.least(
      "duration",
      p.duration ?? 1,
      GUARD_FORM,
      "s",
    );
    const lead: AutoMovieHumanSide | undefined =
      p.stance === undefined
        ? undefined
        : p.stance === "orthodox"
          ? "left"
          : "right";
    const phases: IAutoMovieMotionHumanPhases<"form" | "set" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "form", length: GUARD_FORM, event: false },
          {
            name: "set",
            length: AutoMovieMotionHumanPhases.fit(duration, GUARD_FORM).remaining,
          },
        ],
      });
    const stance: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanGuard.take(context, {
        phases,
        start: "start",
        end: "set",
        ...(lead === undefined ? {} : { lead }),
        ...(p.facing === undefined
          ? {}
          : { facing: AutoMovieMotionHumanFrame.of(context, { target: p.facing }) }),
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "guard", window: "anytime", blend: 0.15 },
          { target: "punch", window: "anytime", blend: 0.1 },
          { target: "kick", window: "anytime", blend: 0.1 },
          { target: "defend", window: "anytime", blend: 0.1 },
          { target: "step", window: "anytime", blend: 0.1 },
        ],
      }),
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        stance,
        AutoMovieMotionHumanGuard.hold(
          AutoMovieMotionHumanAuthoring.over(context, [stance]),
          {
            phases,
            start: "start",
            ready: "set",
            end: "end",
            ...(lead === undefined ? {} : { lead }),
            ...(p.style === undefined ? {} : { style: p.style }),
          },
        ),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side: "left",
          shape: "fist",
          start: "start",
        }),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side: "right",
          shape: "fist",
          start: "start",
        }),
      ],
    });
  }

  /**
   * Drive a knee into a target from the stance, or from a clinch on a person.
   *
   * The thigh lifts through 60 % of the way out and the hips drive in through
   * the rest (provisional reading of the clinch knee), the knee landing at the
   * chamber's share of the kick's delivery (Gavagan and Sayers 2017: the
   * preparation 0.074 s and the chamber, 14 % of the 1.02 s execution, over
   * those and the 11 % extension), read at the performer's skill; it recoils
   * over the kick's recoil (`AutoMovieMotionHumanWeapon.strike`). The trunk
   * leans 10° back from the target at the contact (provisional readings of
   * coaching photographs). On a person both palms clinch the neck's far sides
   * from `drive` to `impact`; else the gloves hold the guard.
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and
   * `recovered` (`end`).
   *
   * @param context The occurrence, with the target `at` and the `leg` (`lead`
   *   or `rear`, the rear when absent).
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) for a target
   *   of kind `none`; aim the knee at a person, a prop or a point.
   * @mechanics delegated
   */
  export function knee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnee.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanKnee.IParams = context.params;
    if (p.at.kind === "none")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: p.at.kind,
        reason: "a knee strike lands on something within the thigh's reach",
        fix: "aim the knee at a person, a prop or a point",
      });
    const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
      context,
    );
    const side: AutoMovieHumanSide = p.leg === "lead"
      ? stance.lead
      : stance.rear;
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
      context,
      {
        target: p.at,
        facing: "entry",
      },
    );
    const kick: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.kickDelivery,
    }).value;
    const [delivery] = AutoMovieMotionHumanPhases.partition(kick, [
      KNEE_DELIVERY_SHARE,
    ]);
    const [lift, drive] = AutoMovieMotionHumanPhases.partition(
      delivery,
      [0.6, 0.4],
    );
    const phases: IAutoMovieMotionHumanPhases<
      "lift" | "drive" | "impact" | "start" | "end" | "launch" | "recovered"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: lift, event: false },
        { name: "drive", length: drive, event: false },
        {
          name: "impact",
          length: { type: "range", range: STRIKING_RANGES.kickRecoil },
        },
      ],
      names: { start: "launch", end: "recovered" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {},
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanWeapon.strike(context, {
          phases,
          limb: `${side}Leg`,
          effector: { type: "knee", side },
          target,
          outcome: p.at.kind === "person" ? { type: "stop" } : { type: "land" },
          peak: STRIKING_RANGES.kickPeak,
          start: "start",
          time: "impact",
          end: "end",
        }),
        AutoMovieMotionHumanTrunk.lean(context, {
          phases,
          toward: { type: "target", target, away: true },
          angle: 10,
          start: "start",
          end: "end",
          rise: AutoMovieMotionHumanPhases.span(phases, "start", "impact"),
          fall: AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
        }),
        ...(p.at.kind === "person"
          ? [
              AutoMovieMotionHumanReach.arm(context, {
                phases,
                side: "left",
                stages: [
                  {
                    type: "goal",
                    goal: {
                      effector: { type: "hand", side: "left", surface: "palm" },
                      target: AutoMovieMotionHumanFrame.of(context, {
                        target: { kind: "person", subject: p.at.subject, region: "neckRight" },
                      }),
                      align: "contact",
                      track: "live",
                    },
                    start: "drive",
                    end: "impact",
                  },
                ],
                start: "start",
                back: "end",
              }),
              AutoMovieMotionHumanReach.arm(context, {
                phases,
                side: "right",
                stages: [
                  {
                    type: "goal",
                    goal: {
                      effector: { type: "hand", side: "right", surface: "palm" },
                      target: AutoMovieMotionHumanFrame.of(context, {
                        target: { kind: "person", subject: p.at.subject, region: "neckLeft" },
                      }),
                      align: "contact",
                      track: "live",
                    },
                    start: "drive",
                    end: "impact",
                  },
                ],
                start: "start",
                back: "end",
              }),
            ]
          : [
              AutoMovieMotionHumanGuard.hold(context, {
                phases,
                start: "start",
                end: "end",
                lead: stance.lead,
              }),
            ]),
      ],
      decisive: "impact",
    });
  }

  /**
   * Throw a punch or a close hand strike at a target and recover to the guard.
   *
   * The hand's surface is driven onto the target and back
   * (`AutoMovieMotionHumanWeapon.strike`) while the other glove keeps the guard.
   * The trunk turns to carry the striking shoulder: a rear hand by twice the
   * stance's turn, square and past, a lead hook by that turn the other way. A
   * rear hand thrown in place pivots the rear foot on its ball. A target out of
   * the arm's reach is met by the lead foot stepping in and the rear dragged
   * after it, the stepping jab; a feint never steps. A foot the entry leaves in
   * the air lands by mid-delivery when no step takes it.
   *
   * The elbow at the contact follows the technique (IBA coaching manual, pp. 42
   * to 45): level for a hook, tucked for an uppercut, in front for a hammerfist
   * and at the least strain for the rest. The delivery is
   * `AutoMovieMotionHumanGuard.delivery`'s and the recovery the skill's
   * (`STRIKING_RANGES`); a combination leaves a punch at least 0.12 s
   * (provisional, missing: a measured shortest delivery in a combination), and a
   * miss passes 0.15 m clear (Liles, stage combat).
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and
   * `recovered` (`end`).
   *
   * @param context The occurrence, with the target `at`, the `technique`, the
   *   `hand` (`rear` for an uppercut and `lead` otherwise when absent), the
   *   `accuracy` and a `feint` share.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `feint`) for a feint
   *   outside (0, 1); show part of the delivery, such as 0.4. Otherwise as
   *   `AutoMovieMotionHumanWeapon.strike` refuses.
   * @mechanics delegated
   */
  export function punch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanPunch.IParams = context.params;
    if (p.feint !== undefined && !(p.feint > 0 && p.feint < 1))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "feint",
        value: p.feint,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
        reason: `a feint shows ${p.feint} of the delivery`,
        fix: "give a feint share between 0 and 1",
      });
    const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
      context,
    );
    const hand: IAutoMovieMotionHumanPunch.Hand =
      p.hand ?? (p.technique === "uppercut" ? "rear" : "lead");
    const side: AutoMovieHumanSide = stance[hand];
    const effector: IAutoMovieMotionHumanEffector = {
      type: "hand",
      side,
      surface:
        p.technique === "palmHeel"
          ? "palm"
          : p.technique === "backfist"
            ? "handBack"
            : "fist",
    };
    const target: IAutoMovieMotionFrameTarget =
      p.at.kind === "none"
        ? AutoMovieMotionHumanGuard.opponent(context)
        : AutoMovieMotionHumanFrame.of(context, {
            target: p.at,
            facing: "entry",
          });
    const before: Partial<IAutoMovieMotionHumanPunch.IParams> | undefined =
      context.entry.from?.params;
    const delivery: number = AutoMovieMotionHumanGuard.delivery(context, {
      family: "punch",
      contact: "impact",
      side,
      target,
      same:
        hand ===
        (before?.hand ?? (before?.technique === "uppercut" ? "rear" : "lead")),
      lone: STRIKING_RANGES.punchDelivery,
      intervals: {
        same: STRIKING_RANGES.punchSame,
        alternating: STRIKING_RANGES.punchAlternating,
      },
      least: 0.12,
    });
    const recovery: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.punchRecovery,
    }).value;
    const [drive] = AutoMovieMotionHumanPhases.partition(delivery, [0.5]);
    const [back] = AutoMovieMotionHumanPhases.partition(recovery, [0.5]);
    const phases: IAutoMovieMotionHumanPhases<
      "deliver" | "drive" | "impact" | "return" | "start" | "end" | "launch" | "recovered"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "deliver", length: drive, event: false },
        { name: "drive", length: drive, event: false },
        { name: "impact", length: back },
        { name: "return", length: back, event: false },
      ],
      names: { start: "launch", end: "recovered" },
    });
    const travel: IAutoMovieVector3 =
      p.feint === undefined
        ? AutoMovieMotionHumanGuard.advance(context, { side, effector, target })
        : { x: 0, y: 0, z: 0 };
    const steps: boolean = travel.x !== 0 || travel.z !== 0;
    const airborne: boolean =
      !context.entry.feet.left.planted || !context.entry.feet.right.planted;
    const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
      context,
      {
        phases,
      },
    );
    const body: readonly IAutoMovieMotionHumanPreparedPart[] = [
      ...(steps
        ? [
            AutoMovieMotionHumanStep.shuffle(context, {
              phases,
              travel,
              first: stance.lead,
              start: "start",
              end: "impact",
              follow: { type: "drag", start: "drive", end: "return" },
            }),
          ]
        : airborne
          ? [
              AutoMovieMotionHumanStep.shuffle(context, {
                phases,
                travel,
                start: "start",
                end: "drive",
              }),
            ]
          : []),
      ...(hand === "rear" || p.technique === "hook"
        ? [
            AutoMovieMotionHumanTrunk.turn(context, {
              phases,
              by: {
                type: "yaw",
                degrees: AutoMovieMotionHumanGuard.yaw(PUNCH_TURN[hand], stance.rear),
              },
              start: "start",
              end: "end",
              rise: AutoMovieMotionHumanPhases.span(phases, "start", "impact"),
              fall: AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
            }),
          ]
        : []),
      ...(hand === "rear" && !steps && !airborne
        ? [
            AutoMovieMotionHumanFoot.pivot(context, {
              phases,
              side: stance.rear,
              point: "ball",
              yaw: -STRIKING_STANCE.rearToe,
              start: "start",
              end: "impact",
            }),
            AutoMovieMotionHumanFoot.pivot(context, {
              phases,
              side: stance.rear,
              point: "ball",
              yaw: STRIKING_STANCE.rearToe,
              start: "impact",
              end: "end",
            }),
          ]
        : []),
    ];
    const over: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
      context,
      [base, ...body],
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "punch",
            window: { start: "impact", end: 1 },
            blend: 0.12,
            keep: ["stanceFoot"],
          },
        ],
      }),
      phases,
      base,
      parts: [
        ...body,
        AutoMovieMotionHumanWeapon.strike(over, {
          phases,
          limb: `${side}Arm`,
          effector,
          target,
          outcome:
            p.feint !== undefined
              ? { type: "feint", share: p.feint }
              : p.accuracy === "graze"
                ? { type: "graze" }
                : p.accuracy === "miss"
                  ? { type: "miss", clearance: 0.15 }
                  : p.at.kind === "person"
                    ? { type: "stop" }
                    : { type: "land" },
          peak: STRIKING_RANGES.punchPeak,
          start: "start",
          time: "impact",
          end: "end",
          bend:
            p.technique === "hook"
              ? { type: "forearmLevel" }
              : p.technique === "uppercut"
                ? { type: "preset", preset: "tucked" }
                : p.technique === "hammerfist"
                  ? { type: "preset", preset: "front" }
                  : { type: "strain" },
          ...(typeof p.accuracy === "object"
            ? { aim: { x: p.accuracy.x, z: p.accuracy.z } }
            : {}),
        }),
        AutoMovieMotionHumanGuard.hold(over, {
          phases,
          start: "start",
          end: "end",
          lead: stance.lead,
          sides: [hand === "lead" ? stance.rear : stance.lead],
        }),
      ],
      decisive: "impact",
    });
  }

  /**
   * Strike at close range with an elbow, a spinning backfist or the forehead.
   *
   * One template for every close strike; pass `technique`:
   *
   * - `horizontalElbow`, `risingElbow`, `descendingElbow`: the `arm`'s elbow
   *   driven onto the target with the arm folded
   *   (`AutoMovieMotionHumanWeapon.strike`), the trunk turning the striking
   *   shoulder forward 50°, 30° or 20° for the rear arm and 0.8 of it back for
   *   the lead (provisional readings of the coached hook and uppercut turns,
   *   missing: a measured trunk rotation for each elbow strike);
   * - `spinningElbow`, `spinningBackfist`: the body pivots a whole turn on the
   *   lead foot's ball over 4/3 of the delivery
   *   (`AutoMovieMotionHumanStep.shuffle`), the striking arm at the guard,
   *   then the elbow or the back of the hand lands in the last 2/3;
   * - `headbutt`: the forehead driven onto the target by the trunk's hinge
   *   from `drive`; on a person both palms clinch the neck's far sides from
   *   `drive` through `hold`.
   *
   * The delivery and the recovery are the punch's, read at the performer's
   * skill (`STRIKING_RANGES`); the recovery's first 0.4 holds a headbutt's
   * neck. The other glove holds the guard.
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and `recovered`
   * (`end`).
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `arm` (`lead` or `rear`, the rear when absent) and a `feint` share.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `feint`) for a
   *   share outside (0, 1), and (axis `at`) for a target of kind `none`; aim
   *   the strike at a person, a prop or a point.
   * @mechanics delegated
   */
  export function closeStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanCloseStrike.IParams = context.params;
    if (p.feint !== undefined && !(p.feint > 0 && p.feint < 1))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "feint",
        value: p.feint,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
        reason: `a feint shows ${p.feint} of the delivery`,
        fix: "give a feint share between 0 and 1",
      });
    if (p.at.kind === "none")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: p.at.kind,
        reason: "a close strike lands on something within the forearm's length",
        fix: "aim the strike at a person, a prop or a point",
      });
    const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
      context,
    );
    const side: AutoMovieHumanSide = p.arm === "lead"
      ? stance.lead
      : stance.rear;
    const spinning: boolean =
      p.technique === "spinningElbow" || p.technique === "spinningBackfist";
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
      context,
      {
        target: p.at,
        facing: "entry",
      },
    );
    const delivery: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.punchDelivery,
    }).value;
    const recovery: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.punchRecovery,
    }).value;
    const [turning, take, drive] = AutoMovieMotionHumanPhases.partition(
      delivery,
      spinning ? [4 / 3, 0, 2 / 3] : [0, 0.5, 0.5],
    );
    const [impact, hold] = AutoMovieMotionHumanPhases.partition(
      recovery,
      [0.4, 0.6],
    );
    const phases: IAutoMovieMotionHumanPhases<
      "turn" | "take" | "drive" | "impact" | "hold" | "start" | "end" | "launch" | "recovered"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "turn", length: turning, event: false },
        { name: "take", length: take, event: false },
        { name: "drive", length: drive, event: false },
        { name: "impact", length: impact },
        { name: "hold", length: hold, event: false },
      ],
      names: { start: "launch", end: "recovered" },
    });
    const turn: number = AutoMovieMotionHumanGuard.yaw(
      CLOSE_TURN[p.technique][p.arm === "lead" ? "lead" : "rear"],
      stance.rear,
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "closeStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
          { target: "punch", window: { start: "impact", end: 1 }, blend: 0.12 },
        ],
      }),
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        ...(p.technique === "headbutt"
          ? [
              AutoMovieMotionHumanWeapon.strike(context, {
                phases,
                effector: { type: "head", point: "forehead" },
                target,
                outcome:
                  p.feint !== undefined ? { type: "feint", share: p.feint } : { type: "land" },
                peak: STRIKING_RANGES.punchPeak,
                start: "drive",
                time: "impact",
                end: "end",
              }),
              ...(p.at.kind === "person"
                ? [
                    AutoMovieMotionHumanReach.arm(context, {
                      phases,
                      side: "left",
                      stages: [
                        {
                          type: "goal",
                          goal: {
                            effector: { type: "hand", side: "left", surface: "palm" },
                            target: AutoMovieMotionHumanFrame.of(context, {
                              target: { kind: "person", subject: p.at.subject, region: "neckRight" },
                            }),
                            align: "contact",
                            track: "live",
                          },
                          start: "drive",
                          end: "hold",
                        },
                      ],
                      start: "start",
                      back: "end",
                    }),
                    AutoMovieMotionHumanReach.arm(context, {
                      phases,
                      side: "right",
                      stages: [
                        {
                          type: "goal",
                          goal: {
                            effector: { type: "hand", side: "right", surface: "palm" },
                            target: AutoMovieMotionHumanFrame.of(context, {
                              target: { kind: "person", subject: p.at.subject, region: "neckLeft" },
                            }),
                            align: "contact",
                            track: "live",
                          },
                          start: "drive",
                          end: "hold",
                        },
                      ],
                      start: "start",
                      back: "end",
                    }),
                  ]
                : []),
            ]
          : [
              AutoMovieMotionHumanGuard.hold(context, {
                phases,
                start: "start",
                end: "end",
                lead: stance.lead,
                sides: [side === "left" ? "right" : "left"],
              }),
              AutoMovieMotionHumanWeapon.strike(context, {
                phases,
                limb: `${side}Arm`,
                effector:
                  p.technique === "spinningBackfist"
                    ? { type: "hand", side, surface: "handBack" }
                    : { type: "elbow", side },
                target,
                outcome:
                  p.feint !== undefined
                    ? { type: "feint", share: p.feint }
                    : p.at.kind === "person"
                      ? { type: "stop" }
                      : { type: "land" },
                peak: STRIKING_RANGES.punchPeak,
                start: spinning ? "drive" : "start",
                time: "impact",
                end: "end",
                bend:
                  p.technique === "spinningBackfist"
                    ? { type: "strain" }
                    : { type: "preset", preset: "folded" },
              }),
            ]),
        ...(spinning
          ? [
              AutoMovieMotionHumanGuard.hold(context, {
                phases,
                start: "start",
                end: "drive",
                lead: stance.lead,
                sides: [side],
              }),
              AutoMovieMotionHumanStep.shuffle(context, {
                phases,
                travel: { x: 0, y: 0, z: 0 },
                pivot: stance.lead,
                turn: AutoMovieMotionHumanGuard.yaw(0, stance.lead, 1),
                start: "start",
                end: "impact",
              }),
            ]
          : []),
        ...(turn === 0
          ? []
          : [
              AutoMovieMotionHumanTrunk.turn(context, {
                phases,
                by: { type: "yaw", degrees: turn },
                start: "start",
                end: "end",
                rise: AutoMovieMotionHumanPhases.span(phases, "start", "impact"),
                fall: AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
              }),
            ]),
      ],
      decisive: "impact",
    });
  }

  /**
   * Kick with the foot's heel or sole: a side, back, hook, crescent, axe,
   * stomp or sweep kick, optionally spinning or jumping.
   *
   * One template for every foot strike; pass `technique`, and `spin` or `jump`
   * for those variants. The foot is driven through a chamber, the knee raised
   * toward a point a thigh's length before the hips, and meets the target at
   * 82 % of the extension, after its peak speed (Wasik 2011), then recoils
   * (`AutoMovieMotionHumanWeapon.strike`). A crescent, a stomp and a sweep
   * strike with the sole, the others with the heel; a sweep lands through a
   * person instead of stopping on them. The body turns on the support ball, a
   * side kick a quarter turn and a back kick a half (mirrored for the left
   * leg), a spin a whole turn more over one more kick's delivery
   * (`AutoMovieMotionHumanStep.shuffle`). A jump flies the root to an apex a
   * quarter of the leg's length (provisional, missing: a measured jumping
   * kick's centre-of-mass rise), centred on the contact
   * (`AutoMovieMotionHumanFlight.arc`). The side kick's delivery is its own
   * measured range, the others the kick's (`STRIKING_RANGES`); both gloves
   * hold the guard.
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and `recovered`
   * (`end`).
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `leg` (`lead` or `rear`, the rear when absent), `spin` and `jump`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) for a target
   *   of kind `none`; aim the strike at a person, a prop or a point.
   * @mechanics delegated
   */
  export function footStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanFootStrike.IParams = context.params;
    if (p.at.kind === "none")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: p.at.kind,
        reason: "a foot strike lands on something",
        fix: "aim the strike at a person, a prop or a point",
      });
    const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
      context,
    );
    const kicking: AutoMovieHumanSide = p.leg === "lead"
      ? stance.lead
      : stance.rear;
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
      context,
      {
        target: p.at,
        facing: "entry",
      },
    );
    const kick: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.kickDelivery,
    }).value;
    const delivery: number =
      p.technique === "side"
        ? AutoMovieMotionHumanVariation.quantity(context, { range: STRIKING_RANGES.footSide }).value
        : kick;
    const recoil: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.kickRecoil,
    }).value;
    const flight: IAutoMovieMotionHumanFlight.ISolved | undefined =
      p.jump === true
        ? AutoMovieMotionHumanFlight.solve(context, {
            start: { type: "root" },
            end: { type: "root" },
            apex: { type: "leg-length", share: 0.25 },
          })
        : undefined;
    const [half] = AutoMovieMotionHumanPhases.partition(
      flight?.duration ?? 0,
      [0.5],
    );
    const phases: IAutoMovieMotionHumanPhases<
      "spin" | "chamber" | "hop" | "impact" | "land" | "start" | "end" | "launch" | "recovered"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "spin", length: p.spin === true ? kick : 0, event: false },
        {
          name: "chamber",
          length: AutoMovieMotionHumanPhases.fit(delivery, half).remaining,
          event: false,
        },
        { name: "hop", length: half, event: false },
        { name: "impact", length: half },
        {
          name: "land",
          length: AutoMovieMotionHumanPhases.fit(recoil, half).remaining,
          event: false,
        },
      ],
      names: { start: "launch", end: "recovered" },
    });
    const turn: number = AutoMovieMotionHumanGuard.yaw(
      FOOT_TURN[p.technique],
      kicking,
      p.spin === true ? 1 : 0,
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "footStrike", window: { start: "impact", end: 1 }, blend: 0.12 }],
      }),
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGuard.hold(context, {
          phases,
          start: "start",
          end: "end",
          lead: stance.lead,
        }),
        AutoMovieMotionHumanWeapon.strike(context, {
          phases,
          limb: `${kicking}Leg`,
          effector: {
            type: "foot",
            side: kicking,
            point:
              p.technique === "crescent" || p.technique === "stomp" || p.technique === "sweep"
                ? "sole"
                : "heel",
          },
          target,
          outcome:
            p.at.kind === "person" && p.technique !== "sweep" ? { type: "stop" } : { type: "land" },
          peak: STRIKING_RANGES.kickPeak,
          start: p.spin === true ? "chamber" : "start",
          time: "impact",
          end: "end",
          impact: 0.82,
          windup: {
            bend: {
              type: "pole",
              target: {
                type: "offset",
                of: { type: "root" },
                transform: {
                  position: { x: 0, y: 0, z: context.body.measure.thigh },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            },
          },
        }),
        ...(turn === 0
          ? []
          : [
              AutoMovieMotionHumanStep.shuffle(context, {
                phases,
                travel: { x: 0, y: 0, z: 0 },
                pivot: kicking === "left" ? "right" : "left",
                free: true,
                turn,
                start: "start",
                end: "impact",
              }),
            ]),
        ...(flight === undefined
          ? []
          : [
              AutoMovieMotionHumanFlight.arc(context, {
                phases,
                start: "hop",
                end: "land",
                velocity: flight.velocity,
              }),
            ]),
      ],
      decisive: "impact",
    });
  }
}
