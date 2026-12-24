import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { IFlightCase } from "./IFlightCase";
import { readPassing } from "./readPassing";
import { writeRoot } from "./writeRoot";

/**
 * Add to what acts on a body the resistance of the solids that it is passing.
 *
 * Each pushes against the speed of the centre of mass through it, at that centre. So the
 * turning goes on, and no moment appears that nobody stated.
 *
 * @param passed Numbers of the solids that it overlaps.
 */
export function slowInfluence(
  { body, outside, solids }: Pick<IFlightCase, "body" | "outside" | "solids">,
  passed: readonly number[],
): AutoMoviePhysicsInfluencePreparing.IReader {
  const own: readonly AutoMoviePhysicsFlight.ISolid[] = passed.map(
    (number) => solids[number],
  );
  return {
    even: false,
    pushes: outside?.pushes ?? [],
    limits: outside?.limits ?? [],
    release: (statement) => slowInfluence({ body, solids, outside: outside && outside.release(statement) }, passed),
    jumps: [...new Set([...(outside?.jumps ?? []), ...own.flatMap((solid) => listFrameSeconds(solid))])].sort((
      a,
      b,
    ) => a - b),
    read: (second, state, out): void => {
      if (outside) outside.read(second, state, out);
      else out.fill(0);
      const centre: Float64Array = writeRoot(body, second, state, -1);
      for (const solid of own) {
        const [u, v, w] = readPassing(solid, second, centre);
        const speed: number = Math.sqrt(u * u + v * v + w * w);
        if (speed === 0) continue;
        const share: number = -solid.resists! / speed;
        const [fx, fy, fz]: [number, number, number] = [share * u, share * v, share * w];
        const [px, py, pz]: [number, number, number] = [centre[0] - state[0], centre[1] - state[1], centre[2] - state[2]];
        for (
          const [axis, value] of
          [fx, fy, fz, py * fz - pz * fy, pz * fx - px * fz, px * fy - py * fx].entries()
        )
          out[axis] += value;
      }
    },
    carried: (second, state, out): void => {
      if (outside) outside.carried(second, state, out);
      else out.fill(0);
    },
    driven: (second, state, out): void => {
      if (outside) outside.driven(second, state, out);
      else out.fill(0);
    },
  };
}
