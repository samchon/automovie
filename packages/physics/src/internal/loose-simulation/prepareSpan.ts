import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { listMeets } from "./listMeets";
import { prepareSystem } from "./prepareSystem";
import { readLooseRule } from "./readLooseRule";

/**
 * Prepare what holds between two known seconds.
 *
 * A point that something led carries meets nothing, because nothing could move it away.
 *
 * @param parted Whether each hold has let go.
 */
export function prepareSpan(
  one: ILooseCase,
  start: number,
  end: number,
  { parted }: Pick<ILooseState, "parted">,
): IAutoMovieStagingResult<ILooseSpan> {
  const { props: { contacts, changes }, cords, solids, holds, masses, pieces, ties } = one;
  const middle: number = (start + end) / 2;
  const fixed: Set<number> = new Set(ties.map(({ point }) => point));
  const pairs: ILoosePair[] = [];
  for (const [cord, { part, material, first, count, start: from, pieces: own }] of cords.entries())
    for (const [solid, { part: side, material: other }] of solids.entries()) {
      const read = readLooseRule(contacts, part, side, material, other, middle);
      if (!read.success) return read;
      const rule: ILooseRule = read.value;
      if (rule.kind === "passes" && rule.resists === 0) continue;
      function add(item: number, points: readonly number[]): void {
        if (points.every((point) => fixed.has(point))) return;
        pairs.push({ item, points, solid, cord, rule, slot: item * solids.length + solid });
      }
      for (let point: number = first; point < first + count; ++point) add(point, [point]);
      if (rule.kind === "meets")
        for (let piece: number = from; piece < from + own; ++piece) add(masses.length + piece, [pieces[2 * piece], pieces[2 * piece + 1]]);
    }
  const meets = listMeets(one, middle);
  if (!meets.success) return meets;

  const shapes = changes.filter((change): change is AutoMoviePhysicsLooseSimulation.IShaped =>
    change.type === "shape" && change.during.start < end && change.during.end > start);
  function shape(second: number, lengths: Float64Array): Float64Array {
    const out: Float64Array = lengths.slice();
    for (const { part, rest, during } of shapes) {
      const cord = cords.find((own) => own.part.body === part.body && own.part.loose === part.loose);
      if (!cord) continue;
      const share: number = Math.min(1, (second - during.start) / (during.end - during.start));
      for (let piece: number = cord.start; piece < cord.start + cord.pieces; ++piece) {
        const [a, b]: [number, number] = [pieces[2 * piece] - cord.first, pieces[2 * piece + 1] - cord.first];
        let square: number = 0;
        for (let axis: number = 0; axis < 3; ++axis) {
          const old: number = cord.cord.rest[3 * b + axis] - cord.cord.rest[3 * a + axis];
          square += (old + share * (rest[3 * b + axis] - rest[3 * a + axis] - old)) ** 2;
        }
        out[piece] = Math.sqrt(square);
      }
    }
    return out;
  }

  const acts: readonly boolean[] = holds.map(({ during }, hold) => parted[hold] === 0 && middle >= during.start && middle < during.end);
  const system: ILooseSystem = prepareSystem(one, acts, []);
  let last: { readonly key: string; readonly system: ILooseSystem } = { key: "", system };
  function arrange(couplings: readonly ILooseCoupling[]): ILooseSystem {
    const keys: readonly string[] = couplings.map(({ points, rigids }) => `${points.join(",")}/${rigids.join(",")}`);
    const key: string = [...new Set(keys)].sort((a, b) => (a < b ? -1 : 1)).join(";");
    if (key === "") return system;
    if (key !== last.key) last = { key, system: prepareSystem(one, acts, couplings) };
    return last.system;
  }
  return { success: true, value: { start, end, pairs, meets: meets.value, shape: shapes.length > 0 ? shape : null, system, arrange } };
}
