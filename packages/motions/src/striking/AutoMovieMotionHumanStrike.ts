import type {
  IAutoMovieVector3,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanEffector,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { STRIKING_RANGES } from "./internal/STRIKING_RANGES";
import { STRIKING_STANCE } from "./internal/STRIKING_STANCE";

/**
 * The striking templates: the fighting stance and the strikes thrown from it.
 * Each returns its prepared motion; its descriptor is its row of
 * `AutoMovieMotionHumanStrikeTable`.
 */
export namespace AutoMovieMotionHumanStrike {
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
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanGuard.IParams = context.params;
    const duration: number = AutoMovieMotionHumanRefusal.Bound.least(
      "duration",
      p.duration ?? 1,
      0.6,
      "s",
    );
    const lead: AutoMovieHumanSide | undefined =
      p.stance === undefined ? undefined : p.stance === "orthodox" ? "left" : "right";
    const phases: IAutoMovieMotionHumanPhases<"form" | "set" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "form", length: 0.6, event: false },
          { name: "set", length: duration - 0.6 },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGuard.take(context, {
          phases,
          from: "start",
          to: "set",
          ...(lead === undefined ? {} : { lead }),
          ...(p.facing === undefined
            ? {}
            : { facing: AutoMovieMotionHumanFrame.of(context, { target: p.facing }) }),
        }),
        AutoMovieMotionHumanGuard.hold(context, {
          phases,
          from: "start",
          to: "end",
          ...(lead === undefined ? {} : { lead }),
          ...(p.style === undefined ? {} : { style: p.style }),
        }),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side: "left",
          shape: "fist",
          from: "start",
        }),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side: "right",
          shape: "fist",
          from: "start",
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
    const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(context);
    const side: AutoMovieHumanSide = p.leg === "lead" ? stance.lead : stance.rear;
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(context, {
      target: p.at,
      facing: "entry",
    });
    const delivery: number =
      ((0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02)) *
      AutoMovieMotionHumanVariation.quantity(context, {
        range: STRIKING_RANGES.kickDelivery,
      }).value;
    const phases: IAutoMovieMotionHumanPhases<
      "lift" | "drive" | "impact" | "start" | "end" | "launch" | "recovered"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: 0.6 * delivery, event: false },
        { name: "drive", length: 0.4 * delivery, event: false },
        { name: "impact", length: { type: "range", range: STRIKING_RANGES.kickRecoil } },
      ],
      names: { start: "launch", end: "recovered" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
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
          from: "start",
          at: "impact",
          to: "end",
        }),
        AutoMovieMotionHumanTrunk.lean(context, {
          phases,
          toward: { type: "target", target, away: true },
          angle: 10,
          from: "start",
          to: "end",
          rise: phases.at("impact"),
          fall: phases.duration - phases.at("impact"),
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
                    at: "drive",
                    until: "impact",
                  },
                ],
                from: "start",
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
                    at: "drive",
                    until: "impact",
                  },
                ],
                from: "start",
                back: "end",
              }),
            ]
          : [
              AutoMovieMotionHumanGuard.hold(context, {
                phases,
                from: "start",
                to: "end",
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
   * after it, the stepping jab; a feint never steps.
   *
   * The elbow at the contact follows the technique (IBA coaching manual, pp. 42
   * to 45): level for a hook, tucked for an uppercut, in front for a hammerfist
   * and at the least strain for the rest. The delivery is
   * `AutoMovieMotionHumanGuard.delivery`'s and the recovery the skill's
   * (`STRIKING_RANGES`); a miss passes 0.15 m clear (Liles, stage combat).
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and
   * `recovered` (`end`).
   *
   * @param context The occurrence, with the target `at`, the `technique`, the
   *   `hand` (`rear` for an uppercut and `lead` otherwise when absent), the
   *   `accuracy` and a `feint` share.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `outcome.share`) for
   *   a feint outside (0, 1); show part of the delivery, such as 0.4. Otherwise
   *   as `AutoMovieMotionHumanWeapon.strike` refuses.
   */
  export function punch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanPunch.IParams = context.params;
    const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(context);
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
        : AutoMovieMotionHumanFrame.of(context, { target: p.at, facing: "entry" });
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
    const phases: IAutoMovieMotionHumanPhases<
      "deliver" | "drive" | "impact" | "return" | "start" | "end" | "launch" | "recovered"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "deliver", length: delivery / 2, event: false },
        { name: "drive", length: delivery / 2, event: false },
        { name: "impact", length: recovery / 2 },
        { name: "return", length: recovery / 2, event: false },
      ],
      names: { start: "launch", end: "recovered" },
    });
    const travel: IAutoMovieVector3 =
      p.feint === undefined
        ? AutoMovieMotionHumanGuard.advance(context, { side, effector, target })
        : { x: 0, y: 0, z: 0 };
    const steps: boolean =
      travel.x !== 0 ||
      travel.z !== 0 ||
      !context.entry.feet.left.planted ||
      !context.entry.feet.right.planted;
    const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, {
      phases,
    });
    const body: readonly IAutoMovieMotionHumanPreparedPart[] = [
      ...(steps
        ? [
            AutoMovieMotionHumanStep.shuffle(context, {
              phases,
              travel,
              first: stance.lead,
              from: "start",
              to: "impact",
              follow: { type: "drag", from: "drive", to: "return" },
            }),
          ]
        : []),
      ...(hand === "rear" || p.technique === "hook"
        ? [
            AutoMovieMotionHumanTrunk.turn(context, {
              phases,
              by: {
                type: "yaw",
                degrees:
                  (hand === "rear" ? 2 * STRIKING_STANCE.turn : -STRIKING_STANCE.turn) *
                  (stance.lead === "left" ? 1 : -1),
              },
              from: "start",
              to: "end",
              rise: phases.at("impact"),
              fall: phases.duration - phases.at("impact"),
            }),
          ]
        : []),
      ...(hand === "rear" && !steps
        ? [
            AutoMovieMotionHumanFoot.pivot(context, {
              phases,
              side: stance.rear,
              point: "ball",
              yaw: -STRIKING_STANCE.rearToe,
              from: "start",
              to: "impact",
            }),
            AutoMovieMotionHumanFoot.pivot(context, {
              phases,
              side: stance.rear,
              point: "ball",
              yaw: STRIKING_STANCE.rearToe,
              from: "impact",
              to: "end",
            }),
          ]
        : []),
    ];
    const over: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [
      base,
      ...body,
    ]);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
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
          from: "start",
          at: "impact",
          to: "end",
          bend:
            p.technique === "hook"
              ? { type: "forearmLevel" }
              : p.technique === "uppercut"
                ? { type: "preset", preset: "tucked" }
                : p.technique === "hammerfist"
                  ? { type: "preset", preset: "front" }
                  : { type: "strain" },
          ...(typeof p.accuracy === "object" ? { aim: p.accuracy } : {}),
        }),
        AutoMovieMotionHumanGuard.hold(over, {
          phases,
          from: "start",
          to: "end",
          lead: stance.lead,
          sides: [hand === "lead" ? stance.rear : stance.lead],
        }),
      ],
      decisive: "impact",
    });
  }
}
