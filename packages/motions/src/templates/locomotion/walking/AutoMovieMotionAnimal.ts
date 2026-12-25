import type { IAutoMovieDirection, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { ANIMAL_ACTS } from "../../../internal/legged/ANIMAL_ACTS";
import { ANIMAL_GAITS } from "../../../internal/legged/ANIMAL_GAITS";
import type { IAnimalAct } from "../../../internal/legged/IAnimalAct";
import type { IAnimalGait } from "../../../internal/legged/IAnimalGait";
import { mirrorAct } from "../../../internal/legged/mirrorAct";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { leaning } from "../../../internal/statement/leaning";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { beat } from "../../../internal/whole-body/beat";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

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

    /** Sites of its feet. {@link FEET} when absent. */
    readonly feet?: readonly string[];

    /** The act, by its name or as a row. */
    readonly what: IActName | IRow;

    /** Whether it goes to the other side, such as a kick with the other foot. It does not when absent. */
    readonly mirrored?: boolean;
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
    const { location, body, size } = props;
    return act(props, ({ trunk: rides, ground, feet = FEET, what, mirrored = false }) => {
      const { over, beats, stands, rests = [] } = mirrored ? mirrorAct(rowOf(what)) : rowOf(what);
      const base: IAutoMovieFrameReference = held(rides, at("begin"));
      /** The pivot frame between the named sites at the begin, aligned with the trunk. */
      const pivotAtBegin: IAutoMovieFrameReference = over === undefined
        ? base
        : held({
            type: "aligned",
            place: over.length === 1
              ? onPart(body, over[0])
              : { type: "between", members: over.map((site) => ({ frame: onPart(body, site), weight: 1 })) },
            attitude: rides,
          }, at("begin"));
      /** Frame riding rigidly with the trunk, whose origin at the begin stands at the pivot. */
      const trunk: IAutoMovieFrameReference = over === undefined
        ? rides
        : { type: "carried", frame: pivotAtBegin, from: base, to: rides };
      const near = { distance: 0.02 * size, angle: 4 } as const;
      const foothold = (foot: string, goes?: IAnimalAct.IPlace, turn: number = 0): IAutoMovieFrameReference => {
        const stood: IAutoMovieFrameReference = AutoMovieMotionLegs.foothold({ body, foot, stood: at("begin"), ...(goes === undefined ? {} : { goes: scaled(goes, size) }) });
        return turn === 0 ? stood : { type: "carried", frame: stood, from: pivotAtBegin, to: shifted(pivotAtBegin, undefined, turnedBy("y", turn)) };
      };
      const carriedFoot = (foot: string): IAutoMovieFrameReference => ({
        type: "carried", frame: facing(held(onPart(body, foot), at("begin"))), from: base, to: rides,
      });
      const [first, ...others] = beats.map(({ name, arrives, raised = {}, tucked = {}, sets = null }) => beat(name, arrives, {
        sets,
        named: [
          ...Object.entries(raised).map(([foot, place]) => ({ frame: onPart(body, foot), in: foothold(foot), place: scaled(place, size), spread: { distance: 0.03 * size, angle: 40 } })),
          ...Object.entries(tucked).map(([foot, place]) => ({ frame: onPart(body, foot), in: carriedFoot(foot), place: scaled(place, size), spread: { distance: 0.03 * size, angle: 40 } })),
        ],
      }));
      const marks = beats.flatMap(({ name, trunk: lies }) => (lies === undefined ? [] : [{ name, ...lies }]));
      const hasOpen: boolean = marks.some(({ x, y, z }) => x === null || y === null || z === null);
      const bent = beats.flatMap(({ name, bends }) => (bends === undefined ? [] : [{ when: at(name), values: valuesOf(bends) }]));
      const last: string = beats[beats.length - 1]!.name;
      const axis = (value: number | null | undefined): IAutoMovieDirection =>
        (value === null ? OPEN : { type: "held", value: (value ?? 0) * size });
      const trunkWay: readonly StatementDraft[] = hasOpen
        ? marks.flatMap(({ name, x, y, z, pitch, yaw, roll }, index): readonly StatementDraft[] => {
            const from = at(index === 0 ? "begin" : marks[index - 1]!.name);
            return [
              {
                type: "goal", id: `trunkPlace${index}`, when: { type: "moment", at: at(name) }, approach: { from },
                aim: { type: "frame", frame: trunk, in: pivotAtBegin, tolerance: near, hold: { x: axis(x), y: axis(y), z: axis(z), turnX: OPEN, turnY: OPEN, turnZ: OPEN } },
              },
              {
                type: "goal", id: `trunkTurn${index}`, when: { type: "moment", at: at(name) }, approach: { from },
                aim: { type: "frame", frame: trunk, in: shifted(pivotAtBegin, undefined, leaning({ pitch, yaw, roll })), tolerance: near, hold: { x: OPEN, y: OPEN, z: OPEN, turnX: ZERO, turnY: ZERO, turnZ: ZERO } },
              },
            ];
          })
        : [{
            type: "path", id: "trunk", during: during(at("begin"), at(marks[marks.length - 1]?.name ?? last)), pace: { type: "keyed" }, tolerance: near,
            course: {
              type: "points", frame: trunk, in: pivotAtBegin,
              points: marks.length === 0
                ? [{ place: ORIGIN, at: at("begin") }, { place: ORIGIN, at: at(last) }]
                : [{ place: ORIGIN, at: at("begin") }, ...marks.map(({ name, x, y, z }) => ({ place: { ...ORIGIN, ...scaled({ x: x ?? undefined, y: y ?? undefined, z: z ?? undefined }, size) }, at: at(name) }))],
              attitude: { type: "keyed", keys: [{ at: at("begin"), rotation: leaning({}) }, ...marks.map(({ name, ...lies }) => ({ at: at(name), rotation: leaning(lies) }))] },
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
            contacts: [
              ...feet.flatMap((foot) => (stands?.[foot] ?? [{}]).map(({ from = "begin", to = null, at: place = {}, turn = 0, sets = null, slides = false }) => ({
                a: foothold(foot, place, turn), b: onPart(body, foot), hold: slides ? SLIDING : AutoMovieMotionLegs.STANDS, from, to, sets,
              }))),
              ...rests.map(({ site, on = ground, from, to = null, sets = null }) => ({ a: on, b: onPart(body, site), hold: LYING, from, to, sets })),
            ],
          }),
          ...(bent.length === 0 ? [] : [AutoMovieMotionPosture.play({ id: "joints", location, from: at("begin"), body, pace: { type: "eased" }, keys: [bent[0]!, ...bent.slice(1)] })]),
        ],
      };
    });
  }

  /** Seconds of an act. */
  export function lasts(what: IActName | IRow): number {
    return rowOf(what).beats.reduce((sum, { arrives }) => sum + arrives, 0);
  }

  /**
   * A gait for a body of a size, in the words of `AutoMovieMotionLegs.go`.
   *
   * @param gait Its name or a row.
   * @param size Metres of a share of 1, such as the height of a trunk or the length of an insect.
   */
  export function gait(gait: IGaitName | IGait, size: number): Pick<AutoMovieMotionLegs.IGo, "feet" | "period" | "duty" | "lift"> & { readonly stride: { readonly x: number; readonly z: number }; readonly sinks: number; readonly near: number } {
    const { feet, stride: { x = 0, z = 0 }, period, swings, duty, lift, sinks = 0 }: IAnimalGait = typeof gait === "string" ? ANIMAL_GAITS[gait] : gait;
    return { feet, stride: { x: x * size, z: z * size }, period: swings === undefined ? period : { type: "pendulum", as: "time", length: size, share: period }, duty, lift: lift * size, sinks: sinks * size, near: 0.02 * size };
  }

  /** The row of every named act, to go through them all or to begin a row of one's own from. */
  export const ACTS: Readonly<Record<IActName, IRow>> = ANIMAL_ACTS;

  /** The row of every named gait. */
  export const GAITS: Readonly<Record<IGaitName, IGait>> = ANIMAL_GAITS;

  /** The feet of the animals on four legs that `@automovie/archetypes` makes. */
  export const FEET: readonly string[] = ["leftFore", "rightFore", "leftHind", "rightHind"];
}

function rowOf(what: AutoMovieMotionAnimal.IActName | IAnimalAct): IAnimalAct {
  return typeof what === "string" ? ANIMAL_ACTS[what] : what;
}

function scaled({ x, y, z }: IAnimalAct.IPlace, size: number): IAnimalAct.IPlace {
  return { ...(x === undefined ? {} : { x: x * size }), ...(y === undefined ? {} : { y: y * size }), ...(z === undefined ? {} : { z: z * size }) };
}

function valuesOf(bends: Readonly<Record<string, number>>): [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const [first, ...others] = Object.entries(bends).map(([key, value]): IAutoMovieStagingValue => {
    const [of, axis] = key.split(".") as [string, string?];
    return { of, value, ...(axis === undefined ? {} : { axis }) };
  });
  return [first!, ...others];
}

/** On what bears it, wherever it comes to lie. */
const LYING: IAutoMovieDirections = { x: OPEN, y: { type: "held", value: 0 }, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
const SLIDING: IAutoMovieDirections = { ...AutoMovieMotionLegs.STANDS, x: OPEN, z: OPEN };
