import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type {
  AutoMovieMotionHumanInstrumentStroke,
} from "../../authoring/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanObject } from "../../perform";
import { admitHumanEntryHeld } from "../action-entry/requireHumanEntryHeld";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { joinHumanParts } from "../part-composition/joinHumanParts";

/**
 * Fit the permitted stick stroke against the level instrument surface.
 *
 * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
 */
export function prepareHumanStickStroke(
  context: IAutoMovieMotionHumanActionContext,
  { hand, stick, prop, site, axis, height: range }: AutoMovieMotionHumanInstrumentStroke.IStickStroke,
): IAutoMovieResult<
  AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan,
  IAutoMovieMotionError,
  Pick<AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan, "phases"> | null
> {
  const grip: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(context, {
    prop: stick,
    side: hand,
    axis: "stick",
  });
  if (!grip.success) return grip;
  const stickCheck: ReturnType<typeof AutoMovieMotionHumanObject.check> = AutoMovieMotionHumanObject.check(context, {
    prop: stick,
    sites: ["grip", "face"],
  });
  if (!stickCheck.success) return atInput(stickCheck, "stick");
  const fixture: ReturnType<typeof AutoMovieMotionHumanObject.check> = AutoMovieMotionHumanObject.check(context, { prop, kind: "fixture" });
  if (!fixture.success) return atInput(fixture, axis);
  const admittedSite: IAutoMovieResult<IAutoMovieAffordance, IAutoMovieMotionError, null> = readHumanValidation(context, (): IAutoMovieAffordance => AutoMovieMotionHumanObject.site(context, {
    prop,
    site,
    axis,
    kinds: ["surface"],
  }));
  if (!admittedSite.success) return admittedSite;
  const surface: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site },
    })(0),
  };
  if (!AutoMovieMotionHumanFrame.prepareLevel(context, { target: surface })(0))
    return humanValidationFailure(context, [{
      kind: "affordance",
      axis,
      value: prop,
      reason: `the ${site} must face up at the start of the stroke`,
      fix: `stage the ${axis} with its ${site} level`,
    }]);
  const height: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range });
  const admittedHeight: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("height", height.value, {
    kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m",
  });
  if (!admittedHeight.success) return humanValidationFailure(context, admittedHeight.errors);
  const clearance: number = admittedHeight.value;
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
  const measured: IAutoMovieResult<IAutoMovieMotionHumanReach.IMeasured, IAutoMovieMotionError, null> = readHumanValidation(context, (): IAutoMovieMotionHumanReach.IMeasured => AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: hand === "left" ? "leftArm" : "rightArm",
    side: hand,
    target: raised,
    effector: face,
  })(0));
  if (!measured.success) return measured;
  const travel: number = measured.value.travel;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"raise" | "ready" | "contact1" | "recover">> = AutoMovieMotionHumanPhases.sequenceResult(context, {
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
  if (!clock.success) return clock;
  const phases: AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan["phases"] = {
    ...clock.value,
    uses: [height.use, ...(clock.value.uses ?? [])],
  };
  const arm: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(context, {
    phases: clock.value,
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
  });
  if (!arm.success) return { ...arm, value: { phases } };
  return {
    ...arm,
    value: { phases, arm: joinHumanParts([...arm.value.base, arm.value.part]) },
  };

  function atInput(
    checked: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
    input: string,
  ): typeof checked {
    if (checked.errors.some((error: IAutoMovieMotionError): boolean => error.path === "prop"))
      requireHumanValidation(checked, input, "prop");
    return {
      ...checked,
      errors: checked.errors.map((error: IAutoMovieMotionError): IAutoMovieMotionError => {
        const path: string = checked.errors.length > 1 ? `${input}.${error.path}` : input;
        return { ...error, axis: path, path, source: error.source ?? error };
      }),
    };
  }
}
