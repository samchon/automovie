import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { releasedCuts } from "../carrier/releasedCuts";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * The force a declared load resists a push with, newtons: the three cable-stack
 * loads in Lett and McGill (2006, Ergonomics 49:895).
 */
const LOAD_NEWTONS: Readonly<
  Record<IAutoMovieMotionHumanCustody.IHaulLean["load"], number>
> = { light: 45.5, moderate: 222.5, heavy: 400.5 };

/** Compose moving custody or a planted bearing from one measured load. */
export function pushPull(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.IParams>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanPushPull.IParams = context.params;
  const placement: Omit<IAutoMovieMotionHumanCustody.IPress, "direction"> = {
    carrier: params.prop,
    handles: [
      { side: "left", site: params.left ?? "left" },
      { side: "right", site: params.right ?? "right" },
    ],
    resistance: {
      type: "force",
      newtons: LOAD_NEWTONS[params.load ?? "moderate"],
    },
  };
  if (params.moves === false) {
    const direction: IAutoMovieMotionHumanCustody.IPress["direction"] =
      HumanMotionBound.one("way", params.way, ["push", "pull"]);
    const duration: number = HumanMotionBound.within(
      "duration",
      params.duration ?? 0,
      0,
      Infinity,
      "s",
      "both",
    );
    const press: IAutoMovieMotionHumanCustody.IPreparedPress =
      AutoMovieMotionHumanCustody.press(context, { ...placement, direction });
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: press.aim },
        { name: "press", length: duration, fixed: true },
        { name: "release", length: press.aim },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases, standing: true });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [press.place({ phases, base, start: "press", end: "release" })],
      decisive: "press",
      family: "pushCarrier",
      interrupts: releasedCuts,
    });
  }

  const to: IAutoMovieVector3 | undefined = params.to;
  if (to === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "to",
      value: null,
      reason: "a moved load needs the walk's destination",
      fix: "give `to`, world metres",
    });
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const measured: IAutoMovieMotionHumanCustody.IMeasurePush = {
    ...placement,
    direction: params.way,
  };
  if (
    params.way === "drag" &&
    AutoMovieMotionHumanFrame.floor(
      context.entry.posture.root,
      context.entry.posture.yaw,
    ).local(to).z <= 0
  )
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "to",
      value: to,
      reason: "the drag destination is not ahead of the entered stance",
      fix: "place the destination ahead or enter facing the direction of drag",
    });
  const effort: IAutoMovieMotionHumanCustodyPushed = requireHumanValidation(
    AutoMovieMotionHumanCustody.measurePush(context, measured),
  );
  const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [to],
      speed: effort.speed,
      armSwing: 0,
      ...(params.way === "pull"
        ? { facing: { type: "yaw", yaw: context.entry.posture.yaw } }
        : {}),
    });
  const phases: IAutoMovieMotionHumanPhases<"start" | "roll" | "release" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "roll", length: walk.end, fixed: true }],
      names: { end: "release" },
    });
  const base: IAutoMovieMotionHumanPreparedPart = walk.place({
    phases,
    start: "roll",
    end: "release",
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanCustody.push(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          ...measured,
          phases,
          start: "roll",
          end: "release",
          release: "release",
        },
      ),
    ],
    decisive: "release",
    family: "pushCarrier",
    interrupts: releasedCuts,
  });
}
