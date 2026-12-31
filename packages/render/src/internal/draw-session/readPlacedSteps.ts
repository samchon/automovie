import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";

/** The steps of one subject, with the definitions they were listed from. */
interface IListedSteps {
  readonly inspectPlaced: unknown;
  readonly beforeDraw: unknown;
  readonly own: readonly unknown[];
  readonly steps: readonly unknown[];
}

const LISTED: WeakMap<object, IListedSteps> = new WeakMap();

/**
 * Every step a subject runs on its placed scene, in order: `inspectPlaced`, the
 * steps it lists, then `beforeDraw`.
 *
 * `inspectPlaced` is an observation of the placed surfaces and `beforeDraw`
 * drawing work on their own materials, so both are ordinary steps here, and no
 * host asks which of them a subject has.
 *
 * The list is kept for the subject and reused while it has the same two
 * functions and the same steps, so a paint does not build and check it again.
 *
 * @throws {Error} If two steps have one id.
 */
export function readPlacedSteps<TRenderer>(
  subject: Pick<
    IAutoMovieRenderDrawScene<TRenderer>,
    "inspectPlaced" | "beforeDraw" | "placedSteps"
  >,
): readonly IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>[] {
  const { inspectPlaced, beforeDraw, placedSteps } = subject;
  const listed: IListedSteps | undefined = LISTED.get(subject);
  if (
    listed !== undefined &&
    listed.inspectPlaced === inspectPlaced &&
    listed.beforeDraw === beforeDraw &&
    listed.own.length === (placedSteps?.length ?? 0) &&
    listed.own.every(
      (step: unknown, i: number): boolean => step === placedSteps![i],
    )
  )
    return listed.steps as readonly IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>[];

  const steps: IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>[] = [];
  if (inspectPlaced !== undefined)
    steps.push({
      id: "inspectPlaced",
      phase: "observe",
      disturbedBy: AutoMovieRenderInspectionEffect.SURFACES,
      run: inspectPlaced.bind(subject),
    });
  if (placedSteps !== undefined) steps.push(...placedSteps);
  if (beforeDraw !== undefined)
    steps.push({
      id: "beforeDraw",
      phase: "prepare",
      disturbedBy: AutoMovieRenderInspectionEffect.APPEARANCE,
      run: beforeDraw.bind(subject),
    });
  if (steps.length > 1) {
    const seen: Set<string> = new Set();
    for (const { id } of steps) {
      if (seen.has(id))
        throw new Error(`Two placed steps have the id "${id}"`);
      seen.add(id);
    }
  }
  LISTED.set(subject, {
    inspectPlaced,
    beforeDraw,
    own: placedSteps === undefined ? [] : [...placedSteps],
    steps,
  });
  return steps;
}
