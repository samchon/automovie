import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseEndAlong } from "./ILooseEndAlong";
import type { ILooseMatter } from "./ILooseMatter";
import { boundCurve } from "./boundCurve";
import { squared } from "./squared";

/**
 * Lay a place that goes along a cord on the pieces that the cord has now.
 *
 * Lengths count along the cord of the rig without a strain. A piece that was cut keeps the lengths of its parts, so the
 * place goes on over the cut on the part that lies behind it. A length beyond an end of the cord stays at that end, which
 * is told.
 *
 * @param matters Everything that is moved here, each with its first point.
 * @returns `null` where the part is no cord of them.
 */
export function layAlong(
  report: IFindingReport,
  statement: number,
  matters: readonly ILooseMatter[],
  { body, part, at }: AutoMoviePhysicsLooseSimulation.IEndAlong,
  interval: AutoMoviePhysicsLooseSimulation.IProps["interval"],
): ILooseEndAlong | null {
  /** Pieces of the cords before it. */
  let start: number = 0;
  for (const { part: own, declared, first, mesh } of matters) {
    if (declared.type !== "cord") return null;
    if (own.body !== body || own.loose !== part) {
      start += mesh.parents.length;
      continue;
    }
    const { rest, closed } = declared;
    const count: number = rest.length / 3;
    const ways: number[] = [0];
    for (let k: number = 0; k < (closed ? count : count - 1); ++k) {
      const [a, b]: [number, number] = [3 * k, 3 * ((k + 1) % count)];
      ways.push(
        ways[k] +
        Math.sqrt(
          squared(rest[b] - rest[a]) + squared(rest[b + 1] - rest[a + 1]) + squared(rest[b + 2] - rest[a + 2]),
        ),
      );
    }
    const whole: number = ways[ways.length - 1];
    const reaches = Array.from(mesh.parents, (
      parent,
      piece,
    ): ILooseEndAlong.IReach => {
      const [a, b]: [number, number] = [
        mesh.cells[2 * piece],
        mesh.cells[2 * piece + 1],
      ];
      const [from, to]: readonly number[] = [a, b].map((point) => {
        // How far the point lies along the piece of the rig from which it comes.
        const share: number = [0, 1, 2].reduce(
          (sum, k) => (mesh.points[3 * point + k] === (parent + 1) % count
            ? sum + mesh.weights[3 * point + k]
            : sum),
          0,
        );
        return ways[parent] + share * (ways[parent + 1] - ways[parent]);
      });
      const places: Float64Array = Float64Array.from({ length: 6 }, (_, at) => {
        const point: number = at < 3 ? a : b;
        return [0, 1, 2].reduce((sum, k) => sum + mesh.weights[3 * point + k] * rest[3 * mesh.points[3 * point + k] + (at % 3)], 0);
      });
      return { piece: start + piece, a: first + a, b: first + b, from, to, rest: places };
    }).sort((p, q) => p.from - q.from);
    const [least, most] = boundCurve(at, interval.start, interval.end);
    if (least < 0 || most > whole)
      report.tell(
        "range",
        [statement, least < 0 ? least : most],
        `a length from 0 to ${whole} metres`,
        `Relation ${statement} holds cord "${declared.id}" at ${least < 0 ? least : most} metres, and the cord is ${whole} metres long. It is held at its end there.`,
        "State a length within the cord, or a longer cord.",
        [statement],
      );
    return { at, reaches };
  }
  return null;
}
