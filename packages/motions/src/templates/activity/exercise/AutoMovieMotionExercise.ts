import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { FLOOR_EXERCISES } from "../../../internal/exercise/FLOOR_EXERCISES";
import type { IExerciseCourse } from "../../../internal/exercise/IExerciseCourse";
import { LEG_EXERCISES } from "../../../internal/exercise/LEG_EXERCISES";
import { ONE_LEG_EXERCISES } from "../../../internal/exercise/ONE_LEG_EXERCISES";
import { STANDING_EXERCISES } from "../../../internal/exercise/STANDING_EXERCISES";
import { THING_EXERCISES } from "../../../internal/exercise/THING_EXERCISES";
import { exerciseBody } from "../../../internal/exercise/exerciseBody";
import { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { onPart } from "../../../internal/statement/onPart";
import type { IFingers } from "../../../internal/whole-body/IFingers";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { armBends } from "../../../internal/whole-body/armBends";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { bendsOf } from "../../../internal/whole-body/bendsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { timed } from "../../../internal/whole-body/timed";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionGesture } from "../../expression/expressive/AutoMovieMotionGesture";
import { grip } from "../../../internal/handling/grip";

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

  /** Exercises on a wall, a bench or a box. */
  export type ThingKind = keyof typeof THING_EXERCISES;

  /** What every exercise takes. */
  interface IWho extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** The side that works, or that begins where both take turns. The other one is its mirror image. */
    readonly side: AutoMovieBodySide;

    /** Seconds of standing before the first position sets out. */
    readonly still: number;

    /**
     * Repetitions. Those of the exercise, two or three, when absent. One that is held is done once.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count?: number;

    /** Whether the side changes from one repetition to the next where one side works. `false` when absent. */
    readonly alternates?: boolean;

    /**
     * Ids of what each hand holds (the same one twice for a bar in both) together with the
     * authored grip arrival and closing durations. The digits close on it until they touch it, and
     * its weight counts for the balance.
     */
    readonly loads?: {
      readonly hands: Readonly<Partial<Record<AutoMovieBodySide, string>>>;
      readonly arrives: AutoMovieMotionWhen;
      readonly closes: AutoMovieMotionWhen;
    };

    /** Seconds from the position before to single ones, instead of those of the exercise: by the name of a position, such as `effort1`, or without its number for every repetition, such as `effort` and `back`. The way down to the ground has names of its own, such as `folds`. */
    readonly seconds?: timed.ISeconds;

    /** When it stood where its places are counted from. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. Between both soles as they stand when absent. */
    readonly ground?: IAutoMovieFrameReference;
  }

  /** An exercise on the ground alone. */
  export interface IOnGround extends IWho {
    readonly kind: Kind;
    readonly on?: undefined;
  }

  /** An exercise on a thing. */
  export interface IOnThing extends IWho {
    readonly kind: ThingKind;
    readonly on: IOn;
  }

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
  export function exercise(props: IOnGround | IOnThing): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, kind, side, still, count, alternates = false, loads, stood = at("begin"), ground = underFeet(body, stood), on, seconds }) => {
      const hands: Readonly<Partial<Record<AutoMovieBodySide, string>>> = loads?.hands ?? {};
      const does: (p: exerciseBody.IBody) => IExerciseCourse = KINDS[kind];
      const { contacts, balanced, repeat, ...course } = does(exerciseBody({
        body, stood, ground, act: "goes", side, count, alternates, on: { site: on?.site ?? ground },
      }));
      const weights: readonly string[] = [...new Set(SIDES.flatMap((hand) => hands[hand] ?? []))];
      const closes = loads === undefined ? [] : SIDES.flatMap((hand) => (hands[hand] === undefined ? [] : [AutoMovieMotionClosing.close({ ...grip.closes({ body, side: hand, on: hands[hand] }), id: `${hand}Grips`, location, from: at("begin"), arrives: loads.arrives, closes: loads.closes, lasts: null })]));
      if (repeat !== undefined && seconds === undefined) {
        const who = { body, stood };
        const { hipsAt, massOver, chestAt, trunkAt } = standsOn(who);
        const { before, beforeContacts, balanced: beforeBalanced, period, count: passes, pass, passContacts, after: tail, afterContacts } = repeat;
        const passPositions: readonly AutoMovieMotionPassage.IRepeat.IPosition[] = pass.map(({ name, share, of, over, bears, hips, leans, chest = bears === undefined && leans === undefined ? hips : null, feet = [], bends }) => {
          const lean: number | null = leans !== undefined ? leans : bears === undefined || chest !== null ? null : 0;
          const placed = hips ?? (bears === undefined ? null : OPEN_HIPS);
          return {
            name,
            share,
            ...(of === undefined ? {} : { of }),
            root: placed === null ? null : hipsAt(placed, over),
            named: [...(bears === undefined ? [] : [massOver(bears, weights)]), ...(chest === null ? [] : [chestAt(chest, over)]), ...(lean === null ? [] : [trunkAt(lean)]), ...feet],
            bends: bends === undefined ? [] : bendsOf(body, bends),
          };
        });
        const entries: readonly (readonly [moment: string, inner: string, pose: IExerciseCourse.IPose])[] = [
          ...before.map(({ name, arrives: _a, ...pose }) => [name, `goes/${name}`, pose] as const),
          ...Array.from({ length: passes }, (_, index) => pass.map((one) => [one.at(index + 1), `reps/way/${one.name}${index}`, one] as const)).flat(),
          ...tail.map(({ name, arrives: _a, ...pose }) => [name, `closes/${name}`, pose] as const),
        ];
        const [first, ...others] = strokesOf(body, entries.map(([, inner, pose]) => ({ pose, arrives: at(inner) })), hands);
        const [firstTail, ...otherTail] = beatsOf(who, tail, "begin", weights);
        return {
          moments: [
            after("still", at("way/goes/still"), 0),
            ...entries.map(([name, inner]) => after(name, at(`way/${inner}`), 0)),
            after("end", at("way/closes/end"), 0),
          ],
          way: [
            AutoMovieMotionPassage.course({
              id: "goes", location, from: at("begin"), beats: [beat("still", still), ...beatsOf(who, before, "still", weights)],
              contacts: beforeContacts.filter(({ from, to }) => from !== to), balanced: beforeBalanced.map((span) => ({ ...span, bodies: [bodyOf.id(body), ...weights] })),
            }),
            AutoMovieMotionPassage.repeat({
              id: "reps", location, from: at("goes/ready"), period: { least: period, most: period }, count: passes,
              parts: [{ id: "body", phase: 0, positions: passPositions, contacts: passContacts, joints: [] }],
            }),
            AutoMovieMotionPassage.course({
              id: "closes", location, from: at("reps/end"), beats: [firstTail!, ...otherTail],
              contacts: afterContacts.filter(({ from, to }) => from !== to), balanced: [],
            }),
            AutoMovieMotionGesture.gesture({ id: "arms", location, from: at("goes/still"), strokes: [first!, ...others], aims: [], returns: [], stance: UNSTATED }),
            ...closes,
          ],
        };
      }
      const positions = timed(course.positions, seconds);
      const [first, ...others] = strokesOf(body, positions.map(({ name, arrives: _a, ...pose }) => ({ pose, arrives: at(`goes/${name}`) })), hands);
      return {
        moments: [...["still", ...positions.map(({ name }) => name)].map((name) => after(name, at(`way/goes/${name}`), 0)), after("end", at("way/goes/end"), 0)],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), beats: [beat("still", still), ...beatsOf({ body, stood }, positions, "still", weights)],
            // What ends where it begins is none, as where no way lies between two repetitions.
            contacts: contacts.filter(({ from, to }) => from !== to), balanced: balanced.map((span) => ({ ...span, bodies: [bodyOf.id(body), ...weights] })),
          }),
          AutoMovieMotionGesture.gesture({ id: "arms", location, from: at("goes/still"), strokes: [first!, ...others], aims: [], returns: [], stance: UNSTATED }),
          ...closes,
        ],
      };
    });
  }
}

/** What both hands do at each position. */
function strokesOf(
  body: IAutoMovieMotionBody,
  positions: readonly { readonly pose: IExerciseCourse.IPose; readonly arrives: IAutoMovieInstantReference }[],
  loads: Readonly<Partial<Record<AutoMovieBodySide, string>>>,
): readonly AutoMovieMotionGesture.IStroke[] {
  const kept: Record<AutoMovieBodySide, IFingers> = { left: {}, right: {} };
  return positions.map(({ pose: { arms, hands = {}, meets = [] }, arrives }) => {
    const shown = SIDES.map((side) => {
      const hand: IExerciseCourse.IHand = hands[side] ?? { fingers: {}, arm: arms };
      // A hand keeps its fingers until a position changes them, and those round a weight all the time.
      kept[side] = loads[side] === undefined ? hand.fingers ?? kept[side] : {};
      return { side, at: hand.at, arm: hand.at === undefined ? hand.arm : undefined, fingers: kept[side] };
    });
    return {
      arrives, lasts: 0, shakes: [],
      places: [
        ...shown.flatMap(({ side, at: place }) => (place === undefined ? [] : [{ end: onPart(body, `${side}Palm`), target: grip.placeFor({ ...place, body, side }), hold: NEARLY, stance: UNSTATED }])),
        ...meets.map(([end, target, hold]) => ({ end: onPart(body, end), target, hold, stance: UNSTATED })),
      ],
      shape: shown.flatMap(({ side, arm, fingers }) => [...(arm === undefined ? [] : armBends({ body, side }, arm)), ...grip.bends({ body, side }, fingers)]),
    };
  });
}

/** Every exercise that needs no thing. Those from a start to an effort and back are rows of one course. */
const ON_GROUND = { ...STANDING_EXERCISES, ...LEG_EXERCISES, ...ONE_LEG_EXERCISES, ...FLOOR_EXERCISES } as const;

const KINDS: Readonly<Record<AutoMovieMotionExercise.Kind | AutoMovieMotionExercise.ThingKind, (p: exerciseBody.IBody) => IExerciseCourse>> = {
  ...(Object.fromEntries(Object.entries(STANDING_EXERCISES).map(([name, row]) => [name, (p: exerciseBody.IBody) => repeatedExercise(p, row(p))])) as Record<keyof typeof STANDING_EXERCISES, (p: exerciseBody.IBody) => IExerciseCourse>),
  ...LEG_EXERCISES, ...ONE_LEG_EXERCISES, ...FLOOR_EXERCISES, ...THING_EXERCISES,
};

/** Hips that face ahead, wherever they are. */
const OPEN_HIPS = { x: null, y: null, z: null } as const;

/** A hand in the air says the same within ten degrees. */
const TEN = bounded(10);
const NEARLY: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };
