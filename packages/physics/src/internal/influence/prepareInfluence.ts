import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { listJumps } from "./listJumps";
import { prepareInfluences } from "./prepareInfluences";
import { readBodyFrames } from "./readBodyFrames";
import { writeRootFrame } from "./writeRootFrame";

/** Prepare what acts on one body as functions of its state. */
export function prepareInfluence(
  { body, laws, gravity, interval }: AutoMoviePhysicsInfluencePreparing.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsInfluencePreparing.IReader> {
  const prepared = prepareInfluences("AutoMoviePhysicsInfluencePreparing.prepare", { bodies: [body], laws, gravity, interval });
  if (!prepared.success) return prepared;
  const { influences, pushes } = prepared.value;
  const { start, end } = interval;

  const inside = (second: number): boolean => second > start && second < end;
  const jumps: readonly number[] = [...new Set([
    ...pushes.map(({ law }) => law.during.start),
    ...[
      ...influences.flatMap(({ source, law: { during } }) => {
        const law: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source];
        const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = law.type === "tie" ? [law.a, ...law.over, law.b]
          : law.type === "fluid" ? [law.surface] : law.type === "field" ? [law.in] : [law.at, law.in];
        return [during.start, during.end, ...[law.size, law.type === "tie" ? law.length : null, ...frames].flatMap(listJumps)];
      }),
      ...(influences.some(({ law }) => law.carry) ? body.links.flatMap(({ moves }) => listJumps(moves)) : []),
    ].filter(inside),
  ])].sort((a, b) => a - b);

  const root: Float64Array = new Float64Array(FRAME);
  const frames: readonly Float64Array[] = [new Float64Array(FRAME * body.links.length)];
  const each = (second: number, state: Float64Array, visit: (law: IInfluenceLaw) => void): void => {
    writeRootFrame(state, root, 0);
    readBodyFrames(body, second, root, frames[0]);
    for (const { law } of influences) {
      const { start: from, end: to } = law.during;
      if (second >= from && (second < to || second === to && to >= end)) visit(law);
    }
  };
  return {
    success: true,
    value: {
      jumps,
      even: influences.every(({ law }) => law.even),
      read: (second, state, out): void => {
        out.fill(0, 0, 6);
        const wrench: Float64Array = new Float64Array(6 * body.links.length);
        each(second, state, (law) => {
          law.act(second, frames, wrench);
          law.carry?.(second, frames, root, null, null, out);
        });
        for (let link: number = 0; link < body.links.length; ++link) {
          const [x, y, z]: [number, number, number] = [0, 1, 2].map((axis) => frames[0][FRAME * link + axis] - root[axis]) as [number, number, number];
          const at: number = 6 * link;
          const [fx, fy, fz]: [number, number, number] = [wrench[at], wrench[at + 1], wrench[at + 2]];
          out[0] += fx;
          out[1] += fy;
          out[2] += fz;
          out[3] += wrench[at + 3] + y * fz - z * fy;
          out[4] += wrench[at + 4] + z * fx - x * fz;
          out[5] += wrench[at + 5] + x * fy - y * fx;
        }
      },
      carried: (second, state, out): void => {
        out.fill(0, 0, 36);
        each(second, state, (law) => law.carry?.(second, frames, root, out, null, null));
      },
      driven: (second, state, out): void => {
        out.fill(0, 0, 6);
        each(second, state, (law) => law.carry?.(second, frames, root, null, out, null));
      },
    },
  };
}
