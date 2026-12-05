import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionManner,
  IAutoMovieRandom,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { modifiers as humanEffortModifiers } from "../human-effort/human-effort/modifiers";

/**
 * The modifiers of an action's manner, drawn from the action's own seeded
 * channel. The performer's timing and path skills govern the temporal and
 * spatial spreads when the manner leaves consistency unspecified. Moving spans
 * also take the action's own time scale (`IHumanActionContext.tempo`) with or
 * without a manner; its holds keep their seconds.
 * Parameter context: The action's skill, draw streams and time scale.
 * Parameter manner: The manner; neutral when absent.
 * Returns: The modifiers.
 */
export function motionManner(
  context: Pick<IAutoMovieMotionHumanActionContext, "skill" | "random" | "tempo">,
  manner: IAutoMovieMotionManner | undefined,
): IAutoMovieMotionManner.IModifiers {
  const own: IAutoMovieMotionManner.IModifiers =
    manner === undefined
      ? MOTION_MANNER_NEUTRAL
      : resolveMotionManner(
          manner,
          context.random("manner"),
          context.skill.axes,
        );

  // The action's own time scale, where it is replanned to take the time
  // its motion needs, slows its moving spans only: a hold is a duration,
  // not a speed-limited phase, so its seconds (an authored hold's
  // included) stay as the manner gives them.
  const scale: number = context.tempo ?? 1;
  return scale === 1 ? own : { ...own, tempo: own.tempo * scale };
}

/*
 * How an action is performed, as distinct from which action it is: how fast,
 * how large, how forceful, how skilled and how varied.
 *
 * A manner is resolved once into modifiers. The tempo and the hold factor
 * change durations through the clock (time); the extent, the curvature
 * and the bend change sizes through the phrases. A manner never changes a goal
 * on a solid place: a phrase that states a contact keeps its place, and only a
 * place in the air, an excursion about the base or a free-space amplitude is
 * scaled. The absent manner is neutral and leaves every action as it is.
 */
/**
 * The modifiers of the absent manner.
 */
const MOTION_MANNER_NEUTRAL: IAutoMovieMotionManner.IModifiers = {
  tempo: 1,
  hold: 1,
  extent: 1,
  curvature: 0,
  bend: 0,
  step: 1,
  swing: 1,
};

/**
 * How much longer a bound movement holds, a share of the hold per unit of
 * Flow; provisional, with EMOTE's direction (bound movement is held, free
 * movement passes through).
 */
const MOTION_MANNER_HOLD: number = 0.3;

/**
 * The greatest seeded offset of the tempo and of the extent at full
 * variation, as shares, for a novice and for an expert. The tempo's are two
 * standard deviations of the timing variability `HumanSkill.jitter` uses
 * (coefficients of variation 0.07 and 0.025); the extent's are provisional.
 */
const MOTION_MANNER_BOUNDS: Readonly<
  Record<"tempo" | "extent", readonly [novice: number, elite: number]>
> = {
  tempo: [0.14, 0.05],
  extent: [0.2, 0.08],
};

/**
 * The modifiers of a manner.
 * Parameter manner: The manner; neutral when absent.
 * Parameter random: The stream the variation is drawn from; indices 0 and 1 are
 * read.
 * Parameter axes: The performer's temporal and spatial skills when consistency is
 * absent. Omit for elite spread in both dimensions.
 * Returns: The modifiers.
 * When a member lies outside its range.
 */
function resolveMotionManner(
  manner: IAutoMovieMotionManner | undefined,
  random: IAutoMovieRandom,
  axes?: VariationAxes,
): IAutoMovieMotionManner.IModifiers {
  if (manner === undefined) return MOTION_MANNER_NEUTRAL;
  const intensity: number = manner.intensity ?? 1;
  const pace: number = manner.pace ?? 1;
  const consistency: number | undefined = manner.consistency;
  const variation: number = manner.variation ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within(
    "manner.intensity",
    intensity,
    0,
    1,
    "",
    "minimum",
  );
  AutoMovieMotionHumanRefusal.Bound.above("manner.pace", pace, 0);
  if (consistency !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within("manner.consistency", consistency, 0, 1);
  AutoMovieMotionHumanRefusal.Bound.within("manner.variation", variation, 0, 1);
  const effort: IAutoMovieMotionHumanEffort.IModifiers =
    humanEffortModifiers(manner.effort);
  function offset(
    bounds: readonly [number, number],
    index: number,
    skill: number,
  ): number {
    return variation === 0
      ? 1
      : 1 +
          variation *
            (bounds[0] + (bounds[1] - bounds[0]) * skill) *
            (2 * random.float(index) - 1);
  }
  const tempo: number =
    (effort.tempo / pace) *
    offset(MOTION_MANNER_BOUNDS.tempo, 0, consistency ?? axes?.timing ?? 1);
  return {
    tempo,
    hold: tempo * (1 + MOTION_MANNER_HOLD * (manner.effort?.flow ?? 0)),
    extent:
      effort.extent *
      intensity *
      offset(MOTION_MANNER_BOUNDS.extent, 1, consistency ?? axes?.path ?? 1),
    curvature: effort.curvature,
    bend: effort.elbow,
    step: effort.step,
    swing: effort.swing,
  };
}

/**
 * The timing and path skills used when a manner leaves consistency to the
 * performer.
 */
type VariationAxes = Pick<
  IAutoMovieMotionHumanSkill["axes"],
  "timing" | "path"
>;
