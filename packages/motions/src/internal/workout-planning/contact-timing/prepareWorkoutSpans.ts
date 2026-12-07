import type {
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { exerciseKeyMirror } from "../../exercise-keys/exerciseKeyMirror";
import type { IWorkoutSpan } from "./IWorkoutSpan";
import type { IWorkoutSpanBridge } from "./IWorkoutSpanBridge";
import type { IWorkoutSpanProps } from "./IWorkoutSpanProps";
import type { IPlannedWorkoutSpans } from "./IPlannedWorkoutSpans";

/**
 * Lay out a workout's cues, movement spans, and holds.
 *
 * Each span opens at its phase name. Only authored held keys admit a hold
 * override.
 */
export function prepareWorkoutSpans(
  props: IWorkoutSpanProps,
): IPlannedWorkoutSpans {
  const kind: Pick<IAutoMovieMotionHumanWorkoutKind, "alternate" | "enter"> =
    props.kind;
  const route: readonly IAutoMovieMotionHumanWorkoutKind.IStep[] = props.route;
  const reps: number = props.reps;
  const first: IAutoMovieMotionHumanWorkoutKind.IStep = route[0]!;
  const alternates: boolean = kind.alternate === true && reps >= 2;

  // Each route step with the step it leaves and, when the work alternates, its
  // key on the other side; the step after the last is the first.
  const legs: IWorkoutSpansLeg[] = route.map(
    (
      was: IAutoMovieMotionHumanWorkoutKind.IStep,
      index: number,
    ): IWorkoutSpansLeg => {
      const next: number = (index + 1) % route.length;
      const step: IAutoMovieMotionHumanWorkoutKind.IStep = route[next]!;
      return {
        was,
        step,
        closing: index === route.length - 1,
        mirrored: alternates
          ? next === 0
            ? step.key
            : exerciseKeyMirror(step.key)
          : undefined,
      };
    },
  );
  function stayed(step: IAutoMovieMotionHumanWorkoutKind.IStep): number {
    return step.held === true && props.hold !== undefined
      ? props.hold
      : step.hold;
  }
  function piece(
    from: string,
    duration: number,
    a: IAutoMovieMotionHumanExerciseKey.IKey,
    b: IAutoMovieMotionHumanExerciseKey.IKey,
  ): IWorkoutSpansPiece {
    return {
      phase: { name: from, duration: duration },
      span: { from, a, b },
    };
  }

  // The spans: down from standing, the repetitions, up again.
  const pieces: IWorkoutSpansPiece[] = [
    piece("enter", props.setup, props.stood, first.key),
  ];

  // Each repetition's span with the postures it goes between, by their
  // events, and whether it is done on the other side: what a support
  // borne only in some postures reads.
  const between: IWorkoutSpanBridge[] = [];
  const held: string[] = [];
  let last: IAutoMovieMotionHumanExerciseKey.IKey = first.key;
  for (let r: number = 1; r <= reps; r++) {
    const other: boolean = kind.alternate === true && r % 2 === 0;
    for (const leg of legs) {
      const step: IAutoMovieMotionHumanWorkoutKind.IStep = leg.step;
      const key: IAutoMovieMotionHumanExerciseKey.IKey =
        !leg.closing && other ? leg.mirrored! : step.key;
      between.push(
        { place: pieces.length, was: leg.was.event, is: step.event, other },
        {
          place: pieces.length + 1,
          was: step.event,
          is: step.event,
          other,
        },
      );
      pieces.push(
        piece(`${step.leave}${r}`, step.duration, last, key),
        piece(`${step.event}${r}`, stayed(step), key, key),
      );
      if (step.held === true) held.push(`${step.event}${r}`);
      last = key;
    }
  }
  if (!props.stay) pieces.push(piece("release", kind.enter, last, props.stood));
  const left: IAutoMovieMotionHumanExerciseKey.IKey = props.stay
    ? last
    : props.stood;
  pieces.push(piece("relax", props.relax, left, left));
  return {
    phases: pieces.map(
      (one: IWorkoutSpansPiece): IAutoMovieMotionClockPhase => one.phase,
    ),
    spans: pieces.map(
      (one: IWorkoutSpansPiece): IWorkoutSpan => one.span,
    ),
    between,
    held,
  };
}

/**
 * One route step with the step it leaves, whether it closes the route, and its
 * key on the other side when the work alternates.
 */
type IWorkoutSpansLeg = {
  was: IAutoMovieMotionHumanWorkoutKind.IStep;
  step: IAutoMovieMotionHumanWorkoutKind.IStep;
  closing: boolean;
  mirrored: IAutoMovieMotionHumanExerciseKey.IKey | undefined;
};

/**
 * One span with its clock phase.
 */
type IWorkoutSpansPiece = {
  phase: IAutoMovieMotionClockPhase;
  span: IWorkoutSpan;
};
