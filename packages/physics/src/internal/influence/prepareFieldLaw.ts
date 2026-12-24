import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IPull } from "./IPull";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { preparePull } from "./preparePull";
import { reachLink } from "./reachLink";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { turnVector } from "./turnVector";

/**
 * Prepare a field that pulls each link by itself.
 *
 * Its even part pulls at the centre of mass. A centre pulls every part of the volume of the link, so a long
 * body is pulled apart and turned, and the pull stays finite when the centre comes inside. A link without
 * a volume is pulled as a point at its centre of mass.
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
  const pulls: ReadonlyMap<number, IPull> = new Map(
    central === 0
      ? []
      : reached.map(
          (link) => [link, preparePull(own[link].solids, own[link].centre)] as const,
        ),
  );
  const spheres: readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[] = [...pulls].flatMap((
    [link, { solid }],
  ) =>
    (solid ? [] : own[link].solids.map(readSolidSphere).flatMap((sphere) => (sphere ? [[link, ...sphere] as const] : []))));
  return {
    statement, during, links: reached, doubts: reached.map(() => 0), signs: [], carry: null, entry: null, parts: null,
    even: central === 0 && !size && axes.type === "moves" && axes.move.attitude.coefficients.every((
      value,
      at,
    ) => at % 4 === 0 || value === 0)
      && axes.move.attitude.times.length === 2,
    seconds: [size, axes].flatMap(listFrameSeconds),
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
        const depth: number = radius - Math.sqrt((px - frame[0]) ** 2 + (py - frame[1]) ** 2 + (pz - frame[2]) ** 2);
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
        const pull: IPull | undefined = pulls.get(link);
        if (!pull) continue;
        const [at, all]: [number, Float64Array] = [FRAME * link, links[body]];
        const [x, y, z]: readonly number[] = [frame[0] - all[at], frame[1] - all[at + 1], frame[2] - all[at + 2]];
        const { mean, whole } = pull.read(
          all[at + 3] * x + all[at + 6] * y + all[at + 9] * z, all[at + 4] * x + all[at + 7] * y + all[at + 10] * z, all[at + 5] * x + all[at + 8] * y + all[at + 11] * z,
        );
        const force: readonly number[] = [3, 6, 9].map((row) =>
          -share * central * mass * (all[at + row] * mean[0] + all[at + row + 1] * mean[1] + all[at + row + 2] * mean[2]));
        // Every part is pulled to the centre of the field, so the sum has no moment about it.
        addWrench(all, link, whole ? place : frame, force, out);
      }
    },
  };
}
