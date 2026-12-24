import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import { createClearanceWorkspace } from "../clearance/createClearanceWorkspace";
import { gatherClearanceSolids } from "../clearance/gatherClearanceSolids";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import { liesOver } from "./liesOver";
import { listHeld } from "./listHeld";
import { orderMesh } from "./orderMesh";
import { readLooseRule } from "./readLooseRule";
import { shapeMeshes } from "./shapeMeshes";

/**
 * Prepare what sheets and volumes meet, what holds them and in which order they are solved between two known
 * seconds.
 *
 * Of two sheets of which one is stated to lie on the other the lower one goes on as if nothing met it, and the upper one
 * answers alone. So layers follow each other from the inner one outwards, as each is moved for itself. Both push each
 * other where a statement about them says so. A sheet or a volume meets itself only where a statement names it on both sides.
 *
 * @param middle Second between both, at which the statements are read.
 * @param acts Whether each hold acts.
 * @param base Rest places of all points at a second.
 * @returns `null` without a sheet or a volume.
 */
export function prepareMeshSpan(
  one: ILooseCase,
  middle: number,
  acts: readonly boolean[],
  base: (second: number) => Float64Array,
): ILooseMeshSpan | null {
  const { props: { contacts }, cords, matters, meshes, solids, holds, ties, links, radii, strung } = one;
  if (!meshes) return null;
  const pins: ILooseMeshSpan.IPin[] = [];
  const others: number[] = [];
  const held: Set<number> = new Set(ties.map(({ point }) => point));
  for (const [hold, { a, b, over, directions, turns, rows, closes }] of holds.entries()) {
    const points: readonly number[] = listHeld({ a, b, over });
    if (!acts[hold] || points.every((point) => point < strung)) continue;
    const [own, other]: readonly ILooseEnd[] = a.points.length > 0
      ? [a, b]
      : [b, a];
    if (
      own.points.length === 1 &&
      other.mover >= 0 &&
      directions.length === 9 &&
      !turns &&
      rows.length === 0 &&
      !closes &&
      !own.site?.offset &&
      !held.has(own.points[0])
    )
      pins.push({ hold, point: own.points[0], first: own === a });
    else others.push(hold);
    for (const point of points) held.add(point);
  }

  const pairs: ILoosePair[] = [];
  const walls: Map<number, ILooseRule> = new Map();
  const led: ReadonlySet<number> = new Set([
    ...ties.map(({ point }) => point),
    ...pins.map(({ point }) => point),
  ]);
  for (const [matter, { part, material, first, count }] of matters.entries()) {
    if (matter < cords.length) continue;
    for (
      const [solid, { part: side, solid: { id }, material: other, rigid }] of
      solids.entries()
    ) {
      const rule: ILooseRule = readLooseRule(
        contacts,
        part,
        { ...side, solids: [id] },
        material,
        other,
        middle,
      );
      if (
        (rule.kind === "passes" &&
        rule.resists === 0) ||
        (rule.still === 0 &&
        rigid < 0)
      )
        continue;
      if (rule.kind !== "passes")
        walls.set(matter * solids.length + solid, rule);
      for (let point: number = first; point < first + count; ++point)
        if (!led.has(point))
          pairs.push({ item: point, points: [point], solid, cord: matter, rule, slot: point * solids.length + solid });
    }
  }

  const [crosses, passes]: readonly Map<number, ILooseCross>[] = [
    new Map(),
    new Map(),
  ];
  const layers: ReadonlySet<number> = liesOver(matters);
  for (const [first, a] of matters.entries())
    for (
      let second: number = Math.max(first, cords.length);
      second < matters.length;
      ++second
    ) {
      const b = matters[second];
      const read: ILooseRule = readLooseRule(
        contacts,
        a.part,
        b.part,
        a.material,
        b.material,
        middle,
      );
      if (
        (read.kind === "passes" && read.resists === 0) ||
        (first === second && read.statement < 0)
      )
        continue;
      const rule: ILooseRule = read.statement >= 0
        ? read
        : layers.has(first * matters.length + second)
          ? { ...read, still: 1 }
          : layers.has(second * matters.length + first)
            ? { ...read, still: 0 }
            : read;
      (rule.kind === "passes" ? passes : crosses).set(
        first * matters.length + second,
        { first, second, rule, near: widest(first) + widest(second) },
      );
    }
  function widest(matter: number): number {
    const { first, count } = matters[matter];
    return radii.subarray(first, first + count).reduce(
      (most, radius) => Math.max(most, radius),
      0,
    );
  }

  const walled: readonly (IClearanceSolid | null)[] = solids.map((_, solid) => {
    if (!links || links.faults[solid] !== null) return null;
    const [own] = gatherClearanceSolids(links, solid);
    // Of an even ground no part of a triangle is nearer than a corner.
    return own.type === "ground" ? null : own;
  });
  return {
    pairs,
    walls,
    crosses,
    passes,
    pins,
    holds: others,
    solids: walled,
    work: createClearanceWorkspace(walled.flatMap((own) => (own ? [own] : []))),
    orders: matters.map((matter, number) => {
      if (number < cords.length)
        return { cells: [], threads: [], branches: [] };
      const own: ReadonlySet<number> = new Set(
        [...held].filter((point) => point >= matter.first && point < matter.first + matter.count).map(
          (point) => point - matter.first,
        ),
      );
      return orderMesh(
        matter,
        own,
        meshes.sheets.find((sheet) => sheet.matter === number)?.sheet.threads ?? [],
      );
    }),
    shape: shapeMeshes(one, base),
  };
}
