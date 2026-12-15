import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanCrossbow } from "../../templates/siege/AutoMovieMotionHumanCrossbow";
import { baseStand } from "../base/baseStand";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { CROSSBOW_POSES } from "./CROSSBOW_POSES";
import { crossbowEyeFrame } from "./crossbowEyeFrame";

/**
 * Loose a bolt from an aimed crossbow in hand: press through `break`, absorb
 * the stock's recoil rise at `risen`, settle back on the line of aim, and
 * optionally publish the bolt's ballistic launch via `Custody.loose`.
 */
export function crossbowShoot(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCrossbow.IShoot>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  let boltSpeed: number | undefined;
  if (context.params.bolt !== undefined) {
    const speed: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "speed",
      context.params.speed ?? 45,
      { kind: "range", minimum: 0, maximum: null, unit: "m/s" },
    );
    if (!speed.success) return humanValidationFailure(context, speed.errors);
    boltSpeed = speed.value;
  }

  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<"press" | "break" | "risen">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "press", length: SHOOT_PRESS_SECONDS, event: false },
      { name: "break", length: SHOOT_RECOIL_SECONDS },
      { name: "risen", length: SHOOT_RECOVER_SECONDS },
    ],
  });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;

  const stood: ReturnType<typeof baseStand> = baseStand(context, { phases });
  const base: ReturnType<typeof baseStand> =
    clock.warnings === undefined
      ? stood
      : { ...stood, warnings: [...clock.warnings, ...(stood.warnings ?? [])] };
  if (!base.success) return base;

  const hand: AutoMovieHumanSide = context.params.hand ?? "right";
  const supportSide: AutoMovieHumanSide = hand === "right" ? "left" : "right";
  const aimed: ReturnType<typeof crossbowEyeFrame> = crossbowEyeFrame(
    context,
    hand,
    context.params.target,
  );
  if (!aimed.success) return withContactWarnings(aimed, base);

  const frame: IAutoMovieMotionFrameTarget = aimed.value;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: context.params.crossbow,
    site: "grip",
    axis: { from: "butt", to: "rail" },
  };
  type ShootInstant = "press" | "break" | "risen" | "start" | "end";
  const keys: readonly { time: ShootInstant; pose: typeof CROSSBOW_POSES.aim }[] = [
    { time: "break", pose: CROSSBOW_POSES.aim },
    { time: "risen", pose: CROSSBOW_POSES.recoil },
    { time: "end", pose: CROSSBOW_POSES.aim },
  ];

  const parts: IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    null
  >[] = [
    AutoMovieMotionHumanReach.arm(context, {
      phases,
      side: hand,
      stages: keys.map(
        ({ time, pose }): IAutoMovieMotionHumanReach.IStage<ShootInstant> => ({
          type: "goal",
          goal: {
            effector,
            target: { type: "offset", of: frame, transform: pose },
            align: "frame",
            track: "frozen",
          },
          start: time,
        }),
      ),
    }),
    AutoMovieMotionHumanCustody.prepareCarry(context, {
      phases,
      prop: context.params.crossbow,
      sides: [hand],
      start: "start",
      end: "end",
    }),
  ];

  if (context.params.bolt !== undefined && boltSpeed !== undefined) {
    parts.push(
      AutoMovieMotionHumanCustody.loose(context, {
        phases,
        time: "break",
        prop: context.params.bolt,
        side: hand,
        from: "nock",
        to: "tip",
        speed: boltSpeed,
      }),
    );
  }

  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base:
      aimed.warnings === undefined
        ? base
        : { ...base, warnings: [...(base.warnings ?? []), ...aimed.warnings] },
    parts,
    decisive: "break",
    yields: ["head", `${supportSide}Arm`, `${supportSide}Hand`],
  });
}
const SHOOT_PRESS_SECONDS: number = 0.12;
const SHOOT_RECOIL_SECONDS: number = 0.08;

const SHOOT_RECOVER_SECONDS: number = 0.25;
