import { requireMotionValue } from "../requireMotionValue";
import { AutoMovieArchetypeBar } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import { prepareEnteredBase } from "../../../motion-compiler/composition/prepareEnteredBase";
import { evaluatorPrepareRead } from "../../../evaluator/evaluatorPrepareRead";
import { prepareHumanAuthoringResult } from "../../../part-composition/prepareHumanAuthoringResult";
import { prepareAuthoredHumanPhase } from "../../../phase-clock/prepareAuthoredHumanPhase";
import type { IHumanFrameReader } from "../../../reference-frames/IHumanFrameReader";
import { prepareExternalHumanFrame } from "../../../reference-frames/prepareExternalHumanFrame";
import { requireArchetypeFixture } from "../../requireArchetypeFixture";

/** Shared rail, clock and playback inputs for the grip geometry tests. */
export namespace GripGeometryFixture {
  /** Site used by the fixed and translating rail. */
  export const BAR = { type: "site", entity: "rail", site: "bar" } as const;

  /** A level rail along world X in front of the standing performer. */
  export function stockRail(): IAutoMovieMotionHumanProp {
    return AutoMovieMotionHumanObject.prop(
      "rail",
      requireArchetypeFixture(AutoMovieArchetypeBar.create({ kind: "rail" })),
      { at: { x: 0, y: 0, z: 0.31 }, yaw: 0 },
    );
  }

  /** The approach and hold use known action seconds. */
  export function phasesOf(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPhases {
    return requireMotionValue(prepareAuthoredHumanPhase(context, {
      approach: 0.6,
      hold: 0.5,
      release: 0.4,
    }));
  }

  /** Display a grip over the entered body and its input frames. */
  export function displayed(
    context: IAutoMovieMotionHumanActionContext,
    grip: IAutoMovieMotionHumanPreparedPart,
  ): (time: number) => IAutoMovieResolvedBones {
    const phases = phasesOf(context);
    const prepared: IAutoMovieMotionHumanPrepared =
      requireMotionValue(prepareHumanAuthoringResult(context, {
        phases,
        base: prepareEnteredBase(context, { phases }),
        parts: [grip],
      }));
    const sample = evaluatorPrepareRead(
      context.body,
      prepared,
    );
    const inputs: IHumanFrameReader["sample"][] = prepared.inputs.map(
      ({ target, delay }: IAutoMovieMotionHumanPrepared["inputs"][number]): IHumanFrameReader["sample"] =>
        prepareExternalHumanFrame(context, target, delay).sample,
    );
    const pose = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
    return (t: number): IAutoMovieResolvedBones =>
      context.body.poseResolution.resolveMap(
        pose(
          sample(
            t,
            inputs.map((input: IHumanFrameReader["sample"]): IAutoMovieMotionFrameSample => requireMotionValue(input(t))),
            undefined,
            context.entry.posture,
          ),
        ),
      );
  }
}
