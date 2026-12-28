import type { ILooseCase } from "./ILooseCase";
import { isLooseSheet } from "./isLooseSheet";
import { measureDoubleArea } from "./measureDoubleArea";
import { readFabric } from "./readFabric";
import { readFace } from "./readFace";
import { weighMatter } from "./weighMatter";

/**
 * Read how much a fluid moves the points of a loose part for each kilogram of it, whatever way the part lies.
 *
 * A cord shows its width and a sheet its area. A volume shows a quarter of its surface, the mean over all directions.
 * What lies on a point adds its mass and shows nothing, so the point is moved less.
 *
 * @param number Number of the part among those of the request.
 * @reference Cauchy, Mémoire sur la rectification des courbes et la quadrature des surfaces courbes, 1850: the mean shadow of
 *   a convex body is a quarter of its surface
 */
export function readYield(
  one: Pick<ILooseCase, "report" | "matters" | "meshes" | "displaced" | "rest" | "masses" | "loads">,
  number: number,
): IYield {
  const { first } = one.matters[number];
  const { takes, faces } = readBare(one, number);
  if (one.loads.length === 0) return { takes, faces };
  const thin = (value: number, point: number): number =>
    one.loads[first + point] > 0
      ? value * (1 - one.loads[first + point] / one.masses[first + point])
      : value;
  return { takes: takes.map(thin), faces: faces.map(thin) };
}

/** Read the same without what lies on it. */
function readBare(
  one: Pick<ILooseCase, "report" | "matters" | "meshes" | "displaced" | "rest">,
  number: number,
): IYield {
  const matter = one.matters[number];
  const { declared, count, mesh: { cells, parents } } = matter;
  const half: number = readFace(one, number) / 2;
  const [takes, faces]: readonly Float64Array[] = [
    new Float64Array(count),
    new Float64Array(count),
  ];
  if (declared.type === "cord") {
    const { radius, density } = declared;
    takes.fill((Math.PI * radius * radius) / density);
    faces.fill((half * 2 * radius) / density);
    return { takes, faces };
  }
  const weights = one.displaced[number] ?? weighMatter(matter);
  if (declared.type === "volume") {
    const { facets, offsets } = one.meshes!;
    let surface: number = 0;
    for (let at = offsets[number]; at < offsets[number + 1]; at += 3)
      surface += measureDoubleArea(one.rest, facets[at], facets[at + 1], facets[at + 2]) / 2;
    takes.fill(1 / declared.density);
    faces.fill(
      (half * surface) / 4 / weights.reduce((sum, own) => sum + own, 0),
    );
    return { takes, faces };
  }
  const sums: Float64Array = new Float64Array(count);
  const fabrics = isLooseSheet(matter) ? matter.fabrics : null;
  for (let cell: number = 0; cell < parents.length; ++cell) {
    const { density, thickness } = fabrics?.[cell] ??
      readFabric(declared, parents[cell]);
    const take: number = (weights[cell] * thickness) / density;
    const face: number = (weights[cell] *
      half *
      (1 -
      (declared.open ??
      0))) /
      density;
    for (let at: number = 3 * cell; at < 3 * cell + 3; ++at) {
      const point: number = cells[at];
      sums[point] += weights[cell];
      takes[point] += take;
      faces[point] += face;
    }
  }
  for (const [point, sum] of sums.entries()) {
    if (sum === 0) continue;
    takes[point] /= sum;
    faces[point] /= sum;
  }
  return { takes, faces };
}

/** How a fluid moves the points of a part. */
interface IYield {
  /** Cubic metres that a kilogram around each point takes up. */
  readonly takes: Float64Array;

  /** Newtons on that kilogram for a fluid of 1 kilogram per cubic metre that goes by at 1 metre per second. */
  readonly faces: Float64Array;
}
