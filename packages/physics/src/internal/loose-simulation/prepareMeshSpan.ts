import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseTrees } from "./ILooseTrees";
import type { ILooseWall } from "./ILooseWall";
import { liesOver } from "./liesOver";
import { listHeld } from "./listHeld";
import { orderMesh } from "./orderMesh";
import { prepareFacetQueries } from "./prepareFacetQueries";
import { readLooseRule } from "./readLooseRule";
import { prepareSheetSupports } from "./prepareSheetSupports";
import { shapeMeshes } from "./shapeMeshes";

/** A cord is solved in the system and has no order here. */
const UNORDERED: ILooseMeshOrder = { cells: [], threads: [], branches: [] };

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
 * @param trees What the spans of the request share. A matter whose held points are those of the last span keeps its order.
 * @param steps Whether the span is stepped. Then what reads the triangles against solids is prepared here, before the first step.
 * @returns `null` without a sheet or a volume.
 */
export function prepareMeshSpan(
  one: ILooseCase,
  middle: number,
  acts: readonly boolean[],
  base: (second: number) => Float64Array,
  ruleCache: ILooseRuleCache | undefined,
  trees: ILooseTrees,
  steps: boolean,
): ILooseMeshSpan | null {
  const { props: { contacts }, cords, matters, meshes, solids, holds, ties, links, radii, strung } = one;
  if (!meshes) return null;
  const { shapes, orders: ordered, solidTreeCache, searchCache, sheetMatterCache, piercedCache, passedCache, sunkenCache } = trees;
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

  const prior = trees.meshRules;
  const saved = prior && prior.contacts === contacts && prior.matters === matters &&
    prior.solids === solids && prior.links === links && prior.radii === radii &&
    prior.start <= middle && middle < prior.end ? prior : undefined;
  const walls: Map<number, ILooseWall> = saved?.walls ?? new Map();
  const freshTargets: number[][] = [];
  const targets = saved?.targets ?? freshTargets;
  const ledSet: ReadonlySet<number> = new Set([
    ...ties.map(({ point }) => point),
    ...pins.map(({ point }) => point),
  ]);
  const activePointList: number[] = [];
  let pairCount: number = 0;
  for (const [matter, { part, materials, first, count }] of matters.entries()) {
    if (matter < cords.length) continue;
    if (!saved) freshTargets[matter] = listTargets(matter, part, materials);
    const activeSolidsForMatter = targets[matter]!.length;
    if (activeSolidsForMatter > 0) {
      for (let point: number = first; point < first + count; ++point) {
        if (!ledSet.has(point)) {
          activePointList.push(point);
          pairCount += activeSolidsForMatter;
        }
      }
    }
  }

  function listTargets(
    matter: number,
    part: ILooseCase["matters"][number]["part"],
    materials: ILooseCase["matters"][number]["materials"],
  ): number[] {
    const reached: number[] = [];
    for (
      const [solid, { part: side, solid: { id }, material: other, rigid }] of
      solids.entries()
    ) {
      if (links?.links[solid]?.solids.length === 0) continue;
      one.work?.debit("operations");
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
      reached.push(solid);
    }
    return reached;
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
  let maxRadius: number = saved?.maxRadius ?? 0;
  const crosses = saved?.crosses ?? new Map<number, ILooseCross>();
  const passes = saved?.passes ?? new Map<number, ILooseCross>();
  if (!saved) {
    const widths = new Float64Array(matters.length);
    for (const [matter, { first, count }] of matters.entries()) {
      let widest: number = 0;
      for (let point = first; point < first + count; ++point)
        widest = Math.max(widest, radii[point]!);
      widths[matter] = widest;
      maxRadius = Math.max(maxRadius, widest);
    }
    const layers: ReadonlySet<number> = liesOver(matters);
    for (const [first, a] of matters.entries()) {
      for (let second = Math.max(first, cords.length); second < matters.length; ++second) {
        const b = matters[second]!;
        one.work?.debit("operations");
        function ruleOf(own: number, other: number): ILooseRule {
          const left = a.materials[own]!;
          const right = b.materials[other]!;
          const read = withFriction(readLooseRule(
            contacts, a.part, b.part, left.material, right.material, middle, ruleCache,
          ), left.friction, right.friction, true);
          if (read.statement >= 0) return read;
          if (layers.has(first * matters.length + second)) return { ...read, still: 1 };
          if (layers.has(second * matters.length + first)) return { ...read, still: 0 };
          return read;
        }
        const rule = ruleOf(0, 0);
        if ((rule.kind === "passes" && rule.resists === 0) || (first === second && rule.statement < 0))
          continue;
        const near = upperSum(widths[first]!, widths[second]!);
        const runs = a.materials.flatMap((_, own) =>
          b.materials.map((__, other): ILooseCross => ({
            first,
            second,
            near,
            kinds: [own, other],
            rule: own === 0 && other === 0 ? rule : ruleOf(own, other),
          })),
        );
        (rule.kind === "passes" ? passes : crosses).set(
          first * matters.length + second,
          runs.length > 1 ? { ...runs[0]!, runs } : runs[0]!,
        );
      }
    }
    let start = -Infinity, end = Infinity;
    for (const { during } of contacts)
      for (const cut of [during.start, during.end]) {
        if (cut <= middle) start = Math.max(start, cut);
        else end = Math.min(end, cut);
      }
    trees.meshRules = { contacts, matters, solids, links, radii, start, end, walls, crosses, passes, targets, maxRadius };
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
      ? AutoMovieGeometryMath.midpoint(first ?? rule.friction, second ?? rule.friction)
      : first!;
    return { ...rule, friction, sliding: friction };
  }

  let facets: ReturnType<typeof prepareFacetQueries> | undefined;
  function queries(): ReturnType<typeof prepareFacetQueries> {
    facets ??= one.facets?.() ?? prepareFacetQueries(one, one.clearance);
    return facets;
  }
  const pressed: ReturnType<typeof prepareFacetQueries> | null = steps && walls.size > 0 ? queries() : null;
  const work: ILooseMeshSpan["work"] | null = pressed?.solids.some((shape) => shape !== null)
    ? pressed.work
    : null;
  const fixedByMatter = new Map<number, Set<number>>();
  for (const point of held) {
    const number = one.owners[point];
    if (number === undefined || number < cords.length) continue;
    let fixed = fixedByMatter.get(number);
    if (!fixed) {
      fixed = new Set();
      fixedByMatter.set(number, fixed);
    }
    fixed.add(point - matters[number]!.first);
  }
  const solved: readonly Pick<NonNullable<ReturnType<typeof ordered.get>>, "order" | "reversed">[] = matters.map((matter, number) => {
    if (number < cords.length) return { order: UNORDERED, reversed: UNORDERED };
    const own: ReadonlySet<number> = fixedByMatter.get(number) ?? new Set<number>();
    const known = ordered.get(number);
    if (known && known.held.size === own.size && [...own].every((point) => known.held.has(point))) return known;
    const order: ILooseMeshOrder = orderMesh(
      matter,
      own,
      meshes.sheets.find((sheet) => sheet.matter === number)?.sheet.threads ?? [],
    );
    const made = {
      held: own,
      order,
      reversed: { ...order, cells: [...order.cells].reverse(), threads: [...order.threads].reverse() },
    };
    ordered.set(number, made);
    return made;
  });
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
        for (const solid of targets[matter]!) {
          one.work?.debit("operations");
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
    supports: steps ? prepareSheetSupports(one, middle, ledFlags) : undefined,
    maxRadius,
    walls,
    crosses,
    passes,
    pins,
    holds: others,
    pairsHeld,
    get solids() { return queries().solids; },
    get work() { return work ?? queries().work; },
    orders: solved.map(({ order }) => order),
    reversedOrders: solved.map(({ reversed }) => reversed),
    shape: shapeMeshes(one, base, shapes, ledFlags),
    solidTreeCache,
    searchCache,
    sheetMatterCache,
    piercedCache,
    passedCache,
    sunkenCache,
  };
}
