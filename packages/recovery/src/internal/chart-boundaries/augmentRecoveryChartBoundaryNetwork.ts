import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryBoundaryCut,
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartBoundaryNetworkRegistry,
  IAutoMovieRecoveryError,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { readRecoveryMeshEdge } from "../mesh-topology/readRecoveryMeshEdge";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/** Insert registered base-edge cuts into the copied chart banks. */
export function augmentRecoveryChartBoundaryNetwork(
  input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
  context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult,
): IAutoMovieResult<number, IAutoMovieRecoveryError.IAdmission, null> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A physical cut that preserves the private chart's area, orientation and boundary incidence.",
      reason,
      "Correct the named private triangle, boundary occurrence or declared cut.",
    );
  }
  const {
    cuts,
    insertionKeys,
    declaredPoints,
    charts,
    orderedCuts,
    diagnostics,
    normal,
    blend,
  }: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult = context;
  let {
    maximumPointChange,
  }: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult = context;
  function coherent(
    n: Readonly<AutoMovieVector3Tuple>,
    before: Readonly<AutoMovieVector3Tuple>,
  ): boolean {
    const a: number = AutoMovieGeometryMath.norm(n),
      b: number = AutoMovieGeometryMath.norm(before);
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    return (
      a > 0 &&
      b > 0 &&
      a !== Infinity &&
      b !== Infinity &&
      n.reduce(
        (sum: number, value: number, k: number): number =>
          sum + (value / a) * (before[k]! / b),
        0,
      ) > 0
    );
  }
  const order: Map<string, number> = new Map();
  const firstBase: Map<string, string> = new Map();
  for (const [base, authority] of cuts) {
    order.set(base, order.size);
    for (const endpoint of authority.endpoints)
      if (!firstBase.has(endpoint)) firstBase.set(endpoint, base);
  }
  for (let c: number = 0; c < charts.length; c++) {
    const path: string = `$input.charts[${c}]`;
    const chart: (typeof charts)[number] = charts[c]!,
      source: (typeof input.charts)[number] = input.charts[c]!;
    const incidence: Map<number, Set<number>> = new Map();
    function update(
      triangle: readonly [number, number, number],
      face: number,
      add: boolean,
    ): void {
      for (let k: number = 0; k < 3; k++) {
        const key: number = keyRecoveryMeshEdge(
          triangle[k]!,
          triangle[(k + 1) % 3]!,
        );
        if (!incidence.has(key)) incidence.set(key, new Set());
        if (add) incidence.get(key)!.add(face);
        else incidence.get(key)!.delete(face);
      }
    }
    let originalArea: number = 0;
    const originalNormals: Readonly<AutoMovieVector3Tuple>[] = [];
    const moved = new Set<number>();
    for (let face: number = 0; face < chart.triangles.length; face++) {
      const t: [number, number, number] = chart.triangles[face]!;
      if (
        new Set(t).size !== 3 ||
        t.some((id: number): boolean => id < 0 || id >= chart.verticesMm.length)
      )
        return refuse(`${path}.triangles[${face}]`, t, "Private triangle identities are invalid");
      const n: Readonly<AutoMovieVector3Tuple> = normal(
        source.verticesMm[t[0]]!,
        source.verticesMm[t[1]]!,
        source.verticesMm[t[2]]!,
      );
      originalNormals.push(n);
      const area: number = AutoMovieGeometryMath.norm(n) / 2;
      if (area <= 0 || area === Infinity)
        return refuse(
          `${path}.triangles[${face}]`, { triangle: t, areaMm2: area },
          "Private source triangle area is collapsed or unrepresentable",
        );
      originalArea += area;
      update(t, face, true);
    }
    for (let i: number = 0; i < chart.physicalKeys.length; i++) {
      const key: string = chart.physicalKeys[i]!,
        ancestry: IRecoveryChartBoundaryNetworkAugmentAncestry | undefined =
          insertionKeys.get(key);
      if (ancestry) {
        const cut: IAutoMovieRecoveryBoundaryCut = cuts
            .get(ancestry.base)!
            .values.get(ancestry.fraction)!,
          point: Readonly<AutoMovieVector3Tuple> = chart.verticesMm[i]!;
        if (
          ![cut.point, ...declaredPoints.get(key)!].some(
            (allowed: Readonly<AutoMovieVector3Tuple>): boolean =>
              allowed.every((v: number, k: number): boolean => v === point[k]),
          )
        )
          return refuse(
            `${path}.verticesMm[${i}]`, { point, key, canonical: cut.point },
            "An existing inserted vertex contradicts its declared physical observation",
          );
        maximumPointChange = Math.max(
          maximumPointChange,
          AutoMovieGeometryMath.norm(
            point.map((v: number, k: number): number => v - cut.point[k]!),
          ),
        );
        if (
          point.some((v: number, k: number): boolean => !Object.is(v, cut.point[k]))
        )
          moved.add(i);
        chart.verticesMm[i] = [...cut.point];
        chart.physicalKeys[i] = cut.key;
      }
    }
    for (let face: number = 0; face < chart.triangles.length; face++) {
      const t: [number, number, number] = chart.triangles[face]!;
      if (!t.some((id: number): boolean => moved.has(id))) continue;
      const after = normal(
        chart.verticesMm[t[0]]!,
        chart.verticesMm[t[1]]!,
        chart.verticesMm[t[2]]!,
      );
      const before = originalNormals[face]!;
      originalNormals[face] = after;
      if (!coherent(after, before))
        return refuse(
          `${path}.triangles[${face}]`, t,
          "Canonical point ownership collapsed or reversed an original private triangle",
        );
    }
    // The registry excludes nested ancestry. Each distinct pair therefore
    // belongs to at most one base. A repeated endpoint must still report
    // the first authority that would have seen its collapsed interval.
    const banks: Map<string, IBank[]> = new Map();
    const additions: Map<number, IBank>[] = chart.sides.map(() => new Map());
    for (const [sideIndex, side] of chart.sides.entries()) {
      if (cuts.size === 0) break;
      let left: string = chart.physicalKeys[side[0]!]!;
      for (let at: number = 0; at + 1 < side.length; at++) {
        const right: string = chart.physicalKeys[side[at + 1]!]!;
        const base: string | undefined = insertionKeys.get(left)?.base ??
          insertionKeys.get(right)?.base ??
          (left === right ? firstBase.get(left) : context.pair(left, right));
        if (base !== undefined && cuts.has(base)) {
          const endpoints: readonly [string, string] = cuts.get(base)!.endpoints;
          function phase(key: string): number | undefined {
            if (key === endpoints[0]) return 0;
            if (key === endpoints[1]) return 1;
            const entry: IRecoveryChartBoundaryNetworkAugmentAncestry | undefined = insertionKeys.get(key);
            return entry !== undefined && entry.base === base ? entry.fraction : undefined;
          }
          const qa: number | undefined = phase(left);
          const qb: number | undefined = phase(right);
          if (qa !== undefined && qb !== undefined) {
            const bank: IBank = {
              sideIndex, at, qa, qb, a: side[at]!, b: side[at + 1]!, ids: [],
            };
            if (!banks.has(base)) banks.set(base, []);
            banks.get(base)!.push(bank);
            additions[sideIndex]!.set(at, bank);
          }
        }
        left = right;
      }
    }
    const missingBanks: number = cuts.size - banks.size;
    // Keep the registry's face and vertex order. Accumulate children per
    // original edge so later cuts never move the rest of a long side.
    for (const base of [...banks.keys()].sort(
      (a: string, b: string): number => order.get(a)! - order.get(b)!,
    )) {
      for (const cut of orderedCuts.get(base)!) {
        for (const bank of banks.get(base)!) {
          const { sideIndex, qa, qb, a, b } = bank;
          // Reconstruct the expanded side index only when reporting a refusal.
          function address(): string {
            let at: number = bank.at;
            for (const other of additions[sideIndex]!.values()) {
              if (other.at > bank.at) break;
              if (other !== bank || qa < qb) at += other.ids.length;
            }
            return `${path}.sides[${sideIndex}][${at}]`;
          }
          if (qa === qb)
            return refuse(
              address(), { a, b, phase: qa },
              "A declared base-edge bank collapses its physical phase",
            );
          if (
            cut.fraction <= Math.min(qa, qb) ||
            cut.fraction >= Math.max(qa, qb)
          )
            continue;
          const rows: Set<number> | undefined = incidence.get(
            keyRecoveryMeshEdge(a, b),
          );
          if (!rows || rows.size !== 1)
            return refuse(
              address(), { a, b, faces: rows === undefined ? [] : [...rows] },
              "A corner-cut bank lacks one unique boundary triangle",
            );
          const face: number = [...rows][0]!,
            old: [number, number, number] = chart.triangles[face]!,
            position: number = old.findIndex(
              (id: number, i: number): boolean =>
                (id === a && old[(i + 1) % 3] === b) ||
                (id === b && old[(i + 1) % 3] === a),
            );
          if (position < 0)
            return refuse(
              address(), { a, b, face },
              "A private subdivision lost its incident triangle edge",
            );
          const first: number = old[position]!,
            last: number = old[(position + 1) % 3]!,
            opposite: number = old[(position + 2) % 3]!,
            id: number = chart.verticesMm.length;
          const local: number = (cut.fraction - qa) / (qb - qa);
          if (local <= 0 || local >= 1)
            return refuse(address(), { lower: qa, upper: qb, phase: cut.fraction, local }, "A bank-local cut has no representable phase");
          const prior: Readonly<AutoMovieVector3Tuple> = blend(
            chart.verticesMm[a]!,
            chart.verticesMm[b]!,
            local,
          );
          maximumPointChange = Math.max(
            maximumPointChange,
            AutoMovieGeometryMath.norm(
              prior.map(
                (v: number, k: number): number => v - cut.point[k]!,
              ),
            ),
          );
          chart.verticesMm.push([...cut.point]);
          chart.physicalKeys.push(cut.key);
          const children: [number, number, number][] = [
            [first, id, opposite],
            [id, last, opposite],
          ],
            oldNormal: Readonly<AutoMovieVector3Tuple> = originalNormals[face]!;
          const normals = children.map((child) =>
            normal(
              chart.verticesMm[child[0]]!,
              chart.verticesMm[child[1]]!,
              chart.verticesMm[child[2]]!,
            ),
          );
          for (const direction of normals)
            if (!coherent(direction, oldNormal))
              return refuse(
                address(), { face, phase: cut.fraction },
                "A conforming boundary split collapsed or reversed a private triangle",
              );
          update(old, face, false);
          chart.triangles[face] = children[0]!;
          update(children[0]!, face, true);
          update(children[1]!, chart.triangles.length, true);
          chart.triangles.push(children[1]!);
          originalNormals[face] = normals[0]!;
          originalNormals.push(normals[1]!);
          bank.ids.push(id);
          if (qa < qb) {
            bank.a = id;
            bank.qa = cut.fraction;
          } else {
            bank.b = id;
            bank.qb = cut.fraction;
          }
        }
      }
    }
    for (const [sideIndex, side] of chart.sides.entries()) {
      const indexed: Map<number, IBank> = additions[sideIndex]!;
      if (indexed.size === 0) continue;
      const augmented: number[] = [];
      for (const [at, id] of side.entries()) {
        augmented.push(id);
        const bank: IBank | undefined = indexed.get(at);
        if (!bank) continue;
        if (bank.qa > bank.qb) bank.ids.reverse();
        for (const child of bank.ids) augmented.push(child);
      }
      chart.sides[sideIndex] = augmented;
    }
    let finalArea: number = 0;
    const sideEdges: Set<number> = new Set();
    for (const [sideIndex, side] of chart.sides.entries())
      for (let i: number = 0; i + 1 < side.length; i++) {
        const key: number = keyRecoveryMeshEdge(side[i]!, side[i + 1]!);
        if (sideEdges.has(key) || incidence.get(key)?.size !== 1)
          return refuse(
            `${path}.sides[${sideIndex}][${i}]`, [side[i], side[i + 1]],
            "Augmented side incidence is duplicated or is not a private boundary",
          );
        sideEdges.add(key);
      }
    for (const [key, faces] of incidence)
      if ((faces.size === 1 && !sideEdges.has(key)) || faces.size > 2)
        return refuse(
          `${path}.triangles`, { edge: readRecoveryMeshEdge(key), faces: [...faces] },
          "Private triangle boundary is missing from the four sides or nonmanifold",
        );
    for (const [triangle, direction] of originalNormals.entries()) {
      const area: number = AutoMovieGeometryMath.norm(direction) / 2;
      if (area <= 0 || area === Infinity)
        return refuse(`${path}.triangles`, { triangle, areaMm2: area }, "Augmented private triangle area is unrepresentable");
      finalArea += area;
    }
    if (missingBanks)
      diagnostics.push(
        `${chart.name}: no registered subdivision-chain bank for ${missingBanks} base authorities; no connections fabricated`,
      );
    diagnostics.push(
      `${chart.name}: sourceAreaBeforeMm2=${originalArea}; sourceAreaAfterMm2=${finalArea}; differenceMm2=${finalArea - originalArea}`,
    );
  }

  return { success: true, value: maximumPointChange };
}

interface IRecoveryChartBoundaryNetworkAugmentAncestry {
  base: string;
  fraction: number;
}

/** One original side edge and the remaining interval toward increasing phase. */
interface IBank {
  sideIndex: number;
  at: number;
  a: number;
  b: number;
  qa: number;
  qb: number;
  ids: number[];
}
