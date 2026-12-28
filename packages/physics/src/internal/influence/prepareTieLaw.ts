import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { ITieWay } from "./ITieWay";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareFrameLoad } from "./prepareFrameLoad";
import { readTieWay } from "./readTieWay";

/**
 * Prepare a tie as it pulls at the points that lie on one body.
 *
 * The pull is the same in all parts. A point in between is pressed by the change of
 * direction there, so the forces of all points add up to nothing.
 *
 * @param body Place of the body in the request.
 */
export function prepareTieLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  readers: readonly IFrameReader[],
): IInfluenceLaw {
  const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [
    law.a,
    ...law.over,
    law.b,
  ];
  const own: readonly (readonly [point: number, load: IFrameLoad])[] = frames.flatMap(
    (frame, point) => {
      const load: IFrameLoad = prepareFrameLoad(frame, bodies, body);
      return load.links.length > 0 ? [[point, load]] : [];
    },
  );
  const read = (second: number, links: readonly Float64Array[]): ITieWay => readTieWay(
    law,
    readers,
    second,
    links,
  );
  const reached: readonly number[] = [
    ...new Set(own.flatMap(([, load]) => load.links)),
  ];
  return {
    statement: law.statement,
    during: law.during,
    links: reached,
    doubts: reached.map(() => 0),
    even: false,

    inside: null,
    entry: null,
    seconds: [law.size, law.length, ...frames].flatMap((curve) => listFrameSeconds(curve, law.during.start, law.during.end)),
    signs: (second, links): readonly number[] => [read(second, links).excess],
    parts: law.breaks === null
      ? null
      : {
          most: law.breaks,
          pull: (second, links): number => read(second, links).pull,
        },
    act: (second, links, out): void => {
      const { pull, points, shares, directions } = read(second, links);
      if (pull === 0) return;
      for (const [point, load] of own) {
        const force: readonly number[] = [0, 1, 2].map((axis) => {
          const next: number = point + 1 < points.length
            ? directions[3 * point + axis]
            : 0;
          const last: number = point > 0 ? directions[3 * point - 3 + axis] : 0;
          return pull * (next - last);
        });
        load.add(shares[point], links, points[point], force, [0, 0, 0], out);
      }
    },
  };
}
