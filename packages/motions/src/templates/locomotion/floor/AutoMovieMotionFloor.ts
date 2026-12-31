import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { standingAt } from "../../../internal/locomotion/standingAt";
import { PASSAGE } from "../../../internal/statement/PASSAGE";
import { after } from "../../../internal/statement/after";
import { located } from "../../../internal/statement/located";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { FEET } from "../../../internal/whole-body/FEET";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { armBends } from "../../../internal/whole-body/armBends";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { floorWays } from "../../../internal/whole-body/floorWays";
import type { standsOn } from "../../../internal/whole-body/standsOn";
import { timed } from "../../../internal/whole-body/timed";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

/**
 * A person who stands goes down to the ground, on the seat, the back, the front, both hands, or
 * hands and knees, and gets up from there.
 *
 * The body has the sites of a person, or says which of its own take their place: soles, heels and toe pads, palms, knees, `seat`,
 * `lowerBack`, `upperBack`, `headBack`, `abdomen` and `sternum`, and the link `chest`.
 */
export namespace AutoMovieMotionFloor {
  /** What the body comes down on. */
  export type Onto = keyof typeof ENDS;

  /** The form of a person who gets down without haste. Chosen, not measured. */
  export const FORM: Readonly<Record<keyof floorWays.IForm, number>> = floorWays.FORM;

  /** A way down. */
  export interface IDown extends IAutoMovieMotionStart {
    /** Who goes down. */
    readonly body: IAutoMovieMotionBody;

    readonly onto: Onto;

    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;

    /** The foot that steps back first, onto the front, the hands or all fours. Both feet stay on the way to the seat and the back. */
    readonly side: AutoMovieBodySide;

    /** Support positions and elbow bend, such as `FORM`. Give the same form on the return to keep the same footholds. */
    readonly form: floorWays.IForm;

    /** Opening hold duration before the first beat sets out. */
    readonly still: AutoMovieMotionWhen;

    /** When single moments come, counted from the one before, by their names, such as `folds`, `steps` and `plank`, or `crouches`, `props` and `seated`. The seconds of the usual way when absent. */
    readonly seconds?: timed.ISeconds<AutoMovieMotionWhen>;
  }

  /**
   * Go down and stay there. An arm hangs or swings where its hand touches nothing. The last moment before `end` is `seated`, `supine`, `prone`, `plank` or
   * `fours`.
   */
  export function down(
    { body, onto, ground: surface, side: first, form, still, seconds, ...start }: IDown,
  ): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = standingAt(start.from);
    const ground: IAutoMovieFrameReference = sharedFrame("@Passage/ground", surface);
    const way: floorWays.IWay = floorWays({ body, stood, form: formed(form), ground, first })[WAYS[onto]]();
    return course({
      ...start,
      balanced: way.balanced,
      contacts: [
        ...way.contacts,
        ...ENDS[onto].map((part) => way.on(part, null)),
      ],
      beats: [
        beat("still", still),
        ...posed({ body, stood }, timed(way.positions, seconds)),
      ],
    }, seconds);
  }

  /** The way up. */
  export interface IUp
    extends
      IAutoMovieMotionStart,
      Pick<IDown, "body" | "ground" | "side" | "form" | "still" | "seconds"> {
    /** What the body lies, sits or is propped on at the begin. */
    readonly off: Onto;

    /** The moment at which it stood where it stands again, such as the one before it went down. */
    readonly stood: IAutoMovieInstantReference;
  }

  /**
   * Get up and stand on the places that both feet had, through the declared ascending way, with
   * hanging arms at the end.
   *
   * @returns The act with the moments `begin`, the opening floor beat, the ascending beats, `stands` and `end`.
   */
  export function up(
    { body, off, ground: surface, stood: origin, side: first, form, still, seconds, ...start }: IUp,
  ): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = standingAt(start.from, origin);
    const ground: IAutoMovieFrameReference = sharedFrame("@Passage/ground", surface);
    const way: floorWays.IUpWay = floorWays({ body, stood, form: formed(form), ground, lay: standingAt(start.from), first })[UP_WAYS[off]]();
    return course({
      ...start,
      beats: [
        beat(way.start, still),
        ...posed({ body, stood }, timed(way.positions, seconds), way.start),
      ],
      contacts: way.contacts,
      balanced: way.balanced,
    }, seconds);
  }
}

/** The beats of a way with the joints of every arm whose hand touches nothing. A hand that bears goes to its contact. */
function posed(
  who: standsOn.IStanding,
  positions: readonly floorWays.IPosition<AutoMovieMotionWhen>[],
  first?: string,
): readonly AutoMovieMotionPassage.ICourse.IBeat[] {
  return beatsOf(who, positions, first).map((given, index) => {
    const { arms, hands = {} } = positions[index]!;
    return {
      ...given,
      bends: [
        ...(given.bends ?? []),
        ...SIDES.filter((side) => hands[side] === undefined)
          .flatMap((side) => armBends({ body: who.body, side }, arms)),
      ],
    };
  });
}

/** The supports and joints of one way read each quantity of the form once. */
function formed(form: floorWays.IForm): floorWays.IForm {
  return {
    reach: sharedNumber("@Passage/form.reach", form.reach),
    palms: sharedNumber("@Passage/form.palms", form.palms),
    back: sharedNumber("@Passage/form.back", form.back),
    shank: sharedNumber("@Passage/form.shank", form.shank),
    seat: sharedNumber("@Passage/form.seat", form.seat),
    elbow: sharedNumber("@Passage/form.elbow", form.elbow),
  };
}

/** Bind each override to a position, excluding the opening hold and the course boundaries. */
function course(
  props: AutoMovieMotionPassage.ICourse,
  seconds: timed.ISeconds<AutoMovieMotionWhen> | undefined,
): IAutoMovieStagingGroup {
  const group: IAutoMovieStagingGroup = AutoMovieMotionPassage.course(props);
  const names: readonly string[] = Object.keys(seconds ?? {});
  if (names.length === 0) return group;
  const [, ...positions] = props.beats;
  return {
    ...group,
    statements: [
      ...group.statements,
      ...located(props.location, [
        {
          type: "group",
          id: "seconds",
          statements: located(props.location, positions.map(({ name }) => after(name, PASSAGE.at(name), 0))),
        },
        ...names.map((name, index) => after(`timing${index}`, PASSAGE.at(`seconds/${name}`), 0)),
      ]),
    ],
  };
}

const WAYS = {
  seat: "seated",
  back: "supine",
  front: "prone",
  hands: "plank",
  fours: "fours",
} as const;
const UP_WAYS = {
  seat: "seatedUp",
  back: "supineUp",
  front: "proneUp",
  hands: "plankUp",
  fours: "foursUp",
} as const;
const TOES = ["leftToePads", "rightToePads"] as const;
const ENDS = {
  seat: ["seat", ...FEET],
  back: ["seat", "lowerBack", "upperBack", "headBack", ...FEET],
  front: ["abdomen", "sternum", ...TOES],
  hands: ["leftPalm", "rightPalm", ...TOES],
  fours: ["leftPalm", "rightPalm", "leftKnee", "rightKnee", ...TOES],
} as const;
