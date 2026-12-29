import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { EXERCISE } from "../../../internal/exercise/EXERCISE";
import { FLOOR_EXERCISES } from "../../../internal/exercise/FLOOR_EXERCISES";
import type { IExerciseCourse } from "../../../internal/exercise/IExerciseCourse";
import { LEG_EXERCISES } from "../../../internal/exercise/LEG_EXERCISES";
import { ONE_LEG_EXERCISES } from "../../../internal/exercise/ONE_LEG_EXERCISES";
import { STANDING_EXERCISES } from "../../../internal/exercise/STANDING_EXERCISES";
import { THING_EXERCISES } from "../../../internal/exercise/THING_EXERCISES";
import { armsOf } from "../../../internal/exercise/armsOf";
import { exerciseBody } from "../../../internal/exercise/exerciseBody";
import { exerciseSet } from "../../../internal/exercise/exerciseSet";
import { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { grip } from "../../../internal/handling/grip";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { timed } from "../../../internal/whole-body/timed";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionGesture } from "../../expression/expressive/AutoMovieMotionGesture";

const { act, at } = EXERCISE;

/**
 * Exercises by their names, from a person who stands: squats, lunges, push-ups, crunches, holds,
 * lifts and stretches.
 *
 * A name alone is enough. The side, the number of repetitions, weights in the hands and the thing
 * that an exercise needs are parameters. All lengths are shares of the leg or the arm of whoever
 * exercises, so one name fits every body. The seconds of any position can be stated instead.
 * Another exercise is `AutoMovieMotionPassage.course` or `AutoMovieMotionWorkout`.
 *
 * The body has the sites of a person, or says which of its own take their place.
 */
export namespace AutoMovieMotionExercise {
  /** Exercises on the ground alone. */
  export type Kind = keyof typeof ON_GROUND;

  /** Ground exercises whose repetitions can alternate sides. */
  export type AlternatingKind =
    | "lunge"
    | "twistedLunge"
    | "reverseLunge"
    | "shallowReverseLunge";

  /** Exercises on a wall, a bench or a box. */
  export type ThingKind = keyof typeof THING_EXERCISES;

  /** Thing exercises whose repetitions can alternate sides. */
  export type AlternatingThingKind = "stepUp";

  /** An exercise on the ground alone. Only unilateral stepping exercises accept `alternates`. */
  export type IOnGround =
    | (IWho & {
        readonly kind: AlternatingKind;
        readonly on?: undefined;
        /** Whether the side changes from one repetition to the next. `false` when absent. */
        readonly alternates?: boolean;
      })
    | (IWho & {
        readonly kind: Exclude<Kind, AlternatingKind>;
        readonly on?: undefined;
        readonly alternates?: never;
      });

  /** An exercise on a thing. Only `stepUp` accepts `alternates`. */
  export type IOnThing =
    | (IWho & {
        readonly kind: AlternatingThingKind;
        readonly on: IOn;
        /** Whether the side changes from one repetition to the next. `false` when absent. */
        readonly alternates?: boolean;
      })
    | (IWho & {
        readonly kind: Exclude<ThingKind, AlternatingThingKind>;
        readonly on: IOn;
        readonly alternates?: never;
      });

  /** The place of a thing that bears the body. */
  export interface IOn {
    /** The place, with `+Y` out of the thing. `+Z` is ahead of the body as it stands on a level thing, also where that is behind it, and up on a wall. */
    readonly site: IAutoMovieFrameReference;
  }

  /**
   * Do an exercise.
   *
   * @returns The act with the moments `begin`, `still`, one for each position under its name, such as
   *   `effort1`, `bottom1` or `low1` at the end of the first way, and `end`.
   */
  export function exercise(
    props: IOnGround | IOnThing,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, kind, side, still, count, alternates = false, expanded = false, order, loads, stood = at("begin"), ground = underFeet(body, stood), on, seconds },
    ) => {
      const hands: Readonly<Partial<Record<AutoMovieBodySide, string>>> = loads?.hands ?? {};
      const does: (p: exerciseBody.IBody) => IExerciseCourse = KINDS[kind];
      const { goes, rests = [], set, closes } = does(exerciseBody({
        body, stood, ground, act: at("goes").id, side, count, alternates, expanded, order, on: { site: on?.site ?? ground },
      }));
      const who = { body, stood };
      const weights: readonly string[] = [...new Set(SIDES.flatMap((hand) => hands[hand] ?? []))];
      const bodies: readonly [string, ...string[]] = [bodyOf.id(body), ...weights];
      const repeated = set?.turns.flatMap((
        { positions },
      ) => positions) ?? [];
      const arms = armsOf(body, hands, [...goes.positions, ...repeated, ...(closes?.positions ?? [])]);
      const done: number = goes.positions.length + repeated.length;
      const cycle = set === undefined ? null : exerciseSet({ who, bodies, set, rests, seconds, arms: arms.slice(goes.positions.length, done) });
      const into = timed(goes.positions, seconds);
      const out = timed(closes?.positions ?? [], seconds);
      const [leaves, ...follow] = beatsOf(who, out, "begin", weights);
      // Resolve the names over the entire course. A name from a different
      // phase is not missing, and a numbered override needs its own turn.
      const unused = seconds === undefined ? undefined : new Set(Object.keys(seconds));
      if (unused?.size) {
        for (const { name } of into) unused.delete(name);
        for (const { name } of repeated) unused.delete(name);
        for (const { name } of out) unused.delete(name);
        if (cycle?.count === 1) for (const [name] of cycle.moments) unused.delete(name);
      }
      /** The contacts and balances of a way. What ends where it begins is none. */
      const spans = (
        { contacts = [], balanced = [] }: Omit<IExerciseCourse.IWay, "positions">,
      ) =>
        ({ contacts: contacts.filter(({ from, to }) => from !== to), balanced: balanced.map((
          span,
        ) => ({ ...span, bodies })) });
      /** What both hands do on a way that is gone once. In the repetitions the pass says it. */
      const armsAt = (
        way: "goes" | "closes",
        since: string,
        positions: readonly IExerciseCourse.IPosition[],
        own: readonly armsOf.IArms[],
      ) => {
        const [first, ...others] = positions.map((
          { name },
          index,
        ): AutoMovieMotionGesture.IStroke =>
          ({ arrives: at(`${way}/${name}`), lasts: 0, shakes: [], places: own[index]!.ends.map((
            end,
          ) => ({ ...end, stance: UNSTATED })), shape: own[index]!.bends }));
        return first === undefined ? [] : [AutoMovieMotionGesture.gesture({ id: `${way}Arms`, location, from: at(`${way}/${since}`), strokes: [first, ...others], aims: [], returns: [], stance: UNSTATED })];
      };
      return {
        moments: [
          after("still", at("way/goes/still"), 0), ...into.map(({ name }) => after(name, at(`way/goes/${name}`), 0)),
          ...(cycle?.moments ?? []).map(([name, path]) => after(name, at(`way/${path}`), 0)), ...out.map((
            { name },
          ) => after(name, at(`way/closes/${name}`), 0)),
          after("end", at(`way/${leaves !== undefined ? "closes" : cycle === null ? "goes" : "reps"}/end`), 0),
          // An unused override cannot bind to a public moment with the same
          // name, such as the second visit of a compact cycle.
          ...(unused?.size ? Array.from(unused, (name, index) => ({
            type: "condition" as const, id: `timing${index}`, required: true,
            when: { type: "moment" as const, at: at(`seconds/${name}`) },
            that: { type: "after" as const, moment: at("begin") },
          })) : []),
        ],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), beats: [beat("still", still), ...beatsOf(who, into, "still", weights)],
            ...spans({ ...goes, contacts: [...(goes.contacts ?? []), ...(cycle?.beside ?? rests.map((
              { since, sets, on: down },
            ) => down({ from: since, to: null, sets })))] }),
          }),
          ...armsAt("goes", "still", into, arms),
          ...(cycle === null ? [] : [AutoMovieMotionPassage.repeat({
            id: "reps", location, from: at("goes/end"), period: cycle.period, count: cycle.count,
            parts: [{ id: "body", phase: 0, positions: cycle.positions, contacts: cycle.contacts, balanced: cycle.balanced, joints: [] }],
          })]),
          ...(leaves === undefined ? [] : [AutoMovieMotionPassage.course({ id: "closes", location, from: at("reps/end"), beats: [leaves, ...follow], ...spans(closes ?? {}) }), ...armsAt("closes", "begin", out, arms.slice(done))]),
          ...(loads === undefined ? [] : SIDES.flatMap((hand) => (hands[hand] === undefined ? [] : [AutoMovieMotionClosing.close({ ...grip.closes({ body, side: hand, on: hands[hand], depth: loads.depth, spread: loads.spread, parts: null }), id: `${hand}Grips`, location, from: at("begin"), arrives: loads.arrives, closes: loads.closes, lasts: null })]))),
        ],
      };
    });
  }

  /** What every exercise takes. */
  interface IWho extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** The side that works, or that begins where both take turns. The other one is its mirror image. */
    readonly side: AutoMovieBodySide;

    /** When standing ends and the first position sets out, counted from the begin. */
    readonly still: AutoMovieMotionWhen;

    /**
     * Repetitions, or pairs of them where the sides alternate. Those of the exercise when absent.
     * One that is held is done once.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count?: number;

    /** Whether each repetition is written out, so that `seconds` can time one of them alone. Equal ones are one pass that comes again when absent. */
    readonly expanded?: boolean;

    /** The sides of all repetitions in order, such as `["right", "left", "right"]`, instead of `count` and `alternates`. Each one is written out. */
    readonly order?: readonly [AutoMovieBodySide, ...AutoMovieBodySide[]];

    /**
     * Ids of what each hand holds (the same one twice for a bar in both) together with the
     * authored grip arrival and closing durations. The digits close on it until they touch it, and
     * its weight counts for the balance. They may press `depth` metres into it and count as closed
     * within `spread` metres of it.
     */
    readonly loads?: {
      readonly hands: Readonly<Partial<Record<AutoMovieBodySide, string>>>;
      readonly arrives: AutoMovieMotionWhen;
      readonly closes: AutoMovieMotionWhen;
      readonly depth: number;
      readonly spread: number;
    };

    /** Seconds from the position before, instead of those of the exercise, by the name of a position: `effort` for every repetition, `effort1` for the first one alone where each is written out, and `folds` on the way down to the ground. */
    readonly seconds?: timed.ISeconds;

    /** When it stood where its places are counted from. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. Between both soles as they stand when absent. */
    readonly ground?: IAutoMovieFrameReference;
  }
}

/** Every exercise that needs no thing. Those from a start to an effort and back are rows of one course. */
const ON_GROUND = {
  ...STANDING_EXERCISES,
  ...LEG_EXERCISES,
  ...ONE_LEG_EXERCISES,
  ...FLOOR_EXERCISES,
} as const;

const KINDS: Readonly<Record<AutoMovieMotionExercise.Kind | AutoMovieMotionExercise.ThingKind, (
  p: exerciseBody.IBody,
) => IExerciseCourse>> = {
  ...(Object.fromEntries(Object.entries(STANDING_EXERCISES).map(([name, row]) => [name, (
    p: exerciseBody.IBody,
  ) => repeatedExercise(p, row(p))])) as Record<keyof typeof STANDING_EXERCISES, (
    p: exerciseBody.IBody,
  ) => IExerciseCourse>),
  ...LEG_EXERCISES,
  ...ONE_LEG_EXERCISES,
  ...FLOOR_EXERCISES,
  ...THING_EXERCISES,
};
