import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareScoop } from "../motion-compiler/composition/prepareScoop";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/** Fit the spoon's course in the authored frame while holding the entry base. */
export function prepareHumanScoop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IScoop>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const {
    spoon,
    side,
    frame,
    ready,
    loaded,
    lifted,
    food,
    scoopSeconds,
    liftSeconds,
  }: AutoMovieMotionHumanUtensilTasks.IScoop = context.params;
  const range: Parameters<typeof admitHumanNumericRange>[2] = {
    kind: "range",
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "s",
  } as const;
  const scoop: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "scoopSeconds",
    scoopSeconds,
    range,
  );
  const lift: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "liftSeconds",
    liftSeconds,
    range,
  );
  if (!scoop.success || !lift.success)
    return {
      success: false,
      value: null,
      errors: [
        ...(scoop.success ? [] : scoop.errors),
        ...(lift.success ? [] : lift.errors),
      ].map((error) => ({
        ...error,
        performer: context.subject,
        location: { ...error.location, subject: context.subject, filmTime: context.offset },
      })),
    };
  // A preceding grip may leave the spoon off the course's first key.
  // Split the authored loading time in proportion to the two aimed moves,
  // preserving the scoop, mount and lift instants and the rigid grip.
  const entered: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareRelative>> | undefined =
    context.entry.holds[side] === spoon
      ? AutoMovieMotionHumanFrame.prepareRelative(context, {
          target: { type: "root", entity: spoon },
          in: frame,
        })(0)
      : undefined;
  if (entered?.success === false) return entered;
  let approach: number = 0;
  if (entered !== undefined) {
    const gap: number = AutoMovieCoreVector3.distance(
      entered.value.position,
      ready.position,
    );
    const turn: number = AutoMovieCoreQuaternion.angle(
      entered.value.rotation,
      ready.rotation,
    );
    if (gap > AutoMovieCoreFilmTolerance.REFINEMENT ||
        turn * 180 / Math.PI > AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE) {
      const aimed: (distance: number) => number = prepareHumanTimingAimed(0);
      const before: number = aimed(gap);
      const after: number = aimed(
        AutoMovieCoreVector3.distance(ready.position, loaded.position),
      );
      approach = scoop.value * before / (before + after);
    }
  }
  type Cue = "loading" | "ready" | "scooped" | "lifted";
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<Cue>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "loading",
          length: approach > 0 ? approach : scoop.value,
          fixed: true,
        },
        ...(approach > 0 ? [{
          name: "ready" as const,
          length: scoop.value - approach,
          fixed: true,
          event: false,
        }] : []),
        {
          name: "scooped",
          length: lift.value,
          fixed: true,
        },
        { name: "lifted", length: 0, fixed: true },
      ],
    });
  if (!clock.success)
    return withContactWarnings(clock, { warnings: entered?.warnings ?? [] });
  const phases: IAutoMovieMotionHumanPhases<"start" | Cue | "end"> = clock.value;
  return prepareScoop(
    context,
    phases,
    {
      prop: spoon,
      lead: side,
      frame,
      path: [
        { time: approach > 0 ? "ready" : "start", pose: ready },
        { time: "scooped", pose: loaded },
        { time: "lifted", pose: lifted },
      ],
    },
    food,
    entered,
    {
      // The repeat table is read only by an admitted spoon course.
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        return defineHumanCuts({
          rows: [
            { target: "handToFace", window: { start: 1, end: 1 }, keep: ["grip"] },
            { target: "scoop", window: { start: 1, end: 1 }, keep: ["grip"] },
            { target: "putDown", window: { start: 1, end: 1 }, keep: ["grip"] },
          ],
        });
      },
    },
  );
}
