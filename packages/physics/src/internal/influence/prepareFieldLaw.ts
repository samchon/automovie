import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { measureSolids } from "./measureSolids";
import { reachLink } from "./reachLink";
import { readAcceleration } from "./readAcceleration";
import { readPoint } from "./readPoint";
import { readSolidSphere } from "./readSolidSphere";

/**
 * Prepare a field that pulls each link at its own centre of mass.
 *
 * So a long body in a field that falls with the distance is pulled apart and turned. When the
 * centre of the field comes inside a link, the link counts as an even ball of its volume.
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
  const { statement, during, size, central, in: axes } = law;
  const frame: Float64Array = new Float64Array(FRAME);
  const reached: readonly number[] = [...own.keys()].filter((link) => reachLink(law, number, link)?.length !== 0);
  const spheres: readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[] = central === 0 ? []
    : reached.flatMap((link) => own[link].solids.map(readSolidSphere).flatMap((sphere) => (sphere ? [[link, ...sphere] as const] : [])));
  const radii: readonly number[] = own.map(({ solids }) => (central === 0 ? 0 : Math3.pow((3 * Math.max(0, measureSolids(solids))) / (4 * Math.PI), 1 / 3)));
  return {
    statement, during, links: reached, doubts: reached.map(() => 0), signs: [], carry: null, entry: null, parts: null,
    even: central === 0 && !size && axes.type === "moves" && axes.move.attitude.coefficients.every((value, at) => at % 4 === 0 || value === 0)
      && axes.move.attitude.times.length === 2,
    seconds: [size, axes].flatMap(listFrameSeconds),
    inside: spheres.length === 0 ? null : (second, links): readonly [link: number, depth: number] => {
      readAxes(second, links, frame);
      return spheres.reduce<readonly [link: number, depth: number]>((deepest, [link, x, y, z, radius]) => {
        const [px, py, pz] = readPoint(links[body], FRAME * link, { x, y, z });
        const depth: number = radius - Math.sqrt((px - frame[0]) ** 2 + (py - frame[1]) ** 2 + (pz - frame[2]) ** 2);
        return depth > deepest[1] ? [link, depth] : deepest;
      }, [-1, -Infinity]);
    },
    act: (second, links, out): void => {
      readAxes(second, links, frame);
      for (const link of reached) {
        const place: [number, number, number] = readPoint(links[body], FRAME * link, own[link].centre);
        const [x, y, z] = readAcceleration(law, second, frame, place, radii[link]);
        const mass: number = masses[link];
        addWrench(links[body], link, place, [mass * x, mass * y, mass * z], out);
      }
    },
  };
}
