import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanFrame,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanGuard,
} from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanReach,
} from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanStep,
} from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import {
  AutoMovieMotionHumanTrunk,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import {
  AutoMovieMotionHumanVariation,
} from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import {
  AutoMovieMotionHumanWeapon,
} from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { readHumanPersonFrameTarget } from "../reference-frames/readHumanPersonFrameTarget";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { CLOSE_TURN } from "./prepare-human-close-strike/CLOSE_TURN";

/** Prepares the selected close-range staged action and recovery. */
export function prepareHumanCloseStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanCloseStrike.IParams = context.params;
  if (p.feint !== undefined && (p.feint <= 0 || p.feint >= 1))
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "feint",
      value: p.feint,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: `a feint shows ${p.feint} of the delivery`,
      fix: "give a feint share between 0 and 1",
    }]);
  if (p.at.kind === "none")
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "at",
      value: p.at.kind,
      reason: "a close strike lands on something within the forearm's length",
      fix: "aim the strike at a person, a prop or a point",
    }]);
  const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
    context,
  );
  const side: AutoMovieHumanSide = p.arm === "lead" ? stance.lead : stance.rear;
  const spinning: boolean =
    p.technique === "spinningElbow" || p.technique === "spinningBackfist";
  const resolved: ReturnType<typeof AutoMovieMotionHumanFrame.of> = AutoMovieMotionHumanFrame.of(
    context,
    {
      target: p.at,
      facing: "entry",
    },
  );
  if (!resolved.success) return resolved;
  const target: IAutoMovieMotionFrameTarget = resolved.value;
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
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"turn" | "take" | "drive" | "impact" | "hold" | "start" | "end" | "launch" | "recovered", "launch" | "recovered">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "turn", length: turning, event: false },
        { name: "take", length: take, event: false },
        { name: "drive", length: drive, event: false },
        { name: "impact", length: impact },
        { name: "hold", length: hold, event: false },
      ],
      names: { start: "launch", end: "recovered" },
    });
  if (!clock.success) return withContactWarnings(clock, resolved);
  const phases: IAutoMovieMotionHumanPhases<"turn" | "take" | "drive" | "impact" | "hold" | "start" | "end" | "launch" | "recovered"> = clock.value;
  const turn: number = AutoMovieMotionHumanGuard.yaw(
    CLOSE_TURN[p.technique][p.arm === "lead" ? "lead" : "rear"],
    stance.rear,
  );
  const base: ReturnType<typeof AutoMovieMotionHumanBase.entered> =
    AutoMovieMotionHumanBase.entered(context, { phases });
  // A headbutt aimed at a face slightly past stationary hip-hinge reach takes a
  // short shuffle step in over `take -> drive` so the forehead reaches cleanly.
  let headBase: IAutoMovieMotionHumanActionContext = context;
  let headStep: ReturnType<typeof AutoMovieMotionHumanStep.shuffle> | undefined;
  let headStrike: ReturnType<typeof AutoMovieMotionHumanWeapon.strike> | undefined;
  if (p.technique === "headbutt") {
    const strikeParams = {
      phases,
      effector: { type: "head" as const, point: "forehead" as const },
      target,
      outcome:
        p.feint !== undefined
          ? ({ type: "feint", share: p.feint } as const)
          : ({ type: "land" } as const),
      start: "drive" as const,
      time: "impact" as const,
      end: "end" as const,
    };
    const direct = AutoMovieMotionHumanWeapon.strike(context, strikeParams);
    if (direct.success) {
      headStrike = direct;
    } else {
      const shortfall: number | undefined = direct.errors.find(
        (error) =>
          error.kind === "reach" &&
          error.feasible?.kind === "range" &&
          typeof error.feasible.maximum === "number" &&
          error.feasible.maximum < 0,
      )?.feasible?.kind === "range"
        ? Math.abs(
            (
              direct.errors.find(
                (error) =>
                  error.kind === "reach" && error.feasible?.kind === "range",
              )!.feasible as { maximum: number }
            ).maximum,
          )
        : undefined;
      const targetAt = AutoMovieMotionHumanFrame.prepareAt(context, {
        target,
      })(phases.time("impact"));
      if (
        shortfall !== undefined &&
        shortfall > 0 &&
        shortfall <= 0.25 &&
        targetAt.success
      ) {
        const dx: number =
          targetAt.value.position.x - context.entry.posture.root.x;
        const dz: number =
          targetAt.value.position.z - context.entry.posture.root.z;
        const horiz: number = Math.hypot(dx, dz);
        if (horiz > 1e-6) {
          // A headbutt goal outside the hip-hinge circle may be either slightly
          // too close (inside the forehead's arc) or slightly too far; take the
          // smallest backward or forward shuffle that brings the forehead onto
          // the goal without lowering the pelvis.
          const stepDist: number = Math.min(0.25, shortfall + 0.03);
          for (const sign of [-1, 1] as const) {
            const travel = {
              x: (sign * dx / horiz) * stepDist,
              y: 0,
              z: (sign * dz / horiz) * stepDist,
            };
            const shuffled = AutoMovieMotionHumanStep.shuffle(context, {
              phases,
              travel,
              first: sign < 0 ? stance.rear : stance.lead,
              start: "start",
              end: "drive",
              follow: { type: "drag", start: "take", end: "drive" },
            });
            if (!shuffled.success) continue;
            const candidateBase = AutoMovieMotionHumanAuthoring.over(context, [
              base,
              shuffled.value,
            ]);
            const candidateStrike = AutoMovieMotionHumanWeapon.strike(
              candidateBase,
              strikeParams,
            );
            if (candidateStrike.success) {
              headStep = shuffled;
              headBase = candidateBase;
              headStrike = candidateStrike;
              break;
            }
          }
        }
      }
      headStrike ??= direct;
    }
  }
  return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    interrupts: defineHumanCuts({
      rows: [
        { target: "closeStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
        { target: "punch", window: { start: "impact", end: 1 }, blend: 0.12 },
        { target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 },
      ],
    }),
    family: "closeStrike",
    phases,
    base,
    parts: [
      ...(p.technique === "headbutt"
        ? [
            ...(headStep === undefined ? [] : [headStep]),
            headStrike!,
            ...(p.at.kind === "person"
              ? [
                  AutoMovieMotionHumanReach.arm(headBase, {
                    phases,
                    side: "left",
                    stages: [
                      {
                        type: "goal",
                        goal: {
                          effector: { type: "hand", side: "left", surface: "palm" },
                          target: readHumanPersonFrameTarget({ kind: "person", subject: p.at.subject, region: "neckRight" }),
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
                  AutoMovieMotionHumanReach.arm(headBase, {
                    phases,
                    side: "right",
                    stages: [
                      {
                        type: "goal",
                        goal: {
                          effector: { type: "hand", side: "right", surface: "palm" },
                          target: readHumanPersonFrameTarget({ kind: "person", subject: p.at.subject, region: "neckLeft" }),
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
              // The rise is the window's rest before the fall, so the ramps meet
              // at the impact and fill the window exactly.
              rise:
                AutoMovieMotionHumanPhases.span(phases, "start", "end") -
                AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
              fall: AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
            }),
          ]),
    ],
    decisive: "impact",
  }), resolved, clock);
}
