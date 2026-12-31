import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { ANIMAL_ACTS } from "../../../internal/legged/ANIMAL_ACTS";
import { ANIMAL_GAITS } from "../../../internal/legged/ANIMAL_GAITS";
import type { IAnimalAct } from "../../../internal/legged/IAnimalAct";
import type { IAnimalGait } from "../../../internal/legged/IAnimalGait";
import { OPEN } from "../../../internal/statement/OPEN";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { after } from "../../../internal/statement/after";
import { gone } from "../../../internal/statement/gone";
import { labelled } from "../../../internal/statement/labelled";
import { leaning } from "../../../internal/statement/leaning";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { beat } from "../../../internal/whole-body/beat";
import { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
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

  /**
   * An act in the words of the author. Its lengths and degrees may be drawn or read from a table.
   *
   * @template Quantity Kind of the lengths and degrees, which are plain numbers in {@link ACTS}.
   */
  export type IRow<Quantity extends IAutoMovieStagingNumber = IAutoMovieStagingNumber> =
    IAnimalAct<Quantity>;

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

    /** Metres of a share of 1, such as the height of its trunk. A drawn one has one value in the whole act. */
    readonly size: IAutoMovieStagingNumber;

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
    const { location, body, size: metres, symmetry } = props;
    const does: IAutoMovieStagingGroup = act(props, (
      { trunk: rider, ground: supportFrame, feet, what },
    ) => {
      const size = sharedNumber("@Animal/size", metres);
      const rides: IAutoMovieFrameReference = sharedFrame("@Animal/trunk", rider);
      const ground: IAutoMovieFrameReference = sharedFrame("@Animal/ground", supportFrame);
      const row: IRow = typeof what === "string" ? ANIMAL_ACTS[what] : what;
      const { over, stands = {}, others, rests = [], swings } = row;
      const beats: readonly IBeat[] = row.beats;
      // All unnamed feet refer to the same places, and the goal and the contact of a foot to one foothold.
      const unnamed = others.map((stand, index) => footheld(`@Animal/others${index}`, stand));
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
        goes: IPlace,
        turn: IAutoMovieStagingNumber,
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
      const bent = beats.flatMap(({ name, bends }) => (bends === undefined ? [] : [{ when: at(name), values: valuesOf(bends) }]));
      const last: string = beats[beats.length - 1]!.name;
      const contacts: AutoMovieMotionPassage.ICourse.IContact[] = [];
      const landings: AutoMovieMotionReach.ITarget[] = [];
      const support = (
        a: IAutoMovieFrameReference,
        b: IAutoMovieFrameReference,
        hold: IAutoMovieDirections,
        { from, to, sets }: Pick<IAnimalAct.IStand, "from" | "to" | "sets">,
      ): void => {
        // A landing at the final beat has no interval after it.
        if (to === null && from === last)
          landings.push({
            end: AutoMovieMotionFrame.facing(b), target: a, hold,
            ...(sets === undefined ? {} : { approach: { from: at(sets) } }),
          });
        else contacts.push({ a, b, hold, from, to: to ?? at("end"), sets: sets ?? null });
      };
      // Explicit sites still name contacts when the default foot list omits them.
      const extra = Object.keys(stands).filter((foot) => !feet.includes(foot));
      for (const foot of [...feet, ...extra])
        for (const stand of Object.hasOwn(stands, foot)
          ? stands[foot]!.map((own, index) => footheld(`@Animal/${foot}.stand${index}`, own))
          : unnamed) {
          const { at: place = {}, turn = 0, slides = false } = stand;
          support(
            { type: "carried", frame: foothold(foot, place, turn, slides), from: groundAtBegin, to: ground },
            AutoMovieMotionFrame.on(body, foot), slides ? SLIDING : AutoMovieMotionLegs.STANDS, stand,
          );
        }
      for (const rest of rests)
        support(rest.on ?? ground, AutoMovieMotionFrame.on(body, rest.site), LYING, rest);
      const [first, ...later] = beats.map((
        { name, raised = {}, tucked = {}, sets = null },
      ) => beat(name, at(name), {
        sets,
        named: [
          ...Object.entries(raised).map(([foot, place]) => ({ frame: AutoMovieMotionFrame.on(body, foot), in: levelFoot(foot), place: scaled(place, size), spread: swung })),
          ...Object.entries(tucked).map(([foot, place]) => ({ frame: AutoMovieMotionFrame.on(body, foot), in: carriedFoot(foot), place: scaled(place, size), spread: swung })),
        ],
        ...(name === last ? { ends: landings } : {}),
      }));
      /** Lengths of the axes that a beat states. One that is `null` stays open. */
      const openPlace = ({ x = 0, y = 0, z = 0 }: IOpenTrunk): sized.IShift => ({
        ...(x === null ? {} : { x: sized.times(x, size) }),
        ...(y === null ? {} : { y: sized.times(y, size) }),
        ...(z === null ? {} : { z: sized.times(z, size) }),
      });
      /** A place and an attitude at each beat, whose open axes contacts and joints decide. */
      const openWay = (marks: readonly IMark<IOpenTrunk>[]): readonly IAutoMovieStagingGroup[] => {
        const [start, ...onward] = marks.map((
          { name, pitch, yaw, roll, ...place },
          index,
        ) => beat(name, at(name), {
          sets: index === 0 ? "begin" : marks[index - 1]!.name,
          named: [
            { frame: trunk, in: pivotAtBegin, place: openPlace(place), spread: near },
            { frame: trunk, in: AutoMovieMotionFrame.beside(pivotAtBegin, undefined, leaning({ pitch, yaw, roll })), facing: 0, leans: 0, tips: 0, spread: near },
          ],
        }));
        return start === undefined ? [] : [AutoMovieMotionPassage.course({
          id: "trunk", location, from: at("begin"), beats: [start, ...onward], contacts: [], balanced: [],
        })];
      };
      /** One path through all beats. Without a stated trunk it stays to the last one. */
      const ledWay = (marks: readonly IMark<ITrunk>[]): IAutoMovieStagingGroup => {
        const [next = { at: at(last) }, ...onward] = marks.map((
          { name, x, y, z, ...lies },
        ): AutoMovieMotionTravel.IMark => ({ at: at(name), ...scaled({ x, y, z }, size), ...lies }));
        return AutoMovieMotionTravel.go({
          id: "trunk", location, from: at("begin"), body, frame: trunk, faces: "keyed",
          marks: [{ at: 0 }, next, ...onward], lasts: null, tolerance: near,
        });
      };
      return {
        moments: [
          ...beats.map(({ name, arrives }, index): StatementDraft => after(name, at(beats[index - 1]?.name ?? "begin"), arrives)),
          after("end", at(last), 0),
        ],
        way: [
          ...(row.openTrunk === true ? openWay(marksOf(row.beats)) : [ledWay(marksOf(row.beats))]),
          AutoMovieMotionPassage.course({
            id: "feet", location, from: at("begin"), beats: [first!, ...later], balanced: [],
            contacts,
          }),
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
  export const ACTS: Readonly<Record<IActName, IRow<number>>> = ANIMAL_ACTS;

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

type IPlace = IAnimalAct.IPlace<IAutoMovieStagingNumber>;
type IStand = IAnimalAct.IStand<IAutoMovieStagingNumber>;
type ITrunk = IAnimalAct.ITrunk<IAutoMovieStagingNumber>;
type IOpenTrunk = IAnimalAct.IOpenTrunk<IAutoMovieStagingNumber>;
type IBeat<Trunk extends IOpenTrunk = IOpenTrunk> = IAnimalAct.IBeat<IAutoMovieStagingNumber, Trunk>;

/** Where the trunk is at a beat. */
type IMark<Trunk extends IOpenTrunk> = Pick<IBeat, "name"> & Trunk;

/** The beats that say where the trunk is. */
function marksOf<Trunk extends IOpenTrunk>(
  beats: readonly IBeat<Trunk>[],
): readonly IMark<Trunk>[] {
  return beats.flatMap(({ name, trunk }) => (trunk === undefined ? [] : [{ ...trunk, name }]));
}

/** Name the place and the turn of a stand, since several statements refer to one foothold. */
function footheld(id: string, { at: place, turn, ...stand }: IStand): IStand {
  return {
    ...stand,
    ...(place === undefined ? {} : { at: named(id, place) }),
    ...(turn === undefined ? {} : { turn: sharedNumber(`${id}.turn`, turn) }),
  };
}

/** Name each axis of a place that is stated. */
function named(id: string, { x, y, z }: IPlace): IPlace {
  return {
    ...(x === undefined ? {} : { x: sharedNumber(`${id}.x`, x) }),
    ...(y === undefined ? {} : { y: sharedNumber(`${id}.y`, y) }),
    ...(z === undefined ? {} : { z: sharedNumber(`${id}.z`, z) }),
  };
}

/** Shares of the size of the body along each axis. One that is not stated stays out. */
function scaled(
  { x, y, z }: IPlace,
  size: IAutoMovieStagingNumber,
): sized.IShift {
  return {
    ...(x === undefined ? {} : { x: sized.times(x, size) }),
    ...(y === undefined ? {} : { y: sized.times(y, size) }),
    ...(z === undefined ? {} : { z: sized.times(z, size) }),
  };
}

function valuesOf(
  bends: Readonly<Record<string, IAutoMovieStagingNumber>>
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
