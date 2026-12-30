import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { ANIMAL_ACTS } from "../../../internal/legged/ANIMAL_ACTS";
import { ANIMAL_GAITS } from "../../../internal/legged/ANIMAL_GAITS";
import type { IAnimalAct } from "../../../internal/legged/IAnimalAct";
import type { IAnimalGait } from "../../../internal/legged/IAnimalGait";
import { OPEN } from "../../../internal/statement/OPEN";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { ZERO } from "../../../internal/statement/ZERO";
import { after } from "../../../internal/statement/after";
import { during } from "../../../internal/statement/during";
import { gone } from "../../../internal/statement/gone";
import { labelled } from "../../../internal/statement/labelled";
import { leaning } from "../../../internal/statement/leaning";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { wished } from "../../../internal/statement/wished";
import { beat } from "../../../internal/whole-body/beat";
import { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

const { act, at } = labelled("Animal");

/**
 * What animals do on their feet, by name or by rows of the author.
 *
 * A row counts in shares of a size of the body, such as the height of its trunk, so it serves a
 * horse, its foal and a dog alike.
 */
export namespace AutoMovieMotionAnimal {
  /** Names of the acts: rear, buck, leap, bow, sit, lie, fall, paw, shake and others. */
  export type IActName = keyof typeof ANIMAL_ACTS;

  /** Names of the gaits, from the walk of a horse to the wave of a centipede. */
  export type IGaitName = keyof typeof ANIMAL_GAITS;

  /** An act in the words of the author. */
  export type IRow = IAnimalAct;

  /** A gait in the words of the author. */
  export type IGait = IAnimalGait;

  /** Which animal does what. */
  export interface IAct extends IAutoMovieMotionStart {
    /** Id of the body. */
    readonly body: string;

    /** A frame that rides its trunk, with `+Y` up and `+Z` ahead at the begin. */
    readonly trunk: IAutoMovieFrameReference;

    /** What its feet stand on. */
    readonly ground: IAutoMovieFrameReference;

    /** Metres of a share of 1, such as the height of its trunk. */
    readonly size: number;

    /** Sites of its feet. */
    readonly feet: readonly string[];

    /** The act, by its name or as a row. */
    readonly what: IActName | IRow;

    /**
     * Id of a symmetry of the rig through which the act is read, such as the one that makes a kick
     * of the left foot one of the right. It is read as its row says when absent.
     */
    readonly symmetry?: string;
  }

  /**
   * Go through postures over feet that stand, are raised or leap.
   *
   * The trunk is stated by its place and attitude and a foot by where it stands or is raised to.
   * The joints of the legs follow. A joint that a row names and the body has not is a finding.
   *
   * @returns The act with the moments `begin` and `end`, which comes with the last beat, and a
   *   moment for each beat under its name.
   */
  export function does(props: IAct): IAutoMovieStagingGroup {
    const { location, body, size, symmetry } = props;
    const does: IAutoMovieStagingGroup = act(props, (
      { trunk: rider, ground: supportFrame, feet, what },
    ) => {
      const rides: IAutoMovieFrameReference = sharedFrame("@Animal/trunk", rider);
      const ground: IAutoMovieFrameReference = sharedFrame("@Animal/ground", supportFrame);
      const { over, beats, stands = {}, others: unnamed, rests = [], swings, openTrunk = false } = rowOf(what);
      const base: IAutoMovieFrameReference = AutoMovieMotionFrame.held(rides, at("begin"));
      const groundAtBegin = AutoMovieMotionFrame.held(ground, at("begin"));
      /** The pivot frame between the named sites at the begin, aligned with the trunk. */
      const pivotAtBegin: IAutoMovieFrameReference = over === undefined
        ? base
        : AutoMovieMotionFrame.held({
            type: "aligned",
            place: over.length === 1
              ? AutoMovieMotionFrame.on(body, over[0])
              : { type: "between", members: over.map((site) => ({ frame: AutoMovieMotionFrame.on(body, site), weight: 1 })) },
            attitude: rides,
          }, at("begin"));
      /** Frame riding rigidly with the trunk, whose origin at the begin stands at the pivot. */
      const trunk: IAutoMovieFrameReference = over === undefined
        ? rides
        : { type: "carried", frame: pivotAtBegin, from: base, to: rides };
      const near = { distance: sized.times(0.02, size), angle: 4 };
      /** How far a foot in the air may lie from its place. */
      const swung = { distance: sized.times(0.03, size), angle: 40 };
      const foothold = (
        foot: string,
        goes: IAnimalAct.IPlace,
        turn: number,
        slides: boolean,
      ): IAutoMovieFrameReference => {
        const origin = AutoMovieMotionFrame.facing(AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body, foot), at("begin")));
        // A point foot turns with the shank. Its slide follows the support plane.
        const stand: IAutoMovieFrameReference = slides ? { type: "aligned", place: origin, attitude: groundAtBegin } : origin;
        const stood = gone(stand, scaled(goes, size), rides, at("begin"));
        return turn === 0 ? stood : { type: "carried", frame: stood, from: pivotAtBegin, to: AutoMovieMotionFrame.beside(pivotAtBegin, undefined, leaning({ yaw: turn })) };
      };
      /** Where a foot stood, in the axes that the trunk then had. */
      const levelFoot = (foot: string): IAutoMovieFrameReference => ({ type: "aligned", place: AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body, foot), at("begin")), attitude: base });
      const carriedFoot = (foot: string): IAutoMovieFrameReference => ({ type: "carried", frame: levelFoot(foot), from: base, to: rides });
      const [first, ...others] = beats.map((
        { name, raised = {}, tucked = {}, sets = null },
      ) => beat(name, at(name), {
        sets,
        named: [
          ...Object.entries(raised).map(([foot, place]) => ({ frame: AutoMovieMotionFrame.on(body, foot), in: levelFoot(foot), place: scaled(place, size), spread: swung })),
          ...Object.entries(tucked).map(([foot, place]) => ({ frame: AutoMovieMotionFrame.on(body, foot), in: carriedFoot(foot), place: scaled(place, size), spread: swung })),
        ],
      }));
      const marks = beats.flatMap(({ name, trunk: lies }) => (lies === undefined ? [] : [{ name, ...lies }]));
      const bent = beats.flatMap(({ name, bends }) => (bends === undefined ? [] : [{ when: at(name), values: valuesOf(bends) }]));
      const last: string = beats[beats.length - 1]!.name;
      const contacts: AutoMovieMotionPassage.ICourse.IContact[] = [];
      const landings: StatementDraft[] = [];
      const support = (
        a: IAutoMovieFrameReference,
        b: IAutoMovieFrameReference,
        hold: IAutoMovieDirections,
        { from, to, sets = null }: Pick<IAnimalAct.IStand, "from" | "to" | "sets">,
      ): void => {
        // A landing at the final beat has no interval after it.
        if (to === null && from === last)
          landings.push(wished(`landing${landings.length}`, at(last), {
            end: AutoMovieMotionFrame.facing(b), target: a, hold,
          }, sets === null ? undefined : at(sets)));
        else contacts.push({ a, b, hold, from, to: to ?? at("end"), sets });
      };
      // Explicit sites still name contacts when the default foot list omits them.
      const extra = Object.keys(stands).filter((foot) => !feet.includes(foot));
      for (const foot of [...feet, ...extra])
        for (const stand of Object.hasOwn(stands, foot) ? stands[foot]! : unnamed) {
          const { at: place = {}, turn = 0, slides = false } = stand;
          support(
            { type: "carried", frame: foothold(foot, place, turn, slides), from: groundAtBegin, to: ground },
            AutoMovieMotionFrame.on(body, foot), slides ? SLIDING : AutoMovieMotionLegs.STANDS, stand,
          );
        }
      for (const rest of rests)
        support(rest.on ?? ground, AutoMovieMotionFrame.on(body, rest.site), LYING, rest);
      const axis = (value: number | null | undefined): IAutoMovieDirection =>
        (value === null ? OPEN : { type: "held", value: sized.times(value ?? 0, size) });
      const trunkWay: readonly StatementDraft[] = openTrunk
        ? marks.flatMap((
          { name, x, y, z, pitch, yaw, roll },
          index,
        ): readonly StatementDraft[] => {
            const from = at(index === 0 ? "begin" : marks[index - 1]!.name);
            return [
              {
                type: "goal", id: `trunkPlace${index}`, when: { type: "moment", at: at(name) }, approach: { from },
                aim: { type: "frame", frame: trunk, in: pivotAtBegin, tolerance: near, hold: { x: axis(x), y: axis(y), z: axis(z), turnX: OPEN, turnY: OPEN, turnZ: OPEN } },
              },
              {
                type: "goal", id: `trunkTurn${index}`, when: { type: "moment", at: at(name) }, approach: { from },
                aim: { type: "frame", frame: trunk, in: AutoMovieMotionFrame.beside(pivotAtBegin, undefined, leaning({ pitch, yaw, roll })), tolerance: near, hold: { x: OPEN, y: OPEN, z: OPEN, turnX: ZERO, turnY: ZERO, turnZ: ZERO } },
              },
            ];
          })
        : [{
            type: "path", id: "trunk", during: during(at("begin"), at(marks[marks.length - 1]?.name ?? last)), pace: { type: "keyed" }, tolerance: near,
            course: {
              type: "points", frame: trunk, in: pivotAtBegin,
              points: marks.length === 0
                ? [{ place: ORIGIN, at: at("begin") }, { place: ORIGIN, at: at(last) }]
                : [{ place: ORIGIN, at: at("begin") }, ...marks.map((
                  { name, x, y, z },
                ) => ({ place: ORIGIN, shift: scaled({ x, y, z }, size), at: at(name) }))],
              attitude: { type: "keyed", keys: [{ at: at("begin"), rotation: leaning({}) }, ...marks.map((
                { name, ...lies },
              ) => ({ at: at(name), rotation: leaning(lies) }))] },
            },
          }];
      return {
        moments: [
          ...beats.map(({ name, arrives }, index): StatementDraft => after(name, at(beats[index - 1]?.name ?? "begin"), arrives)),
          after("end", at(last), 0),
        ],
        way: [
          ...trunkWay,
          AutoMovieMotionPassage.course({
            id: "feet", location, from: at("begin"), beats: [first!, ...others], balanced: [],
            contacts,
          }),
          ...landings,
          ...(bent.length === 0 ? [] : [AutoMovieMotionPosture.play({ id: "joints", location, from: at("begin"), body, pace: { type: "eased" }, keys: [bent[0]!, ...bent.slice(1)] })]),
          ...(swings === undefined ? [] : [AutoMovieMotionPosture.layOver({
            id: "swings", location, from: at("begin"), lasts: at("end"), ramp: swings.ramp,
            on: Object.entries(swings.joints).map(([joint, factor]) => ({ type: "coordinate" as const, coordinate: { body, ...namedJoint(joint) }, factor })),
            law: { type: "wave", period: swings.period, sines: [{ amplitude: 1, phase: 0 }] },
          })]),
        ],
      };
    });
    return symmetry === undefined
      ? does
      : { ...does, symmetries: [{ body, symmetry }] };
  }

  /** The row of every named act, to go through them all or to begin a row of one's own from. */
  export const ACTS: Readonly<Record<IActName, IRow>> = ANIMAL_ACTS;

  /** The row of every named gait. */
  export const GAITS: Readonly<Record<IGaitName, IGait>> = ANIMAL_GAITS;

  /** The feet of the animals on four legs that `@automovie/archetypes` makes. */
  export const FEET: readonly string[] = [
    "leftFore",
    "rightFore",
    "leftHind",
    "rightHind",
  ];
}

function rowOf(what: AutoMovieMotionAnimal.IActName | IAnimalAct): IAnimalAct {
  return typeof what === "string" ? ANIMAL_ACTS[what] : what;
}

/** Shares of the size of the body along each axis. An open one and one that is not stated stay out. */
function scaled(
  { x, y, z }: { readonly [Axis in "x" | "y" | "z"]?: number | null },
  size: number,
): sized.IShift {
  const share = (
    axis: "x" | "y" | "z",
    value: number | null | undefined
  ): sized.IShift => (value === undefined || value === null
    ? {}
    : { [axis]: sized.times(value, size) });
  return { ...share("x", x), ...share("y", y), ...share("z", z) };
}

function valuesOf(
  bends: Readonly<Record<string, number>>
): [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const [first, ...others] = Object.entries(bends).map(
    ([key, value]): IAutoMovieStagingValue => ({ ...namedJoint(key), value }),
  );
  return [first!, ...others];
}

/** The joint of a name such as `neck` or `neck.x`. */
function namedJoint(name: string): Pick<IAutoMovieStagingValue, "of" | "axis"> {
  const [of, ...axis] = name.split(".");
  return { of: of!, ...(axis.length === 0 ? {} : { axis: axis.join(".") }) };
}

/** On what bears it, wherever it comes to lie. */
const LYING: IAutoMovieDirections = {
  x: OPEN,
  y: { type: "held", value: 0 },
  z: OPEN,
  turnX: OPEN,
  turnY: OPEN,
  turnZ: OPEN,
};
const SLIDING: IAutoMovieDirections = {
  ...AutoMovieMotionLegs.STANDS,
  x: OPEN,
  z: OPEN,
};
