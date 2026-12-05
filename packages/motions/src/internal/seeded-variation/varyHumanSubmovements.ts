import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";

import { requireNonnegativeHumanVariationValue as nonNegative } from "./requireNonnegativeHumanVariationValue";
import { requirePositiveHumanVariationValue as positive } from "./requirePositiveHumanVariationValue";
import { readHumanVariationMechanisms as mechanisms } from "./readHumanVariationMechanisms";
import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { readHumanVariationRange as read } from "./readHumanVariationRange";
import type { IHumanVariationFitts as IFitts } from "./IHumanVariationFitts";
import { prepareHumanVariationLaw as prepareLaw } from "./prepareHumanVariationLaw";
import { prepareHumanVariationInstance as prepareInstance } from "./prepareHumanVariationInstance";
import { HUMAN_VARIATION_STROKES as STROKES } from "./HUMAN_VARIATION_STROKES";

/** Partition an admitted movement into timed correction strokes. */
export function varyHumanSubmovements(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.ISubmovements,
): IAutoMovieMotionHumanVariation.IMovement {
  nonNegative("distance", props.distance, "m");
  nonNegative("target", props.target, "m");
  positive("duration", props.duration);
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    mechanisms(context, props.discipline);
  const impulse: IAutoMovieMotionHumanVariation.IRange =
    own?.submovements ?? MECHANISMS.submovements;
  const k: number = read(skill, impulse);
  const undershoot: IAutoMovieMotionHumanVariation.IRange =
    own?.undershoot ?? MECHANISMS.undershoot;
  const under: number = read(skill, undershoot);
  const fitts: IFitts = prepareLaw(own, skill);
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [
    { key: impulse.key, value: k, source: impulse.source },
    { key: undershoot.key, value: under, source: undershoot.source },
    ...fitts.uses,
  ];
  if (props.distance === 0)
    return movement([{ amplitude: 0, duration: props.duration }], uses);
  // Each submovement aims at the error left, short by the undershoot and
  // scattered by impulse variability, in the performer's own aimed time for
  // that error, the primary as every correction (Meyer et al. 1988). Timed
  // by the whole duration while its corrections took their own times, a
  // primary was left the smaller share the shorter the duration: a held
  // mug's 178 mm carry over 0.265 s got 59% of it.
  const durationOf: (distance: number) => number = fitts.prepareDuration(
    props.target,
  );
  const drawn: (index: number) => number = prepareInstance(
    context,
    `${props.key}/stroke`,
  );
  const goal: number = props.target / 2;
  const kept: number = 1 - under;
  const strokes: ISpan[] = [];
  let left: number = props.distance;
  for (let i: number = 0; i < STROKES; ++i) {
    const duration: number = durationOf(Math.abs(left));
    if (i === STROKES - 1 || Math.abs(left) <= goal) {
      strokes.push({ amplitude: left, duration });
      break;
    }
    const sigma: number = (k * Math.abs(left)) / duration;
    const covered: number = left * kept + sigma * drawn(i);
    strokes.push({ amplitude: covered, duration });
    left -= covered;
    if (Math.abs(left) <= goal) break;
  }
  // A primary that already lands within the goal is the whole movement; a
  // correction otherwise closes the residual on the goal.
  const last: ISpan = strokes.at(-1)!;
  const residual: number =
    props.distance -
    strokes.reduce((sum: number, s: ISpan): number => sum + s.amplitude, 0);
  last.amplitude += residual;
  return movement(
    strokes.map(
      (s: ISpan): ISpan => ({
        amplitude: s.amplitude / props.distance,
        duration: s.duration,
      }),
    ),
    uses,
  );
}

/**
 * One submovement before it is scaled into its movement.
 */
interface ISpan {
  /**
   * The distance it covers: metres, or a share of the movement's distance
   * once scaled.
   */
  amplitude: number;

  /**
   * Its own seconds, before the movement's are shared out.
   */
  duration: number;
}

/**
 * A movement from its submovements laid end to end, each scaled into the
 * movement's duration.
 */
function movement(
  parts: readonly ISpan[],
  uses: readonly IAutoMovieMotionHumanVariation.IUse[],
): IAutoMovieMotionHumanVariation.IMovement {
  const total: number = parts.reduce(
    (sum: number, p: ISpan): number => sum + p.duration,
    0,
  );
  const last: number = parts.length - 1;
  const ends: readonly number[] = parts.reduce(
    (ends: readonly number[], p: ISpan): readonly number[] => [
      ...ends,
      (ends.at(-1) ?? 0) + p.duration / total,
    ],
    [],
  );
  const strokes: IAutoMovieMotionHumanVariation.IStroke[] = parts.map(
    (p: ISpan, i: number): IAutoMovieMotionHumanVariation.IStroke => ({
      start: i === 0 ? 0 : ends[i - 1]!,
      end: i === last ? 1 : ends[i]!,
      amplitude: p.amplitude,
    }),
  );
  // What the submovements before each one cover.
  const before: readonly number[] = strokes.reduce(
    (
      sums: readonly number[],
      s: IAutoMovieMotionHumanVariation.IStroke,
    ): readonly number[] => [...sums, sums.at(-1)! + s.amplitude],
    [0],
  );
  function startAt(index: number): number {
    return strokes[index]!.start;
  }
  const firstAfter: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(strokes.length, startAt);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    strokes,
    ratio: (ratio: number): number => {
      const i: number = Math.max(0, firstAfter(ratio) - 1);
      const { start, end, amplitude } = strokes[i]!;
      return (
        before[i]! +
        amplitude *
          (end > start
            ? share((ratio - start) / (end - start))
            : ratio >= start
              ? 1
              : 0)
      );
    },
    uses,
  };
}
