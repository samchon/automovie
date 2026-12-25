import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySlabGraph,
  IAutoMovieResult,
} from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Prepares millimetre heights for repeated open-slab queries.
 *
 * Keep source arrays unchanged. Candidate faces must cover the open slab in
 * source order. Supports and probes use original face IDs.
 */
export function prepareRecoverySlabGraph(
  source: IAutoMovieRecoverySlabGraph.IPrepareSource,
): IAutoMovieResult<
  (input: Omit<IAutoMovieRecoverySlabGraph.IObserveInput, "triangles" | "canon" | "heights">) =>
    IAutoMovieResult<IAutoMovieRecoverySlabConnectivityGroup[], IAutoMovieRecoveryError.IAdmission, null>,
  IAutoMovieRecoveryError.IAdmission,
  null
> {
  const count: number = source.triangles.length;
  const size: number = source.heights.length;
  if (source.canon.length !== source.heights.length)
    return refuseRecoveryAdmission("$input.canon", { canonical: source.canon.length, heights: size },
      "One canonical source address for each scalar height.", "An aligned scalar chart is required",
      "Use the canonical addresses and heights of the same source vertices.");
  const incidenceError: string =
    "Slab triangle addresses do not align with the scalar chart";
  for (const [face, triangle] of source.triangles.entries()) {
    for (const [corner, address] of triangle.entries()) {
      if (!Number.isInteger(address) || address < 0 || address >= size)
        return refuseRecoveryAdmission(`$input.triangles[${face}][${corner}]`, address,
          `An integer source address in [0, ${size}).`, incidenceError,
          "Use an original vertex address inside the scalar chart.");
      const canonical: number = source.canon[address]!;
      if (canonical < 0 || canonical >= size)
        return refuseRecoveryAdmission(`$input.canon[${address}]`, canonical,
          `A canonical source address in [0, ${size}).`, incidenceError,
          "Use a reference to an existing source vertex.");
    }
  }

  // Reusable flat typed scratch buffers scoped strictly to this prepared graph
  // instance; each query advances `stamp` so no stale state survives errors.
  const parent: Int32Array = new Int32Array(count);
  const faceStamp: Int32Array = new Int32Array(count);
  const faceSlot: Int32Array = new Int32Array(count);
  const vertexStamp: Int32Array = new Int32Array(size);
  const vertexOwner: Int32Array = new Int32Array(size);
  const activeSlots: Int32Array = new Int32Array(count);
  const invalidList: Int32Array = new Int32Array(count);
  const edgeOwner: Map<number, number> = new Map();
  let stamp: number = 0;

  function findRoot(x: number): number {
    let cur: number = x;
    while (parent[cur] !== cur) {
      const next: number = parent[cur]!;
      parent[cur] = parent[next]!;
      cur = next;
    }
    return cur;
  }

  function joinRoots(a: number, b: number): void {
    const ra: number = findRoot(a);
    const rb: number = findRoot(b);
    if (ra !== rb) parent[rb] = ra;
  }

  function query(
    input: Omit<
      IAutoMovieRecoverySlabGraph.IObserveInput,
      "triangles" | "canon" | "heights"
    >,
  ): IAutoMovieResult<IAutoMovieRecoverySlabConnectivityGroup[], IAutoMovieRecoveryError.IAdmission, null> {
    if (input.beforeMm >= input.afterMm)
      return refuseRecoveryAdmission("$input.afterMm", { beforeMm: input.beforeMm, afterMm: input.afterMm },
        "An upper slab plane strictly above its lower plane.", "Increasing slab bounds are required",
        "Order the physical slab bounds in millimetres.");
    if (++stamp === 0x7fffffff) {
      faceStamp.fill(0);
      vertexStamp.fill(0);
      stamp = 1;
    }
    const currentStamp: number = stamp;
    const beforeMm: number = input.beforeMm;
    const afterMm: number = input.afterMm;
    const candidates: readonly number[] | undefined = input.candidates;
    const capacity: number = candidates?.length ?? count;
    edgeOwner.clear();
    let activeCount: number = 0;
    let invalidCount: number = 0;
    let previous: number = -1;
    const triangles = source.triangles;
    const heights = source.heights;
    const canon = source.canon;

    for (let ti: number = 0; ti < capacity; ti++) {
      parent[ti] = ti;
      const face: number = candidates === undefined ? ti : candidates[ti]!;
      if (!Number.isInteger(face) || face <= previous || face >= count)
        return refuseRecoveryAdmission(`$input.candidates[${ti}]`, face,
          `An original face address greater than ${previous} and below ${count}.`,
          "Slab candidates must be increasing original face addresses",
          "Use unique source face addresses in increasing order.");
      previous = face;
      const triangle: [number, number, number] = triangles[face]!;
      const t0: number = triangle[0];
      const t1: number = triangle[1];
      const t2: number = triangle[2];
      const h0: number = heights[t0]!;
      const h1: number = heights[t1]!;
      const h2: number = heights[t2]!;
      const hMax: number = h0 >= h1 ? (h0 >= h2 ? h0 : h2) : (h1 >= h2 ? h1 : h2);
      const hMin: number = h0 <= h1 ? (h0 <= h2 ? h0 : h2) : (h1 <= h2 ? h1 : h2);
      if (hMax <= beforeMm || hMin >= afterMm) continue;
      faceStamp[face] = currentStamp;
      faceSlot[face] = ti;
      activeSlots[activeCount++] = ti;
      const c0: number = canon[t0]!;
      const c1: number = canon[t1]!;
      const c2: number = canon[t2]!;
      if (c0 === c1 || c1 === c2 || c2 === c0) invalidList[invalidCount++] = ti;

      // Join interior vertices.
      if (h0 > beforeMm && h0 < afterMm) {
        if (vertexStamp[c0] !== currentStamp) {
          vertexStamp[c0] = currentStamp;
          vertexOwner[c0] = ti;
        } else joinRoots(ti, vertexOwner[c0]!);
      }
      if (h1 > beforeMm && h1 < afterMm) {
        if (vertexStamp[c1] !== currentStamp) {
          vertexStamp[c1] = currentStamp;
          vertexOwner[c1] = ti;
        } else joinRoots(ti, vertexOwner[c1]!);
      }
      if (h2 > beforeMm && h2 < afterMm) {
        if (vertexStamp[c2] !== currentStamp) {
          vertexStamp[c2] = currentStamp;
          vertexOwner[c2] = ti;
        } else joinRoots(ti, vertexOwner[c2]!);
      }

      // Join clipped edges; pack `(ownerTriangle * 4 + clampedCount)` to avoid
      // per-edge wrapper object allocation.
      if (!(Math.max(h0, h1) <= beforeMm || Math.min(h0, h1) >= afterMm)) {
        const key: number = keyRecoveryMeshEdge(c0, c1);
        const packed: number | undefined = edgeOwner.get(key);
        if (packed === undefined) edgeOwner.set(key, ti * 4 + 1);
        else {
          const ownerTri: number = Math.floor(packed / 4);
          const nextCount: number = Math.min(3, (packed % 4) + 1);
          joinRoots(ti, ownerTri);
          edgeOwner.set(key, ownerTri * 4 + nextCount);
          if (nextCount > 2) invalidList[invalidCount++] = ti;
        }
      }
      if (!(Math.max(h1, h2) <= beforeMm || Math.min(h1, h2) >= afterMm)) {
        const key: number = keyRecoveryMeshEdge(c1, c2);
        const packed: number | undefined = edgeOwner.get(key);
        if (packed === undefined) edgeOwner.set(key, ti * 4 + 1);
        else {
          const ownerTri: number = Math.floor(packed / 4);
          const nextCount: number = Math.min(3, (packed % 4) + 1);
          joinRoots(ti, ownerTri);
          edgeOwner.set(key, ownerTri * 4 + nextCount);
          if (nextCount > 2) invalidList[invalidCount++] = ti;
        }
      }
      if (!(Math.max(h2, h0) <= beforeMm || Math.min(h2, h0) >= afterMm)) {
        const key: number = keyRecoveryMeshEdge(c2, c0);
        const packed: number | undefined = edgeOwner.get(key);
        if (packed === undefined) edgeOwner.set(key, ti * 4 + 1);
        else {
          const ownerTri: number = Math.floor(packed / 4);
          const nextCount: number = Math.min(3, (packed % 4) + 1);
          joinRoots(ti, ownerTri);
          edgeOwner.set(key, ownerTri * 4 + nextCount);
          if (nextCount > 2) invalidList[invalidCount++] = ti;
        }
      }
    }

    const groups: Map<number, IAutoMovieRecoverySlabConnectivityGroup> =
      new Map();
    function roots(
      support: ReadonlySet<number>,
      path: string,
    ): IAutoMovieResult<Set<number>, IAutoMovieRecoveryError.IAdmission, null> {
      const result: Set<number> = new Set();
      for (const triangle of support) {
        if (!Number.isInteger(triangle) || triangle < 0 || triangle >= count)
          return refuseRecoveryAdmission(path, triangle, `A source face address in [0, ${count}).`,
            "Slab boundary support contains an invalid source face",
            "Reference a face from the registered source chart.");
        if (faceStamp[triangle] === currentStamp)
          result.add(findRoot(faceSlot[triangle]!));
      }
      return { success: true, value: result };
    }
    function ensure(id: number): IAutoMovieRecoverySlabConnectivityGroup {
      let group: IAutoMovieRecoverySlabConnectivityGroup | undefined =
        groups.get(id);
      if (group === undefined) {
        group = {
          before: [],
          after: [],
          supported: true,
          reason: null,
        };
        groups.set(id, group);
      }
      return group;
    }
    let orphan: number = -1;
    for (const side of ["before", "after"] as const) {
      for (let i: number = 0; i < input[side].length; i++) {
        const observed: ReturnType<typeof roots> = roots(
          input[side][i]!,
          `$input.${side}[${i}]`,
        );
        if (!observed.success) return observed;
        const found: Set<number> = observed.value;
        if (found.size === 1) ensure([...found][0]!)[side].push(i);
        else {
          const group: IAutoMovieRecoverySlabConnectivityGroup = ensure(
            orphan--,
          );
          group[side].push(i);
          group.supported = false;
          group.reason =
            "Boundary support has no unique clipped-slab component";
          for (const id of found) {
            const affected: IAutoMovieRecoverySlabConnectivityGroup =
              ensure(id);
            affected.supported = false;
            affected.reason =
              "A boundary touches multiple clipped-slab components";
          }
        }
      }
    }
    for (let i: number = 0; i < (input.probes?.length ?? 0); i++) {
      const observed: ReturnType<typeof roots> = roots(
        input.probes![i]!,
        `$input.probes[${i}]`,
      );
      if (!observed.success) return observed;
      const found: Set<number> = observed.value;
      if (found.size === 1) {
        const group: IAutoMovieRecoverySlabConnectivityGroup = ensure(
          [...found][0]!,
        );
        (group.probes ??= []).push(i);
      } else {
        const affected: number[] = found.size ? [...found] : [orphan--];
        for (const id of affected) {
          const group: IAutoMovieRecoverySlabConnectivityGroup = ensure(id);
          (group.probes ??= []).push(i);
          group.supported = false;
          group.reason =
            "Observation probe has no unique clipped-slab component";
        }
      }
    }
    for (const [index, support] of input.defects.entries()) {
      const observed: ReturnType<typeof roots> = roots(
        support,
        `$input.defects[${index}]`,
      );
      if (!observed.success) return observed;
      for (const id of observed.value) {
        const group: IAutoMovieRecoverySlabConnectivityGroup = ensure(id);
        group.supported = false;
        group.reason =
          "Open, isolated or unrepresented source contour in this slab component";
      }
    }
    for (let i: number = 0; i < invalidCount; i++) {
      const group: IAutoMovieRecoverySlabConnectivityGroup = ensure(
        findRoot(invalidList[i]!),
      );
      group.supported = false;
      group.reason =
        "Degenerate or nonmanifold source incidence in this slab component";
    }
    // A component born and lost inside this slab has no saved boundary loops.
    // Retain its omission instead of silently deleting it from the observation.
    for (let i: number = 0; i < activeCount; i++) {
      const group: IAutoMovieRecoverySlabConnectivityGroup = ensure(
        findRoot(activeSlots[i]!),
      );
      if (group.before.length === 0 && group.after.length === 0) {
        group.supported = false;
        group.reason ??=
          "Active source component has no represented slab boundary";
      }
    }
    return { success: true, value: [...groups.values()] };
  }
  return { success: true, value: query };
}
