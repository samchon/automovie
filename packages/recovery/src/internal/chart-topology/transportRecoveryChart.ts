import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryObservationAnchor,
  IAutoMovieRecoveryObservationChart,
  IAutoMovieRecoveryObservationChartSeed,
  IAutoMovieRecoveryObservationEntry,
  IAutoMovieRecoveryObservationProvenance,
  IAutoMovieRecoveryObservationTangents,
  IAutoMovieRecoveryObservationTransport,
} from "../contracts";

import { recoveryFinding } from "../operation-results/recoveryFinding";

/**
 * Transport the phase of a closed observed contour onto the next one.
 *
 * Marks that each contour carries once fix the phases of their points. Without
 * a mark, the point nearest to the start of the previous contour takes phase
 * zero. Of the two directions, those that contradict the order of the marks fall
 * out, and of the rest the one is taken whose points lie nearest to the previous
 * contour at equal phase, by the sum of squared distances.
 *
 * The result says which points correspond on the two contours. It does not say
 * how the material moved between them, and no guide curve along the surface is
 * read.
 */
export function transportRecoveryChart(
  previous: IAutoMovieRecoveryObservationChartSeed,
  current: IAutoMovieRecoveryObservationChart,
): IAutoMovieRecoveryObservationTransport {
  /** One way to lay the current contour: its points in order and their phases. */
  interface ILaying {
    direction: 1 | -1;
    indices: number[];
    unwrapped: number[];
  }
  /** A mark's phase and the current point that takes it. */
  type Hold = Pick<IAutoMovieRecoveryObservationAnchor, "phase" | "currentIndex">;
  function refuse(
    reason: string,
  ): IAutoMovieRecoveryObservationTransport {
    return {
      success: false,
      value: null,
      errors: [recoveryFinding("transportChart", "chart-transport", reason)],
    };
  }
  function sub(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function norm(a: Readonly<AutoMovieVector3Tuple>): number {
    return AutoMovieGeometryMath.norm(a);
  }
  function unit(
    a: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    const size: number = norm(a);
    if (size <= 0) throw new Error("Unresolved observed tangent");
    return [a[0] / size, a[1] / size, a[2] / size];
  }
  function negate(
    a: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    return [-a[0], -a[1], -a[2]];
  }
  function mix(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
    t: number,
  ): Readonly<AutoMovieVector3Tuple> {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }
  const np: number = previous.pointsMm.length,
    n: number = current.pointsMm.length;
  if (
    np < 3 ||
    n < 3 ||
    previous.anchorIds.length !== np ||
    current.anchorIds.length !== n
  )
    throw new Error("Malformed closed observation chart");
  for (const index of [...current.corners, ...current.schedule])
    if (index < 0 || index >= n)
      throw new Error(
        "Feature and schedule addresses must name current observations",
      );
  let previousPhase: readonly number[] | undefined = previous.phase;
  if (!previousPhase) {
    const cumulative: number[] = [0];
    for (let i: number = 0; i < np; i++)
      cumulative.push(
        cumulative.at(-1)! +
          norm(sub(previous.pointsMm[(i + 1) % np]!, previous.pointsMm[i]!)),
      );
    const length: number = cumulative.at(-1)!;
    if (length <= 0)
      return refuse("The seed observed cycle has no physical length");
    const normalized: number[] = cumulative.map(
      (value: number): number => value / length,
    );
    normalized[np] = 1;
    previousPhase = normalized;
  }
  if (
    previousPhase.length !== np + 1 ||
    previousPhase[0] !== 0 ||
    previousPhase.at(-1) !== 1 ||
    previousPhase.some(
      (u: number, i: number): boolean => i > 0 && u <= previousPhase![i - 1]!,
    )
  )
    return refuse(
      "The incoming canonical chart overflows, periodic and strictly increasing",
    );
  function unique(ids: readonly (string | null)[]): Map<string, number> {
    const map: Map<string, number> = new Map();
    ids.forEach((id: string | null, i: number): void => {
      if (id !== null) map.set(id, map.has(id) ? -1 : i);
    });
    return map;
  }
  const pm: Map<string, number> = unique(previous.anchorIds),
    cm: Map<string, number> = unique(current.anchorIds);
  const anchors: IAutoMovieRecoveryObservationAnchor[] = [...pm]
    .filter(
      ([id, i]: [string, number]): boolean => i >= 0 && (cm.get(id) ?? -1) >= 0,
    )
    .map(
      ([id, i]: [string, number]): IAutoMovieRecoveryObservationAnchor => ({
        id,
        previousIndex: i,
        phase: previousPhase![i]!,
        currentIndex: cm.get(id)!,
      }),
    )
    .sort(
      (
        a: IAutoMovieRecoveryObservationAnchor,
        b: IAutoMovieRecoveryObservationAnchor,
      ): number => a.phase - b.phase,
    );
  function squared(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number {
    const x = a[0] - b[0];
    const y = a[1] - b[1];
    const z = a[2] - b[2];
    return x * x + y * y + z * z;
  }
  if (
    current.pointsMm.some(
      (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
        norm(sub(current.pointsMm[(i + 1) % n]!, point)) <= 0,
    )
  )
    return refuse("The current contour holds an edge without length");
  // Without a mark the point nearest to the previous start takes phase zero.
  function nearestStart(): number {
    const start = previous.pointsMm[0]!;
    let nearest: number = 0;
    let best: number = squared(current.pointsMm[0]!, start);
    for (let i: number = 1; i < n; ++i) {
      const distance: number = squared(current.pointsMm[i]!, start);
      if (distance < best) {
        nearest = i;
        best = distance;
      }
    }
    return nearest;
  }
  const holds: readonly Hold[] = anchors.length
    ? anchors
    : [{ phase: 0, currentIndex: nearestStart() }];
  /** The slot of every hold when the current contour runs in one direction. */
  function slotsOf(direction: 1 | -1): number[] {
    return holds.map(
      (hold: Hold): number =>
        (direction * (hold.currentIndex - holds[0]!.currentIndex) + n) % n,
    );
  }
  /** Phases by arc length between the holds, or nothing when they collapse. */
  function lay(direction: 1 | -1): ILaying | undefined {
    const indices: number[] = Array.from(
      { length: n },
      (_: unknown, j: number): number =>
        (holds[0]!.currentIndex + direction * j + n) % n,
    );
    const cumulative: number[] = [0];
    for (let i: number = 0; i < n; i++)
      cumulative.push(
        cumulative[i]! +
          norm(
            sub(
              current.pointsMm[indices[(i + 1) % n]!]!,
              current.pointsMm[indices[i]!]!,
            ),
          ),
      );
    const slots: number[] = [...slotsOf(direction), n];
    const phases: number[] = [
      ...holds.map((hold: Hold): number => hold.phase),
      holds[0]!.phase + 1,
    ];
    const unwrapped: number[] = [];
    for (let j: number = 0; j < holds.length; j++) {
      const a: number = slots[j]!,
        b: number = slots[j + 1]!,
        u: number = phases[j]!,
        v: number = phases[j + 1]!;
      const length: number = cumulative[b]! - cumulative[a]!;
      for (let i: number = a; i < b; i++)
        unwrapped.push(
          i === a ? u : u + ((v - u) * (cumulative[i]! - cumulative[a]!)) / length,
        );
    }
    unwrapped.push(phases.at(-1)!);
    return unwrapped.every(
      (u: number, i: number): boolean => i === 0 || u > unwrapped[i - 1]!,
    )
      ? { direction, indices, unwrapped }
      : undefined;
  }
  /** Summed squared distance to the previous contour at equal phase. */
  function departure(laying: ILaying): number {
    let sum: number = 0;
    let k: number = 0;
    laying.indices.forEach((index: number, i: number): void => {
      const u: number = laying.unwrapped[i]! % 1;
      while (u < previousPhase![k]! || u >= previousPhase![k + 1]!)
        k = (k + 1) % np;
      const t: number = (u - previousPhase![k]!) /
        (previousPhase![k + 1]! - previousPhase![k]!);
      sum += squared(
        current.pointsMm[index]!,
        mix(previous.pointsMm[k]!, previous.pointsMm[(k + 1) % np]!, t),
      );
    });
    return sum;
  }
  const directions: (1 | -1)[] = ([1, -1] as const).filter(
    (direction: 1 | -1): boolean =>
      slotsOf(direction).every(
        (slot: number, i: number, all: number[]): boolean =>
          i === 0 || slot > all[i - 1]!,
      ),
  );
  if (directions.length === 0)
    return refuse("The two contours carry their marks in different orders");
  const layings: ILaying[] = directions
    .map(lay)
    .filter((laying: ILaying | undefined): laying is ILaying => laying !== undefined);
  if (layings.length === 0)
    return refuse(
      "Transport collapses a phase interval in binary64; original geometry is retained",
    );
  const { direction, indices, unwrapped }: ILaying = layings.reduce(
    (best: ILaying, laying: ILaying): ILaying =>
      departure(laying) < departure(best) ? laying : best,
  );
  const points: Readonly<AutoMovieVector3Tuple>[] = indices.map(
    (i: number): Readonly<AutoMovieVector3Tuple> => current.pointsMm[i]!,
  );
  const cornerSet: Set<number> = new Set(current.corners),
    scheduleSet: Set<number> = new Set(current.schedule);
  const entries: IAutoMovieRecoveryObservationEntry[] = indices.map(
    (sourceIndex: number, i: number): IAutoMovieRecoveryObservationEntry => {
      const p: Readonly<AutoMovieVector3Tuple> = points[i]!,
        left: Readonly<AutoMovieVector3Tuple> = sub(
          p,
          points[(i + n - 1) % n]!,
        ),
        right: Readonly<AutoMovieVector3Tuple> = sub(points[(i + 1) % n]!, p);
      const corner: boolean = cornerSet.has(sourceIndex),
        tangent: Readonly<AutoMovieVector3Tuple> | null = corner
          ? null
          : unit(sub(points[(i + 1) % n]!, points[(i + n - 1) % n]!));
      return {
        phase: unwrapped[i]! >= 1 ? unwrapped[i]! - 1 : unwrapped[i]!,
        point: p,
        anchorId: current.anchorIds[sourceIndex]!,
        corner,
        schedule: scheduleSet.has(sourceIndex),
        tangents: {
          out: corner ? unit(right) : tangent!,
          incoming: negate(corner ? unit(left) : tangent!),
        },
        provenance: { kind: "observed-point", sourceIndex },
      };
    },
  );
  let virtualSeam: boolean = false;
  if (
    !entries.some(
      (entry: IAutoMovieRecoveryObservationEntry): boolean => entry.phase === 0,
    )
  ) {
    let i: number = 0;
    while (i < n && unwrapped[i + 1]! < 1) i++;
    if (i >= n || unwrapped[i]! >= 1 || unwrapped[i + 1]! <= 1)
      return refuse("Canonical seam has no representable source-edge inverse");
    const t: number = (1 - unwrapped[i]!) / (unwrapped[i + 1]! - unwrapped[i]!);
    if (t <= 0 || t >= 1)
      return refuse(
        "The inferred seam inverse collapses onto an endpoint in finite arithmetic",
      );
    const tangent: Readonly<AutoMovieVector3Tuple> = unit(
      sub(points[(i + 1) % n]!, points[i]!),
    );
    entries.push({
      phase: 0,
      point: mix(points[i]!, points[(i + 1) % n]!, t),
      anchorId: null,
      corner: false,
      schedule: true,
      tangents: { out: tangent, incoming: negate(tangent) },
      provenance: {
        kind: "observed-PL-interior",
        sourceEdge: [indices[i]!, indices[(i + 1) % n]!],
        fraction: t,
      },
    });
    virtualSeam = true;
  }
  entries.sort(
    (
      a: IAutoMovieRecoveryObservationEntry,
      b: IAutoMovieRecoveryObservationEntry,
    ): number => a.phase - b.phase,
  );
  if (
    entries.some(
      (entry: IAutoMovieRecoveryObservationEntry, i: number): boolean =>
        entry.phase < 0 ||
        entry.phase >= 1 ||
        (i > 0 && entry.phase <= entries[i - 1]!.phase),
    )
  )
    return refuse(
      "Transported cyclic requests are not distinct; no epsilon merge is performed",
    );
  const phase: number[] = entries.map(
    (entry: IAutoMovieRecoveryObservationEntry): number => entry.phase,
  );
  phase.push(1);
  const value: IAutoMovieRecoveryObservationTransport.IValue = {
    row: {
      name: current.name,
      pointsMm: entries.map(
        (
          entry: IAutoMovieRecoveryObservationEntry,
        ): Readonly<AutoMovieVector3Tuple> => [...entry.point],
      ),
      anchorIds: entries.map(
        (entry: IAutoMovieRecoveryObservationEntry): string | null =>
          entry.anchorId,
      ),
      corners: entries.flatMap(
        (entry: IAutoMovieRecoveryObservationEntry, i: number): number[] =>
          entry.corner ? [i] : [],
      ),
      schedule: [
        ...new Set([
          0,
          ...entries.flatMap(
            (entry: IAutoMovieRecoveryObservationEntry, i: number): number[] =>
              entry.schedule ? [i] : [],
          ),
        ]),
      ],
      tangents: entries.map(
        (
          entry: IAutoMovieRecoveryObservationEntry,
        ): IAutoMovieRecoveryObservationTangents => entry.tangents,
      ),
      phase,
    },
    persistentAnchors: anchors,
    direction,
    virtualSeam,
    provenance: entries.map(
      (
        entry: IAutoMovieRecoveryObservationEntry,
      ): IAutoMovieRecoveryObservationProvenance => entry.provenance,
    ),
    originalObservationCount: n,
    originalPointsRetained:
      entries.filter(
        (entry: IAutoMovieRecoveryObservationEntry): boolean =>
          entry.provenance.kind === "observed-point",
      ).length === n,
  };
  return { success: true, value };
}
