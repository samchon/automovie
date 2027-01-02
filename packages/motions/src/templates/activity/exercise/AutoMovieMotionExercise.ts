import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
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
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import { located } from "../../../internal/statement/located";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { timed } from "../../../internal/whole-body/timed";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionGesture } from "../../expression/expressive/AutoMovieMotionGesture";
import { AutoMovieMotionGrip } from "../../interaction/handling/AutoMovieMotionGrip";

const { act, at } = EXERCISE;

/**
 * Exercises by their names, from a person who stands: squats, lunges, push-ups, crunches, holds,
 * lifts and stretches.
 *
 * A name says the positions and their seconds. The author says the side, the ground, how often and
 * how smoothly the positions repeat, weights in the hands and the thing that an exercise needs. All
 * lengths are shares of the leg or the arm of whoever exercises, so one name fits every body. The
 * seconds of any position can be stated instead.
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

  /** Ground exercises whose repetitions go on ahead, each from where the one before has ended. */
  export type WalkingKind = "walkingLunge" | "unbrokenWalkingLunge";

  /** Ground exercises that are gone through once. */
  export type HeldKind =
    | "plank"
    | "sidePlank"
    | "forearmPlank"
    | "hollowHold"
    | "mountainPose"
    | "quietStand"
    | "sunSalutation";

  /** Thing exercises that are gone through once. */
  export type HeldThingKind = "wallSit";

  /** An exercise on the ground alone. Only unilateral stepping exercises accept `alternates`. */
  export type IOnGround = IWho & { readonly on?: undefined } & (
    | ({ readonly kind: AlternatingKind } & IRepeats<boolean>)
    | ({ readonly kind: Exclude<Kind, AlternatingKind | WalkingKind | HeldKind> } & IRepeats<never>)
    | ({ readonly kind: WalkingKind } & IWalks)
    | ({ readonly kind: HeldKind } & IHolds)
  );

  /** An exercise on a thing. Only `stepUp` accepts `alternates`. */
  export type IOnThing = IWho & { readonly on: IOn } & (
    | ({ readonly kind: AlternatingThingKind } & IRepeats<boolean>)
    | ({ readonly kind: Exclude<ThingKind, AlternatingThingKind | HeldThingKind> } & IRepeats<never>)
    | ({ readonly kind: HeldThingKind } & IHolds)
  );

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
      { body, kind, side, still, count = 1, overlap, alternates = false, expanded = false, numbered = true, order, loads, stood: origin, ground: floor, on, seconds: overrides },
    ) => {
      const stood: IAutoMovieInstantReference = origin === undefined
        ? at("begin")
        : sharedMoment("@Exercise/stood", origin);
      const ground: IAutoMovieFrameReference = sharedFrame("@Exercise/ground", floor);
      const site: IAutoMovieFrameReference = on === undefined
        ? ground
        : sharedFrame("@Exercise/site", on.site);
      // Each override feeds the position and the bounds of its enclosing pass.
      const seconds: timed.ISeconds<IAutoMovieStagingNumber> | undefined =
        overrides === undefined ? undefined : Object.fromEntries(
          Object.entries(overrides).map(([name, value], index) =>
            [name, sharedNumber(`@Exercise/duration${index}`, value)],
          ),
        );
      // An order is gone through once, and so is what is held.
      const hands: Readonly<Partial<Record<AutoMovieBodySide, string>>> = loads?.hands ?? {};
      const paired = hands.left !== undefined && hands.right !== undefined;
      const does: (p: exerciseBody.IBody) => IExerciseCourse = KINDS[kind];
      const { goes, rests = [], set, closes } = does(exerciseBody({
        body, stood, ground, act: at("goes").id, side, count, alternates, expanded, order, on: { site },
      }));
      const who = { body, stood };
      const weights: readonly string[] = loads === undefined ? [] : [...new Set(SIDES.flatMap((hand) => hands[hand] ?? []))];
      const bodies: readonly [string, ...string[]] = [bodyOf.id(body), ...weights];
      const repeated = set?.turns.flatMap((
        { positions },
      ) => positions) ?? [];
      const cycle = set === undefined ? null : exerciseSet({
        who, bodies, set, rests, seconds, numbered, arms: armsOf(body, hands, repeated),
      });
      const into = timed(goes.positions, seconds);
      const out = timed(closes?.positions ?? [], seconds);
      const [leaves, ...follow] = beatsOf(who, out, "begin", weights);
      // A compact pass has a single timing per position. Its numbered visits are read-only.
      const timingNames: readonly string[] = seconds === undefined ? [] : Object.keys(seconds);
      const timings: Map<string, IAutoMovieInstantReference> | undefined = timingNames.length ? new Map() : undefined;
      if (timings) {
        for (const { name } of into) timings.set(name, at(`way/goes/${name}`));
        if (cycle !== null)
          for (const [index, { name }] of repeated.entries()) {
            const position: IAutoMovieInstantReference = { ...at(`way/reps/way/${cycle.positions[index]!.name}`), pass: 0 };
            timings.set(name, position);
            if (cycle.count === 1) timings.set(cycle.moments[index]![0], position);
          }
        for (const { name } of out) timings.set(name, at(`way/closes/${name}`));
      }
      /** The contacts and balances of a way. What ends where it begins is none. */
      const spans = (
        { contacts = [], balanced = [] }: Omit<IExerciseCourse.IWay, "positions">,
      ) =>
        ({ contacts, balanced: balanced.map((
          span,
        ) => ({ ...span, bodies })) });
      /** What both hands do on a way that is gone once. In the repetitions the pass says it. */
      const armsAt = (
        way: "goes" | "closes",
        since: string,
        positions: readonly Pick<IExerciseCourse.IPosition, "name">[],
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
          ...(paired && loads !== undefined ? [
            comes("gripArrival", at("begin"), loads.arrives),
            comes("gripClosed", at("gripArrival"), loads.closes),
          ] : []),
          after("still", at("way/goes/still"), 0), ...into.map(({ name }) => after(name, at(`way/goes/${name}`), 0)),
          ...(numbered && cycle ? cycle.moments : []).map(([name, path]) => after(name, at(`way/${path}`), 0)), ...out.map((
            { name },
          ) => after(name, at(`way/closes/${name}`), 0)),
          after("end", at(`way/${leaves !== undefined ? "closes" : cycle === null ? "goes" : "reps"}/end`), 0),
          // Every supplied name has to bind in this scope, even if a public beat has the same name.
          ...(timings ? [{
            type: "group" as const, id: "seconds",
            statements: located(location, Array.from(timings, ([name, target]) => after(name, target, 0))),
          }, ...timingNames.map((name, index) => after(`timing${index}`, at(`seconds/${name}`), 0))] : []),
        ],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), beats: [beat("still", still), ...beatsOf(who, into, "still", weights)],
            ...spans({ ...goes, contacts: [...(goes.contacts ?? []), ...(cycle?.beside ?? rests.map((
              { since, sets, on: down },
            ) => down({ from: since, to: null, sets })))] }),
          }),
          ...armsAt("goes", "still", into, armsOf(body, hands, goes.positions)),
          // Every kind that repeats requires an overlap. Were one missing, `end` would name repetitions that are not there, which the staging reports.
          ...(cycle === null || overlap === undefined ? [] : [AutoMovieMotionPassage.repeat({
            id: "reps", location, from: at("goes/end"), period: cycle.period, count: cycle.count, numbered,
            parts: [{ id: "body", phase: 0, overlap, positions: cycle.positions, contacts: cycle.contacts, balanced: cycle.balanced, joints: [] }],
          })]),
          ...(leaves === undefined ? [] : [
            AutoMovieMotionPassage.course({ id: "closes", location, from: at("reps/end"), beats: [leaves, ...follow], ...spans(closes ?? {}) }),
            ...armsAt("closes", "begin", out, armsOf(body, hands, closes?.positions ?? [])),
          ]),
          ...(loads === undefined ? [] : SIDES.flatMap((hand) =>
            hands[hand] === undefined ? [] : [
              AutoMovieMotionClosing.close({
                ...AutoMovieMotionGrip.closes({
                  ...AutoMovieMotionGrip.CUPPED,
                  body,
                  side: hand,
                  on: hands[hand],
                  depth: sharedNumber("@Exercise/loadDepth", loads.depth),
                  spread: sharedNumber("@Exercise/loadSpread", loads.spread),
                  parts: null,
                }),
                id: `${hand}Grips`,
                location,
                from: at("begin"),
                arrives: paired ? at("gripArrival") : loads.arrives,
                closes: paired ? at("gripClosed") : loads.closes,
                lasts: null,
              }),
            ],
          )),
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
     * Ids of what each hand holds (the same one twice for a bar in both) together with the
     * authored grip arrival and closing durations. The digits close on it until they touch it, and
     * its weight counts for the balance. They may press `depth` metres into it and count as closed
     * within `spread` metres of it.
     */
    readonly loads?: {
      readonly hands: Readonly<Partial<Record<AutoMovieBodySide, string>>>;
      readonly arrives: AutoMovieMotionWhen;
      readonly closes: AutoMovieMotionWhen;
      readonly depth: IAutoMovieStagingNumber;
      readonly spread: IAutoMovieStagingNumber;
    };

    /** Seconds from the position before, instead of those of the exercise, by the name of a position: `effort` for every repetition, `effort1` for the first one alone where each is written out, and `folds` on the way down to the ground. */
    readonly seconds?: timed.ISeconds<IAutoMovieStagingNumber>;

    /** When it stood where its places are counted from. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;
  }

  /** How the positions of an exercise come again. */
  type IRepeats<Alternates extends boolean> = {
    /**
     * Share of each way to a later position by which the body may set out before it reaches the last
     * one, from 0 to one half. 0 stops it at each position.
     */
    readonly overlap: IAutoMovieStagingNumber;

    /** Publish each repetition's numbered moments. Defaults to true. With false, the positions remain in the cycle and still accept the same timing overrides. */
    readonly numbered?: boolean;
  } & (
    | {
        /**
         * Repetitions, or pairs of them where the sides alternate.
         *
         * @minimum 1
         * @multipleOf 1
         */
        readonly count: number;

        /** Whether the side changes from one repetition to the next. `false` when absent. */
        readonly alternates?: Alternates;

        /** Whether each repetition is written out, so that `seconds` can time one of them alone. Equal ones are one pass that comes again when absent. */
        readonly expanded?: boolean;
        readonly order?: never;
      }
    | {
        readonly count?: never;
        readonly alternates?: never;
        readonly expanded?: never;

        /** The sides of all repetitions in order, such as `["right", "left", "right"]`. Each one is written out. */
        readonly order: readonly [AutoMovieBodySide, ...AutoMovieBodySide[]];
      }
  );

  /** How often an exercise goes on ahead. */
  interface IWalks extends Omit<IHolds, "count"> {
    /**
     * Repetitions, whose sides alternate.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;
  }

  /** Nothing comes again. */
  interface IHolds {
    readonly count?: never;
    readonly overlap?: never;
    readonly numbered?: never;
    readonly alternates?: never;
    readonly expanded?: never;
    readonly order?: never;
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
