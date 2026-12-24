import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { ITieWay } from "./ITieWay";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { readTieWay } from "./readTieWay";

/**
 * Prepare a tie as it pulls at the points that lie on one body.
 *
 * The pull is the same in all parts. A point in between is pressed by the change of
 * direction there, so the forces of all points add up to nothing.
 */
export function prepareTieLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  body: number,
  { body: number }: AutoMoviePhysicsInfluencePreparing.IBody,
  readers: readonly IFrameReader[],
): IInfluenceLaw {
  const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [law.a, ...law.over, law.b];
  const own: readonly (readonly [point: number, link: number])[] = frames.flatMap((frame, point) =>
    (frame.type === "link" && frame.body === number ? [[point, frame.link]] : []));
  const read = (second: number, links: readonly Float64Array[]): ITieWay => readTieWay(law, readers, second, links);
  const reached: readonly number[] = [...new Set(own.map(([, link]) => link))];
  return {
    statement: law.statement, during: law.during, links: reached, doubts: reached.map(() => 0), even: false, carry: null, inside: null, entry: null,
    seconds: [law.size, law.length, ...frames].flatMap(listFrameSeconds),
    signs: [(second, links): number => read(second, links).excess],
    parts: law.breaks === null ? null : { most: law.breaks, pull: (second, links): number => read(second, links).pull },
    act: (second, links, out): void => {
      const { pull, points, directions } = read(second, links);
      if (pull === 0) return;
      for (const [point, link] of own) {
        const force: readonly number[] = [0, 1, 2].map((axis) => {
          const next: number = point + 1 < points.length ? directions[3 * point + axis] : 0;
          const last: number = point > 0 ? directions[3 * point - 3 + axis] : 0;
          return pull * (next - last);
        });
        addWrench(links[body], link, points[point], force, out);
      }
    },
  };
}
