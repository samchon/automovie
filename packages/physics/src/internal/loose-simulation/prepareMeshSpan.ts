import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import { createClearanceWorkspace } from "../clearance/createClearanceWorkspace";
import { gatherClearanceSolids } from "../clearance/gatherClearanceSolids";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseWall } from "./ILooseWall";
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
  ruleCache?: ILooseRuleCache,
): ILooseMeshSpan | null {
  const { props: { contacts }, cords, matters, meshes, solids, holds, ties, links, radii, strung } = one;
  if (!meshes) return null;
  const pins: ILooseMeshSpan.IPin[] = [];
  const others: number[] = [];
  const pairsHeld: number[] = [];
  const held: Set<number> = new Set(ties.map(({ point }) => point));
  for (
    const [hold, { a, b, over, directions, turns, rows, closes }] of
    holds.entries()
  ) {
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
    if (holds[hold]!.gap !== undefined) pairsHeld.push(hold);
    for (const point of points) held.add(point);
  }

  const walls: Map<number, ILooseWall> = new Map();
  const ledSet: ReadonlySet<number> = new Set([
    ...ties.map(({ point }) => point),
    ...pins.map(({ point }) => point),
  ]);
  const activePointList: number[] = [];
  let pairCount: number = 0;
  for (const [matter, { part, materials, first, count }] of matters.entries()) {
    if (matter < cords.length) continue;
    let activeSolidsForMatter: number = 0;
    for (
      const [solid, { part: side, solid: { id }, material: other, rigid }] of
      solids.entries()
    ) {
      // A statement names whole parts, so of the materials only the numbers of the rule differ.
      const runs: readonly ILooseWall[] = materials.map(
        ({ material, friction }, kind) => ({
          matter,
          solid,
          kind,
          rule: withFriction(readLooseRule(
            contacts,
            part,
            { ...side, solids: [id] },
            material,
            other,
            middle,
            ruleCache,
          ), friction),
        }),
      );
      const [{ rule }] = runs;
      if (
        (rule.kind === "passes" &&
        rule.resists === 0) ||
        (rule.still === 0 &&
        rigid < 0)
      )
        continue;
      walls.set(
        matter * solids.length + solid,
        runs.length > 1 ? { ...runs[0], runs } : runs[0],
      );
      ++activeSolidsForMatter;
    }
    if (activeSolidsForMatter > 0) {
      for (let point: number = first; point < first + count; ++point) {
        if (!ledSet.has(point)) {
          activePointList.push(point);
          pairCount += activeSolidsForMatter;
        }
      }
    }
  }
  const activePoints: Uint32Array = Uint32Array.from(activePointList);
  const lightness: Float64Array = one.masses.map((mass) => (mass > 0
    ? 1 / mass
    : 0));
  for (const { point } of ties) lightness[point] = 0;
  for (const { point } of pins) lightness[point] = 0;
  const ledFlags: readonly boolean[] = Array.from(
    lightness,
    (value) => value === 0,
  );
  let maxRadius: number = 0;
  for (let i: number = 0; i < radii.length; ++i)
    if (radii[i]! > maxRadius) maxRadius = radii[i]!;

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
      function ruleOf(own: number, other: number): ILooseRule {
      const read: ILooseRule = withFriction(readLooseRule(
        contacts,
        a.part,
        b.part,
        a.materials[own].material,
        b.materials[other].material,
        middle,
        ruleCache,
      ), a.materials[own].friction, b.materials[other].friction, true);
      return read.statement >= 0
        ? read
        : layers.has(first * matters.length + second)
          ? { ...read, still: 1 }
          : layers.has(second * matters.length + first)
            ? { ...read, still: 0 }
            : read;
    }
      const rule: ILooseRule = ruleOf(0, 0);
      if (
        (rule.kind === "passes" && rule.resists === 0) ||
        (first === second && rule.statement < 0)
      )
        continue;
      const near: number = widest(first) + widest(second);
      const runs: readonly ILooseCross[] = a.materials.flatMap((_, own) =>
        b.materials.map((__, other) => ({
          first,
          second,
          near,
          kinds: [own, other],
          rule: own === 0 && other === 0 ? rule : ruleOf(own, other),
        })),
      );
      (rule.kind === "passes" ? passes : crosses).set(
        first * matters.length + second,
        runs.length > 1 ? { ...runs[0], runs } : runs[0],
      );
    }
  function widest(matter: number): number {
    const { first, count } = matters[matter];
    return radii.subarray(first, first + count).reduce(
      (most, radius) => Math.max(most, radius),
      0,
    );
  }

  /** A run overrides its own surface. Two sheets share their coefficients as in readMaterialPair. */
  function withFriction(
    rule: ILooseRule,
    first: number | undefined,
    second?: number,
    paired = false,
  ): ILooseRule {
    if (first === undefined && second === undefined) return rule;
    const friction = paired
      ? ((first ?? rule.friction) + (second ?? rule.friction)) / 2
      : first!;
    return { ...rule, friction, sliding: friction };
  }

  const walled: readonly (IClearanceSolid | null)[] = solids.map((_, solid) => {
    if (!links || links.faults[solid] !== null) return null;
    const [own] = gatherClearanceSolids(links, solid);
    // Of an even ground no part of a triangle is nearer than a corner.
    return own.type === "ground" ? null : own;
  });
  const orders = matters.map((matter, number) => {
    if (number < cords.length) return { cells: [], threads: [], branches: [] };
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
  });
  const reversedOrders = orders.map((order) => ({
    ...order,
    cells: [...order.cells].reverse(),
    threads: [...order.threads].reverse(),
  }));
  let cachedPairs: readonly ILoosePair[] | null = null;
  return {
    get pairs(): readonly ILoosePair[] {
      if (cachedPairs !== null) return cachedPairs;
      const built: ILoosePair[] = [];
      const solidCount: number = solids.length;
      for (let i: number = 0; i < activePoints.length; ++i) {
        const point: number = activePoints[i]!;
        const matter: number = one.owners[point]!;
        const kind: number = meshes.kinds[point]!;
        for (let solid: number = 0; solid < solidCount; ++solid) {
          const whole: ILooseWall | undefined = walls.get(
            matter * solidCount + solid,
          );
          if (whole === undefined) continue;
          const rule: ILooseRule = whole.runs
            ? whole.runs[kind]!.rule
            : whole.rule;
          built.push({
            item: point,
            points: [point],
            solid,
            cord: matter,
            rule,
            kind,
            slot: point * solidCount + solid,
          });
        }
      }
      cachedPairs = built;
      return built;
    },
    activePoints,
    pairCount,
    lightness,
    led: ledFlags,
    maxRadius,
    walls,
    crosses,
    passes,
    pins,
    holds: others,
    pairsHeld,
    solids: walled,
    work: createClearanceWorkspace(walled.flatMap((own) => (own ? [own] : []))),
    orders,
    reversedOrders,
    shape: shapeMeshes(one, base),
    solidTreeCache: { tree: null },
    searchCache: {
      facetTree: null,
      edgeTree: null,
      facetBoxes: new Float64Array(2 * meshes.facets.length),
      edgeBoxes: new Float64Array(3 * meshes.edges.length),
      pointBoxes: new Float64Array(6 * meshes.points.length),
      matterCount: -1,
      matterFacetIds: [],
      matterFacetTrees: [],
      matterFacetBoxes: [],
      matterFacetWide: [],
      matterEdgeIds: [],
      matterEdgeTrees: [],
      matterEdgeBoxes: [],
      matterEdgeLong: [],
    },
    sheetMatterCache: meshes.sheets.map(() => null),
    piercedCache: {
      facets: null,
      edges: null,
      crosses: null,
      sideVerts: new Uint32Array(0),
      lineVerts: new Uint32Array(0),
      around: new Float64Array(0),
      along: new Float64Array(0),
      tree: null,
    },
    sunkenCache: {
      trees: new Map(),
      spots: new Float64Array(0),
    },
  };
}
