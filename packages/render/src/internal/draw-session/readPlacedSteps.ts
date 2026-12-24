import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";

/**
 * Every step a subject runs on its placed scene, in order: `inspectPlaced`, the
 * steps it lists, then `beforeDraw`.
 *
 * `inspectPlaced` is an observation of the placed surfaces and `beforeDraw`
 * drawing work on their own materials, so both are ordinary steps here, and no
 * host asks which of them a subject has.
 *
 * @throws {Error} If two steps have one id.
 */
export function readPlacedSteps<TRenderer>(
  subject: Pick<
    IAutoMovieRenderDrawScene<TRenderer>,
    "inspectPlaced" | "beforeDraw" | "placedSteps"
  >,
): readonly IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>[] {
  const steps: IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>[] = [];
  if (subject.inspectPlaced !== undefined)
    steps.push({
      id: "inspectPlaced",
      phase: "observe",
      disturbedBy: AutoMovieRenderInspectionEffect.SURFACES,
      run: subject.inspectPlaced.bind(subject),
    });
  if (subject.placedSteps !== undefined) steps.push(...subject.placedSteps);
  if (subject.beforeDraw !== undefined)
    steps.push({
      id: "beforeDraw",
      phase: "prepare",
      disturbedBy: AutoMovieRenderInspectionEffect.APPEARANCE,
      run: subject.beforeDraw.bind(subject),
    });
  steps.forEach(
    (
      { id }: IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>,
      index: number,
    ): void => {
      if (steps.findIndex((step): boolean => step.id === id) !== index)
        throw new Error(`Two placed steps have the id "${id}"`);
    },
  );
  return steps;
}
