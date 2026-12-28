import {
  AutoMovieGeometryDisjointSetOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryOpenArcIncidence,
  IAutoMovieRecoveryOpenSlabGraph,
} from "../contracts";

import { classifyRecoveryVertexLink } from "../mesh-topology/classifyRecoveryVertexLink";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { linkRecoveryTriangle } from "../mesh-topology/linkRecoveryTriangle";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

const createDisjointSet = AutoMovieGeometryDisjointSetOperations.createDisjointSet;
const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;

/**
 * Prepares open-slab incidence queries over borrowed millimetre arrays.
 *
 * Provide idempotent canonical addresses, complete ordered face candidates and
 * support for known defects or critical events. Ordinary pairs retain saved arc
 * ordinals and reversal. An arc whose surface ends in one point of the border
 * names that point. Winding warnings and unsupported groups stay separate.
 */
export function prepareRecoveryOpenSlabGraph(
  source: IAutoMovieRecoveryOpenSlabGraph.ISource,
): IAutoMovieResult<
  (
    input: IAutoMovieRecoveryOpenSlabGraph.IQuery,
  ) => IAutoMovieResult<IAutoMovieRecoveryOpenSlabGraph.IResult, IAutoMovieRecoveryError.IAdmission, null>,
  IAutoMovieRecoveryError.IAdmission,
  null
> {
  const size: number = source.vertices.length;
  if (source.canon.length !== size || source.heights.length !== size)
    return refuseRecoveryAdmission("$input.vertices", { vertices: size, canonical: source.canon.length, heights: source.heights.length },
      "One canonical address and one height per source position.", "Open slab source arrays must align",
      "Supply position, alias and height arrays from the same registered mesh.");
  for (let i: number = 0; i < size; i++) {
    const c: number = source.canon[i]!;
    if (c < 0 || c >= size || source.canon[c] !== c)
      return refuseRecoveryAdmission(`$input.canon[${i}]`, c,
        `An existing source address in [0, ${size}) that maps to itself.`,
        "Open slab source needs positions and idempotent canonical addresses",
        "Point the alias directly to its registered canonical vertex.");
  }
  for (let i: number = 0; i < size; i++) {
    const p: readonly number[] = source.vertices[i]!;
    const c: number = source.canon[i]!;
    if (
      source.heights[i] !== source.heights[c] ||
      p.some((x: number, k: number): boolean => x !== source.vertices[c]![k])
    )
      return refuseRecoveryAdmission(`$input.canon[${i}]`, {
        alias: i, canonical: c, position: p, canonicalPosition: source.vertices[c],
        height: source.heights[i], canonicalHeight: source.heights[c],
      }, "Identical registered positions and heights for an exact alias.",
      "Open slab aliases must have identical positions and scalar heights",
      "Use an independent canonical address for a distinct source point.");
  }
  const sheet: ReturnType<typeof prepareRecoverySlabGraph> = prepareRecoverySlabGraph(
    source,
  );
  if (!sheet.success) return sheet;
  const observeSheet: (typeof sheet)["value"] = sheet.value;
  const invalid: Set<number> = new Set();
  const invalidVertices: Set<number> = new Set();
  const invalidEdges: Set<number> = new Set();
  const winding: Set<number> = new Set();
  const edges: Map<number, IPrepareEdgesEntry> = new Map();
  const links: Map<number, Map<number, Set<number>>> = new Map();
  function linkOf(vertex: number): Map<number, Set<number>> {
    const link: Map<number, Set<number>> = links.get(vertex) ?? new Map();
    links.set(vertex, link);
    return link;
  }
  for (let ti: number = 0; ti < source.triangles.length; ti++) {
    const triangle: readonly number[] = source.triangles[ti]!;
    const ids: number[] = triangle.map((i: number): number => source.canon[i]!);
    // A repeated face shares an edge and the corner opposite to it with the first.
    if (linkRecoveryTriangle(linkOf, ids)) {
      invalid.add(ti);
      for (
        const prior of
        edges.get(keyRecoveryMeshEdge(ids[0]!, ids[1]!))!.faces
      )
        if (
          source.triangles[prior]!.some(
            (i: number): boolean => source.canon[i] === ids[2],
          )
        )
          invalid.add(prior);
    }
    const a: readonly number[] = source.vertices[triangle[0]!]!;
    const u: number[] = source.vertices[triangle[1]!]!.map(
      (x: number, k: number): number => x - a[k]!,
    );
    const v: number[] = source.vertices[triangle[2]!]!.map(
      (x: number, k: number): number => x - a[k]!,
    );
    const area: number = AutoMovieGeometryMath.hypot(
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    );
    if (new Set(ids).size !== 3 || area === 0) invalid.add(ti);
    for (let k: number = 0; k < 3; k++) {
      const at: number = ids[k]!,
        next: number = ids[(k + 1) % 3]!;
      const key: number = keyRecoveryMeshEdge(at, next);
      if (!edges.has(key))
        edges.set(key, {
          a: Math.min(at, next),
          b: Math.max(at, next),
          faces: [],
          sign: 0,
        });
      const edge: IPrepareEdgesEntry = edges.get(key)!;
      edge.faces.push(ti);
      edge.sign += at < next ? 1 : at > next ? -1 : 0;
    }
  }
  for (const [key, edge] of edges) {
    if (edge.faces.length > 2 || edge.a === edge.b) invalidEdges.add(key);
    if (edge.faces.length === 2 && edge.sign !== 0)
      for (const face of edge.faces) winding.add(face);
  }
  for (const [vertex, link] of links)
    if (classifyRecoveryVertexLink(link).kind === "other")
      invalidVertices.add(vertex);
  const boundary: IPrepareBoundaryItem[] = [];
  const byFace: Map<number, number[]> = new Map();
  for (const [key, edge] of edges)
    if (edge.faces.length === 1) {
      const face: number = edge.faces[0]!;
      if (!byFace.has(face)) byFace.set(face, []);
      byFace.get(face)!.push(boundary.length);
      boundary.push({ a: edge.a, b: edge.b, face, key });
    }
  function query(
    input: IAutoMovieRecoveryOpenSlabGraph.IQuery,
  ): IAutoMovieResult<IAutoMovieRecoveryOpenSlabGraph.IResult, IAutoMovieRecoveryError.IAdmission, null> {
    if (input.beforeMm >= input.afterMm)
      return refuseRecoveryAdmission("$input.afterMm", { beforeMm: input.beforeMm, afterMm: input.afterMm },
        "An upper slab plane strictly above its lower plane.", "Open slab bounds must be increasing",
        "Order the physical slab bounds in millimetres.");
    const active: number[] = [];
    const localInvalid: Set<number> = new Set();
    let previous: number = -1,
      orientationWarnings: number = 0;
    for (const [index, face] of input.candidates.entries()) {
      if (
        !Number.isInteger(face) ||
        face <= previous ||
        face >= source.triangles.length
      )
        return refuseRecoveryAdmission(`$input.candidates[${index}]`, face,
          `An original face address greater than ${previous} and below ${source.triangles.length}.`,
          "Open slab candidates must be increasing original face addresses",
          "Use unique source face addresses in increasing order.");
      previous = face;
      const heights: number[] = source.triangles[face]!.map(
        (i: number): number => source.heights[i]!,
      );
      if (
        Math.max(...heights) <= input.beforeMm ||
        Math.min(...heights) >= input.afterMm
      )
        continue;
      if (invalid.has(face)) localInvalid.add(face);
      const vertices: number[] = source.triangles[face]!.map(
        (i: number): number => source.canon[i]!,
      );
      for (let k: number = 0; k < 3; k++) {
        if (
          invalidVertices.has(vertices[k]!) &&
          heights[k]! > input.beforeMm &&
          heights[k]! < input.afterMm
        )
          localInvalid.add(face);
        if (
          invalidEdges.has(keyRecoveryMeshEdge(vertices[k]!, vertices[(k + 1) % 3]!)) &&
          Math.max(heights[k]!, heights[(k + 1) % 3]!) > input.beforeMm &&
          Math.min(heights[k]!, heights[(k + 1) % 3]!) < input.afterMm
        )
          localInvalid.add(face);
      }
      if (winding.has(face)) orientationWarnings++;
      for (const ei of byFace.get(face) ?? []) {
        const edge: (typeof boundary)[number] = boundary[ei]!;
        if (
          Math.max(source.heights[edge.a]!, source.heights[edge.b]!) >
            input.beforeMm &&
          Math.min(source.heights[edge.a]!, source.heights[edge.b]!) <
            input.afterMm
        )
          active.push(ei);
      }
    }
    /** The place of each border edge among the active ones. */
    const slots: Map<number, number> = new Map(
      active.map((at: number, slot: number): [number, number] => [
        boundary[at]!.key,
        slot,
      ]),
    );
    // Where an edge meets a cut in a vertex of its own, that vertex.
    const landings: Map<string, number> = new Map();
    const parent: number[] = createDisjointSet(active.length);
    const vertexOwner: Map<number, number> = new Map();
    const nodes: [string, string][] = [];
    const contacts: Map<string, number[]> = new Map();
    const ends: IPrepareEnd[] = [];
    for (let slot: number = 0; slot < active.length; slot++) {
      const edge: (typeof boundary)[number] = boundary[active[slot]!]!;
      const pair: string[] = [];
      for (const vertex of [edge.a, edge.b]) {
        const h: number = source.heights[vertex]!;
        if (h > input.beforeMm && h < input.afterMm) {
          pair.push(`v:${vertex}`);
          const prior: number | undefined = vertexOwner.get(vertex);
          if (prior === undefined) vertexOwner.set(vertex, slot);
          else joinDisjointSet(parent, slot, prior);
        } else {
          const side: "before" | "after" =
            h <= input.beforeMm ? "before" : "after";
          const level: number =
            side === "before" ? input.beforeMm : input.afterMm;
          // Cut-plane vertices remain distinct contacts per edge: only strict-interior vertices join.
          pair.push(`${side}:${active[slot]}`);
          if (h === level) landings.set(`${side}:${slot}`, vertex);
          const address: string = `${side}:${h === level ? `v:${vertex}` : `e:${edge.key}`}`;
          if (!contacts.has(address)) contacts.set(address, []);
          contacts.get(address)!.push(slot);
          ends.push({ side, slot });
        }
      }
      nodes.push([pair[0]!, pair[1]!]);
    }
    const components: IPrepareComponent[] = [];
    const ordinal: Map<number, number> = new Map();
    for (let slot: number = 0; slot < active.length; slot++) {
      const r: number = findDisjointSet(parent, slot);
      if (!ordinal.has(r)) {
        ordinal.set(r, components.length);
        components.push({
          faces: new Set(),
          degrees: new Map(),
          vertices: new Set(),
          edges: 0,
          before: 0,
          after: 0,
          landing: {},
        });
      }
      const component: (typeof components)[number] =
        components[ordinal.get(r)!]!;
      const edge: (typeof boundary)[number] = boundary[active[slot]!]!;
      component.faces.add(edge.face);
      component.edges++;
      for (const vertex of [edge.a, edge.b])
        if (vertexOwner.has(vertex)) component.vertices.add(vertex);
      for (const node of nodes[slot]!)
        component.degrees.set(node, (component.degrees.get(node) ?? 0) + 1);
    }
    for (const end of ends) {
      const component: (typeof components)[number] =
        components[ordinal.get(findDisjointSet(parent, end.slot))!]!;
      component[end.side]++;
      component.landing[end.side] = landings.get(`${end.side}:${end.slot}`);
    }
    const simple: boolean[] = components.map(
      (component: (typeof components)[number]): boolean =>
        component.degrees.size === component.edges + 1 &&
        [...component.degrees.values()].every(
          (degree: number): boolean => degree === 1 || degree === 2,
        ) &&
        [...component.degrees.values()].filter(
          (degree: number): boolean => degree === 1,
        ).length === 2,
    );
    const valid: boolean[] = components.map(
      ({ before, after }: (typeof components)[number], i: number): boolean =>
        simple[i]! && before === 1 && after === 1,
    );
    /**
     * Find the point where border paths from one cut close a surface before the
     * other cut, or in one vertex of it.
     */
    function closing(
      probes: readonly number[],
      side: "before" | "after",
    ): number | undefined {
      const other: "before" | "after" = side === "before" ? "after" : "before";
      if (
        probes.length === 2 &&
        probes[0] !== probes[1] &&
        probes.every((
        i: number,
      ): boolean => valid[i]!)
      ) {
        const [a, b]: (number | undefined)[] = probes.map(
          (i: number): number | undefined => components[i]!.landing[other],
        );
        return a === b ? a : undefined;
      }
      const path: (typeof components)[number] | undefined = components[probes[0] ??
        -1];
      if (
        probes.length !== 1 ||
        path === undefined ||
        !simple[probes[0]!] ||
        path[side] !== 2
      )
        return undefined;
      const away = (vertex: number): number => (side === "before" ? 1 : -1) *
        source.heights[vertex]!;
      let farthest: number = -Infinity,
        found: number | undefined;
      for (const vertex of path.vertices)
        if (away(vertex) > farthest) {
          farthest = away(vertex);
          found = vertex;
        } else if (away(vertex) === farthest) found = undefined;
      return found;
    }
    function endpoint(
      end: IAutoMovieRecoveryOpenArcIncidence["ends"][number],
      side: "before" | "after",
      faces: ReadonlySet<number>,
    ): number | undefined {
      // Both ends of an arc can lie in one vertex; the border edge tells its path.
      const crossed: number | undefined = end.rim === undefined
        ? undefined
        : slots.get(keyRecoveryMeshEdge(...end.rim));
      if (crossed !== undefined)
        return ordinal.get(findDisjointSet(parent, crossed));
      const key: string = `${side}:${end.a === end.b ? `v:${end.a}` : `e:${keyRecoveryMeshEdge(end.a, end.b)}`}`;
      const near: number[] = contacts.get(key) ?? [];
      // Several border paths can end in one vertex; the arc's own face tells its path.
      const own: number[] = near.filter((slot: number): boolean =>
        faces.has(boundary[active[slot]!]!.face),
      );
      const found: Set<number> = new Set(
        (own.length > 0 ? own : near).map(
          (slot: number): number => ordinal.get(findDisjointSet(parent, slot))!,
        ),
      );
      return found.size === 1 ? found.values().next().value : undefined;
    }
    for (const side of ["before", "after"] as const)
      for (const [index, arc] of input[side].entries())
        for (const [ordinal, end] of arc.ends.entries())
          if (source.canon[end.a] !== end.a || source.canon[end.b] !== end.b)
            return refuseRecoveryAdmission(`$input.${side}[${index}].ends[${ordinal}]`, end,
              "Two canonical addresses in the registered source mesh.",
              "Open arc endpoints must be canonical source addresses",
              "Bind the endpoints to their registered canonical vertices.");
    const observed: ReturnType<typeof observeSheet> = observeSheet({
      beforeMm: input.beforeMm,
      afterMm: input.afterMm,
      before: input.before.map(
        (arc: IAutoMovieRecoveryOpenArcIncidence): ReadonlySet<number> =>
          arc.faces,
      ),
      after: input.after.map(
        (arc: IAutoMovieRecoveryOpenArcIncidence): ReadonlySet<number> =>
          arc.faces,
      ),
      defects: [...input.defects, localInvalid],
      candidates: input.candidates,
      probes: components.map(
        (component: (typeof components)[number]): ReadonlySet<number> =>
          component.faces,
      ),
    });
    if (!observed.success) return observed;
    const result: IAutoMovieRecoveryOpenSlabGraph.IResult = {
      pairs: [],
      tips: [],
      unresolved: [],
      diagnostics: orientationWarnings
        ? [
            `Source material orientation is inconsistent on ${orientationWarnings} candidate faces; generated parameter normals do not establish source outwardness.`,
          ]
        : [],
    };
    for (const group of observed.value) {
      let reason: string | null = group.supported
        ? null
        : (group.reason ?? "Unsupported source sheet component");
      const probes: number[] = group.probes ?? [];
      if (reason === null && group.before.length + group.after.length === 1) {
        const side: "before" | "after" = group.before.length === 1
          ? "before"
          : "after";
        const vertex: number | undefined = closing(probes, side);
        if (vertex !== undefined) {
          result.tips.push({ side, arc: group[side][0]!, vertex });
          continue;
        }
      }
      if (
        reason === null &&
        (group.before.length !== 1 || group.after.length !== 1)
      )
        reason = "Ordinary open transport requires one arc on each cut";
      if (
        reason === null &&
        (probes.length !== 2 ||
          probes[0] === probes[1] ||
          probes.some((i: number): boolean => !valid[i]))
      )
        reason =
          "Ordinary open transport requires exactly two simple boundary paths across the slab";
      if (reason === null) {
        const before: IAutoMovieRecoveryOpenArcIncidence =
            input.before[group.before[0]!]!,
          after: IAutoMovieRecoveryOpenArcIncidence =
            input.after[group.after[0]!]!;
        const a: number | undefined = endpoint(
          before.ends[0],
          "before",
          before.faces,
        ),
          b: number | undefined = endpoint(
            before.ends[1],
            "before",
            before.faces,
          );
        const c: number | undefined = endpoint(
          after.ends[0],
          "after",
          after.faces,
        ),
          d: number | undefined = endpoint(after.ends[1], "after", after.faces);
        if (
          a === undefined ||
          b === undefined ||
          c === undefined ||
          d === undefined ||
          a === b ||
          c === d ||
          !probes.includes(a) ||
          !probes.includes(b)
        )
          reason =
            "Open endpoints have no unique pair of source-boundary paths";
        else if (a === c && b === d)
          result.pairs.push({
            before: group.before[0]!,
            after: group.after[0]!,
            reverseAfter: false,
          });
        else if (a === d && b === c)
          result.pairs.push({
            before: group.before[0]!,
            after: group.after[0]!,
            reverseAfter: true,
          });
        else
          reason =
            "Open endpoint transport does not preserve its two boundary paths";
      }
      if (reason !== null)
        result.unresolved.push({
          before: [...group.before],
          after: [...group.after],
          reason,
        });
    }
    result.pairs.sort(
      (
        a: IAutoMovieRecoveryOpenSlabGraph.IResult["pairs"][number],
        b: IAutoMovieRecoveryOpenSlabGraph.IResult["pairs"][number],
      ): number => a.before - b.before || a.after - b.after,
    );
    return { success: true, value: result };
  }
  return { success: true, value: query };
}

interface IPrepareEdgesEntry {
  a: number;
  b: number;
  faces: number[];
  sign: number;
}

interface IPrepareBoundaryItem {
  a: number;
  b: number;
  face: number;
  key: number;
}

interface IPrepareEnd {
  side: "before" | "after";
  slot: number;
}

interface IPrepareComponent {
  faces: Set<number>;
  degrees: Map<string, number>;
  /** The path's vertices strictly between the cuts. */
  vertices: Set<number>;
  edges: number;
  before: number;
  after: number;
  /** The vertex in which the path meets a cut, where it meets it in one. */
  landing: { before?: number; after?: number };
}
