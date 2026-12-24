import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { readAcceleration } from "./readAcceleration";
import { readPoint } from "./readPoint";
import { readSolidSphere } from "./readSolidSphere";

/**
 * Prepare a field that pulls each link at its own centre of mass.
 *
 * So a long body in a field that falls with the distance is pulled apart and turned.
 *
 * @param masses The mass of each link, kilograms.
 */
export function prepareFieldLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  body: number,
  { links: own }: AutoMoviePhysicsInfluencePreparing.IBody,
  masses: readonly number[],
  readAxes: IFrameReader,
): IInfluenceLaw {
  const { statement, during, size, central, in: axes } = law;
  const frame: Float64Array = new Float64Array(FRAME);
  const spheres: readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[] = central === 0 ? []
    : own.flatMap(({ solids }, link) => solids.map(readSolidSphere).flatMap((sphere) => (sphere ? [[link, ...sphere] as const] : [])));
  return {
    statement, during, links: [...own.keys()], doubts: own.map(() => 0), signs: [], carry: null, entry: null, parts: null,
    even: central === 0 && !size && axes.type === "moves" && axes.move.attitude.coefficients.every((value, at) => at % 4 === 0 || value === 0)
      && axes.move.attitude.times.length === 2,
    seconds: [size, axes].flatMap(listFrameSeconds),
    fault: central === 0 ? null : (second, links): number => {
      readAxes(second, links, frame);
      const inside = spheres.find(([link, x, y, z, radius]) => {
        const [px, py, pz] = readPoint(links[body], FRAME * link, { x, y, z });
        return (px - frame[0]) ** 2 + (py - frame[1]) ** 2 + (pz - frame[2]) ** 2 < radius * radius;
      });
      return inside ? inside[0] : -1;
    },
    act: (second, links, out): void => {
      readAxes(second, links, frame);
      for (const [link, { centre }] of own.entries()) {
        const place: [number, number, number] = readPoint(links[body], FRAME * link, centre);
        const [x, y, z] = readAcceleration(law, second, frame, place);
        const mass: number = masses[link];
        addWrench(links[body], link, place, [mass * x, mass * y, mass * z], out);
      }
    },
  };
}
