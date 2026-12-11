import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type {
  AutoMovieMotionHumanInstrumentStroke,
} from "../../authoring/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { requireHumanObjectCheck } from "../object-affordances/requireHumanObjectCheck";
import { AutoMovieMotionHumanObject } from "../../perform";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Fit the permitted stick stroke against the level instrument surface.
 *
 * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
 */
export function prepareHumanStickStroke(
  context: IAutoMovieMotionHumanActionContext,
  { hand, stick, prop, site, axis, height: range }: AutoMovieMotionHumanInstrumentStroke.IStickStroke,
): AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan {
  AutoMovieMotionHumanEntry.held(context, {
    prop: stick,
    side: hand,
    axis: "stick",
  });
  requireHumanObjectCheck(
    AutoMovieMotionHumanObject.check(context, {
      prop: stick,
      sites: ["grip", "face"],
    }),
    "stick",
  );
  requireHumanObjectCheck(
    AutoMovieMotionHumanObject.check(context, { prop, kind: "fixture" }),
    axis,
  );
  AutoMovieMotionHumanObject.site(context, {
    prop,
    site,
    axis,
    kinds: ["surface"],
  });
  const surface: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site },
    })(0),
  };
  if (!AutoMovieMotionHumanFrame.prepareLevel(context, { target: surface })(0))
    throw createHumanMotionAbort({
      kind: "affordance",
      axis,
      value: prop,
      reason: `the ${site} must face up at the start of the stroke`,
      fix: `stage the ${axis} with its ${site} level`,
    });
  const height: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range });
  const clearance: number = HumanMotionBound.above(
    "height",
    height.value,
    0,
    "m",
  );
  const raised: IAutoMovieMotionFrameTargetOffset = {
    type: "offset",
    of: surface,
    transform: {
      position: { x: 0, y: clearance, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const face: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: stick,
    site: "face",
  };
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: hand === "left" ? "leftArm" : "rightArm",
    side: hand,
    target: raised,
    effector: face,
  })(0).travel;
  const phases: AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan["phases"] =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "raise",
          length: { type: "transport", reach: travel },
          event: false,
        },
        { name: "ready", length: { type: "transport", reach: clearance } },
        { name: "contact1", length: { type: "transport", reach: clearance } },
        { name: "recover", length: { type: "transport", reach: travel } },
      ],
    });
  return {
    phases: { ...phases, uses: [height.use, ...(phases.uses ?? [])] },
    arm: AutoMovieMotionHumanReach.arm(context, {
      phases,
      side: hand,
      stages: [
        {
          type: "goal",
          start: "ready",
          goal: { effector: face, target: raised, align: "contact" },
        },
        {
          type: "goal",
          start: "contact1",
          touch: true,
          goal: { effector: face, target: surface, align: "contact" },
        },
        {
          type: "goal",
          start: "recover",
          goal: { effector: face, target: raised, align: "contact" },
        },
      ],
      back: "end",
    }),
  };
}
