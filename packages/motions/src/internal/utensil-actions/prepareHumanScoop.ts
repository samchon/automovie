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
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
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
    const gap: number = AutoMovieCoreVector3.distance(entered.value.position, ready.position);
    const turn: number = AutoMovieCoreQuaternion.angle(entered.value.rotation, ready.rotation);
    if (gap > AutoMovieCoreFilmTolerance.REFINEMENT ||
        turn * 180 / Math.PI > AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE) {
      const aimed: (distance: number) => number = prepareHumanTimingAimed(0);
      const before: number = aimed(gap);
      const after: number = aimed(AutoMovieCoreVector3.distance(ready.position, loaded.position));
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
  if (!clock.success) return withContactWarnings(clock, { warnings: entered?.warnings ?? [] });
  const phases: IAutoMovieMotionHumanPhases<"start" | Cue | "end"> = clock.value;
  const move: ReturnType<typeof AutoMovieMotionHumanCustody.move> = AutoMovieMotionHumanCustody.move(
    context,
    {
      phases,
      prop: spoon,
      lead: side,
      frame,
      path: [
        { time: approach > 0 ? "ready" : "start", pose: ready },
        { time: "scooped", pose: loaded },
        { time: "lifted", pose: lifted },
      ],
    },
  );
  const mount: ReturnType<typeof AutoMovieMotionHumanCustody.mount> | undefined = food === undefined || !move.success
    ? undefined
    : AutoMovieMotionHumanCustody.mount(context, {
        phases,
        time: "scooped",
        prop: food.prop,
        onto: spoon,
        point: food.point,
      });
  const loadedFood: boolean = mount?.success !== false;
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(
    context,
    {
      phases: loadedFood
        ? phases
        : {
            ...phases,
            events: () =>
              phases.events().filter(({ name }) => name !== "scooped"),
          },
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: mount?.success === true ? [move, mount] : [move],
      ...(loadedFood ? { decisive: "scooped" } : {}),
      family: "scoop",
      interrupts: defineHumanCuts({
        rows: [
          { target: "handToFace", window: { start: 1, end: 1 }, keep: ["grip"] },
          { target: "scoop", window: { start: 1, end: 1 }, keep: ["grip"] },
          { target: "putDown", window: { start: 1, end: 1 }, keep: ["grip"] },
        ],
      }),
    },
  );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(entered?.warnings ?? []),
    ...(mount !== undefined && !mount.success ? (mount.warnings ?? []) : []),
    ...(prepared.warnings ?? []),
  ];
  const findings: { warnings?: typeof warnings } = warnings.length === 0
    ? {}
    : { warnings };
  return mount?.success === false
    ? {
        success: false,
        value: prepared.value,
        errors: [...mount.errors, ...(prepared.success ? [] : prepared.errors)],
        ...findings,
      }
    : { ...prepared, ...findings };
}
