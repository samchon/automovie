import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { SETTLED } from "./SETTLED";
import { leavesOf } from "./leavesOf";
import { readAlong } from "./readAlong";
import { readEnd } from "./readEnd";
import { readTies } from "./readTies";
import { squared } from "./squared";

/**
 * Give a firm cord that is pulled longer than it is the length that it needs there.
 *
 * What leads does not answer, so no place of the cord between two such holders keeps its
 * length. It is made longer evenly between both, by so much that it could still sag by the
 * tolerance: a line without any slack has no movement across itself.
 *
 * It compares each two neighbouring places of a cord that something led holds in all
 * directions, points and lengths along it, with the length between them. Nothing reaches over a cut.
 *
 * @param seconds The seconds at which it has to reach.
 * @returns Metres of each piece without a pull, the same list when all reach.
 */
export function fitReach(
  one: ILooseCase,
  { system, weave: { chains: { befores, behinds } } }: ILooseSpan,
  state: Pick<ILooseState, "places" | "rigids" | "lengths">,
  seconds: readonly number[],
): Float64Array {
  const { cords, pieces, ties, holds, distance, report } = one;
  if (!cords.some(({ cord }) => cord.stretch === null)) return state.lengths;
  const { places, rigids: states, lengths } = state;
  let out: Float64Array = lengths;
  function isLed(end: ILooseEnd): boolean {
    return leavesOf(end).every(({ mover }) => mover >= 0);
  }
  for (const [index, second] of seconds.entries()) {
    const side = index === 0 ? "right" : "left";
    const tied: Float64Array = places.slice();
    readTies(one, second, side, tied, null);
    const spots: Map<number, ISpot> = new Map();
    /** What holds each piece between its points, by its number. */
    const slides: Map<number, ISlide[]> = new Map();
    for (const { point } of ties)
      spots.set(point, { place: [...tied.subarray(3 * point, 3 * point + 3)], statement: -1 });
    for (const [hold, { statement, a, b, directions }] of holds.entries()) {
      if (system.holds[hold] < 0 || directions.length !== 9) continue;
      const [loose, firm] = isLed(a) ? [b, a] : [a, b];
      if (!isLed(firm)) continue;
      if (loose.along) {
        const { reach: { piece }, share } = readAlong(loose.along, second, side);
        const own: ISlide[] = slides.get(piece) ?? [];
        slides.set(piece, own);
        own.push({
          share,
          name: `${loose.along.reaches[0].piece}+${hold}`,
          spot: {
            place: readEnd(one, firm, tied, states, second, side).place,
            statement,
          },
        });
        own.sort((p, q) => p.share - q.share);
        continue;
      }
      if (loose.points.length !== 1 || loose.site?.offset) continue;
      spots.set(loose.points[0], {
        place: readEnd(one, firm, tied, states, second, side).place,
        statement,
      });
    }
    for (const { cord, first, start, pieces: count } of cords) {
      if (cord.stretch !== null) continue;
      let last: { readonly name: string; readonly spot: ISpot } | null = null;
      let leg: { readonly piece: number; readonly share: number }[] = [];
      function meet(name: string, spot: ISpot | undefined): void {
        if (spot && last && last.name !== name) {
          const { spot: from } = last;
          const apart: number = Math.sqrt(
            [0, 1, 2].reduce(
              (sum, axis) => sum + squared(spot.place[axis] - from.place[axis]),
              0,
            ),
          );
          const length: number = leg.reduce(
            (sum, { piece, share }) => sum + share * lengths[piece],
            0,
          );
          if (apart > length + SETTLED * distance) {
            // A shallow arc over `L` that sags by `d` is `8 d² / 3 L` longer than its chord.
            const needed: number = apart +
              (8 *
              distance *
              distance) / (3 *
              apart);
            if (out === lengths) out = lengths.slice();
            for (const { piece } of leg)
              out[piece] =
              Math.max(out[piece], (lengths[piece] * needed) / length);
          }
          if (
            apart > length + distance &&
            report.once(`reach/${first}/${last.name}/${name}`)
          )
            report.tell("conflict", [second, apart - length], `at most ${length} metres between both ends`, `At second ${second} what holds two places of cord "${cord.id}" (relations ${from.statement} and ${spot.statement}) is ${apart} metres apart, and the cord between them is ${length} metres long. It is drawn as long as it needs to be there.`, "Bring both ends together, or take a longer cord.");
        }
        if (spot) {
          last = { name, spot };
          leg = [];
        }
      }
      const all: readonly number[] = Array.from(
        { length: count },
        (_, piece) => start + piece,
      );
      const begins: readonly number[] = all.filter(
        (piece) => befores[piece] < 0,
      );
      // A ring has no begin, so it is followed twice around from any piece.
      for (const begin of begins.length > 0 ? begins : all.slice(0, 1)) {
        last = null;
        leg = [];
        for (
          let piece: number = begin, turn: number = 0;
          piece >= 0 && turn < 2 * count;
          piece = behinds[piece], ++turn
        ) {
          const [a, b]: [number, number] = [
            pieces[2 * piece],
            pieces[2 * piece + 1],
          ];
          meet(`${a - first}`, spots.get(a));
          let gone: number = 0;
          for (const { share, name, spot } of slides.get(piece) ?? []) {
            leg.push({ piece, share: share - gone });
            meet(name, spot);
            gone = share;
          }
          leg.push({ piece, share: 1 - gone });
          if (behinds[piece] < 0) meet(`${b - first}`, spots.get(b));
        }
      }
    }
  }
  return out;
}

/** Where something led holds a place of a cord. */
interface ISpot {
  /** Metres in the world. */
  readonly place: readonly number[];

  /** Number of the relation, or -1. */
  readonly statement: number;
}

/** Such a place between the two points of a piece. */
interface ISlide {
  /** Share of the piece before it. */
  readonly share: number;

  /** What tells it from the other places. */
  readonly name: string;
  readonly spot: ISpot;
}
