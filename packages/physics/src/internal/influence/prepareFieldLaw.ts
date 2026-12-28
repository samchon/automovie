import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareFlowSolid } from "./prepareFlowSolid";
import { reachLink } from "./reachLink";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { turnVector } from "./turnVector";

/**
 * Prepare a field that pulls each link by itself.
 *
 * It pulls at the centre of mass, so a body of several links is pulled apart and turned by a centre. Nearer
 * to it than the ball that has the volume of the link, the pull falls evenly to 0, as it does within a ball.
 *
 * @param masses The mass of each link, kilograms.
 */
export function prepareFieldLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  body: number,
  { body: number, links: own }: AutoMoviePhysicsInfluencePreparing.IBody,
  masses: readonly number[],
  readAxes: IFrameReader,
): IInfluenceLaw {
  const { statement, during, size, even, central, in: axes } = law;
  const frame: Float64Array = new Float64Array(FRAME);
  const reached: readonly number[] = [...own.keys()].filter(
    (link) => reachLink(law, number, link)?.length !== 0,
  );
  /** The radius of the ball with the volume of each link that a centre pulls. */
  const balls: ReadonlyMap<number, number> = new Map(
    central === 0
      ? []
      : reached.map((link) => {
          const volume: number = own[link].solids.reduce(
            (sum, solid) => sum + (prepareFlowSolid(solid, link)?.volume ?? 0),
            0,
          );
          return [link, Math3.pow((3 * volume) / (4 * Math.PI), 1 / 3)] as const;
        }),
  );
  const borders: readonly (readonly [link: number, radius: number])[] = [...balls].filter(
    ([, radius]) => radius > 0,
  );
  const spheres: readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[] = [...balls].flatMap((
    [link, ball],
  ) =>
    (ball > 0 ? [] : own[link].solids.map(readSolidSphere).flatMap((sphere) => (sphere ? [[link, ...sphere] as const] : []))));
  return {
    statement, during, links: reached, doubts: reached.map(() => 0), entry: null, parts: null,
    // The linear interior and inverse-square exterior meet with different
    // derivatives. End the cubic there on both entry and exit.
    signs: borders.length === 0 ? null : (second, links, sign): readonly number[] => {
      readAxes(second, links, frame);
      return (sign === undefined ? borders : [borders[sign]]).map(([link, radius]) => {
        const [x, y, z] = readPoint(links[body], FRAME * link, own[link].centre);
        return Math3.hypot(x - frame[0], y - frame[1], z - frame[2]) - radius;
      });
    },
    even: central === 0 && !size && axes.type === "moves" && axes.move.attitude.coefficients.every((
      value,
      at,
    ) => at % 4 === 0 || value === 0)
      && axes.move.attitude.times.length === 2,
    seconds: [size, axes].flatMap((curve) => listFrameSeconds(curve, during.start, during.end)),
    inside: spheres.length === 0 ? null : (
      second,
      links,
    ): readonly [link: number, depth: number] => {
      readAxes(second, links, frame);
      return spheres.reduce<readonly [link: number, depth: number]>((
        deepest,
        [link, x, y, z, radius],
      ) => {
        const [px, py, pz] = readPoint(links[body], FRAME * link, { x, y, z });
        const dx: number = px - frame[0];
        const dy: number = py - frame[1];
        const dz: number = pz - frame[2];
        const depth: number = radius - Math.sqrt(dx * dx + dy * dy + dz * dz);
        return depth > deepest[1] ? [link, depth] : deepest;
      }, [-1, -Infinity]);
    },
    act: (second, links, out): void => {
      readAxes(second, links, frame);
      const share: number = readSize(size, second);
      for (const link of reached) {
        const place: [number, number, number] = readPoint(links[body], FRAME * link, own[link].centre);
        const mass: number = masses[link];
        if (even)
          addWrench(links[body], link, place, turnVector(frame, even, share * mass), out);
        const ball: number | undefined = balls.get(link);
        if (ball === undefined) continue;
        const way: readonly number[] = place.map((one, axis) => one - frame[axis]);
        const far: number = Math.max(
          ball,
          Math.sqrt(way[0] * way[0] + way[1] * way[1] + way[2] * way[2]),
        );
        // The centre itself has no direction and gives nothing.
        if (far === 0) continue;
        const pull: number = (-share * central * mass) / (far * far * far);
        addWrench(links[body], link, place, way.map((one) => pull * one), out);
      }
    },
  };
}
