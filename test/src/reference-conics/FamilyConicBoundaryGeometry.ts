import { AutoMovieEngineSolidVector as Vector } from "@automovie/engine";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieSolidSurface,
  AutoMovieVector3Tuple as V,
} from "@automovie/interface";

type Address = [number, number];
type Witness = {
  magnitude: number;
  point: number;
  here: Address;
  there: Address;
};

/** The second fundamental form in a common seam frame, in inverse millimetres. */
function curvature(
  j: IAutoMovieSolidSurface.IJet,
  n: V,
  along: V,
  across: V,
): [number, number, number] {
  const area = Vector.dot(Vector.cross(j.u, j.v), n);
  const dualU = Vector.scale(Vector.cross(j.v, n), 1 / area);
  const dualV = Vector.scale(Vector.cross(n, j.u), 1 / area);
  const a = Vector.dot(dualU, along);
  const b = Vector.dot(dualV, along);
  const c = Vector.dot(dualU, across);
  const d = Vector.dot(dualV, across);
  const L = Vector.dot(n, j.uu);
  const M = Vector.dot(n, j.uv);
  const N = Vector.dot(n, j.vv);
  return [
    a * a * L + 2 * a * b * M + b * b * N,
    a * c * L + (a * d + b * c) * M + b * d * N,
    c * c * L + 2 * c * d * M + d * d * N,
  ];
}

/** Observe the two realized surface jets at the same published boundary vertex. */
export function FamilyConicBoundaryGeometry(
  real: IAutoMovieConstructionRealization.IRealization,
  selected: ReadonlySet<string>,
) {
  const { body, surfaces } = real;
  const addresses = new Map<number, Map<string, Address>>();
  const supported = body.faces.filter(({ chain }) => selected.has(chain));
  for (const face of supported) {
    for (const cycle of [...face.cycles, ...(face.domainLoops ?? [])])
      for (const id of cycle.points) addresses.set(id, new Map());
  }
  for (const face of body.faces) {
    for (const cycle of [...face.cycles, ...(face.domainLoops ?? [])])
      cycle.points.forEach((id, index) => {
        const peers = addresses.get(id);
        if (peers !== undefined && !peers.has(face.chain))
          peers.set(face.chain, cycle.chart[index]!);
      });
  }
  const inverted = new Set(
    body.faces.filter((face) => face.inverted).map((face) => face.chain),
  );
  const byName = new Map<string, IAutoMovieSolidSurface>();
  const duplicates = new Set<string>();
  for (const surface of surfaces) {
    if (byName.has(surface.name)) duplicates.add(surface.name);
    else byName.set(surface.name, surface);
  }
  const report = new Map<
    string,
    {
      samples: number;
      unavailable: number;
      unavailableCurvature: number;
      maxGap: Witness | null;
      maxNormalAngle: Witness | null;
      maxCurvatureDifference: Witness | null;
    }
  >();
  function normal(
    owner: IAutoMovieSolidSurface,
    jet: IAutoMovieSolidSurface.IJet,
  ): V | null {
    const sign = inverted.has(owner.name)
      ? -owner.orientation
      : owner.orientation;
    return Vector.unit(Vector.scale(Vector.cross(jet.u, jet.v), sign));
  }
  for (const [point, incident] of addresses)
    for (const [here, chartA] of incident)
      for (const [there, chartB] of incident) {
        if (
          here === there ||
          !selected.has(here) ||
          (selected.has(there) && here > there)
        )
          continue;
        const key = here + " / " + there;
        const row = report.get(key) ?? {
          samples: 0,
          unavailable: 0,
          unavailableCurvature: 0,
          maxGap: null,
          maxNormalAngle: null,
          maxCurvatureDifference: null,
        };
        report.set(key, row);
        const a = byName.get(here);
        const b = byName.get(there);
        const witness = { point, here: chartA, there: chartB };
        row.samples++;
        try {
          if (
            a === undefined ||
            b === undefined ||
            duplicates.has(here) ||
            duplicates.has(there)
          )
            throw new Error("surface owner unavailable");
          const ja = a.jet(...chartA);
          const jb = b.jet(...chartB);
          const gap = Math.hypot(...Vector.sub(ja.p, jb.p));
          const na = normal(a, ja);
          const nb = normal(b, jb);
          if (na === null || nb === null || !Number.isFinite(gap))
            throw new Error("irregular jet");
          const angle =
            (Math.atan2(Vector.norm(Vector.cross(na, nb)), Vector.dot(na, nb)) *
              180) /
            Math.PI;
          if (!Number.isFinite(angle)) throw new Error("irregular normal");
          if (row.maxGap === null || gap > row.maxGap.magnitude)
            row.maxGap = { ...witness, magnitude: gap };
          if (
            row.maxNormalAngle === null ||
            angle > row.maxNormalAngle.magnitude
          )
            row.maxNormalAngle = { ...witness, magnitude: angle };
          const tangent = Vector.unit(ja.v);
          if (tangent === null) {
            row.unavailableCurvature++;
            continue;
          }
          const across = Vector.cross(na, tangent);
          const [aa, ab, bb] = curvature(ja, na, tangent, across);
          const [cc, cd, dd] = curvature(jb, nb, tangent, across);
          // Spectral norm of the symmetric difference. On agreeing tangent
          // planes it gives the largest directional normal-curvature jump.
          const difference =
            Math.abs((aa - cc + bb - dd) / 2) +
            Math.hypot((aa - cc - bb + dd) / 2, ab - cd);
          if (!Number.isFinite(difference)) row.unavailableCurvature++;
          else if (
            row.maxCurvatureDifference === null ||
            difference > row.maxCurvatureDifference.magnitude
          )
            row.maxCurvatureDifference = { ...witness, magnitude: difference };
        } catch {
          row.unavailable++;
        }
      }
  return Object.fromEntries(report);
}
