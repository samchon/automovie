import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IPreparedInfluence } from "./IPreparedInfluence";
import type { IPreparedPush } from "./IPreparedPush";
import { listJumps } from "./listJumps";
import { readBodyFrames } from "./readBodyFrames";
import { readSize } from "./readSize";
import { turnVector } from "./turnVector";
import { writeRootFrame } from "./writeRootFrame";

/** Turn prepared influences on one body into functions of the state of its root. */
export function createReader(
  body: AutoMoviePhysicsInfluencePreparing.IBody,
  laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[],
  interval: IAutoMovieMotionInterval,
  influences: readonly IPreparedInfluence[],
  pushes: readonly IPreparedPush[],
): AutoMoviePhysicsInfluencePreparing.IReader {
  const { start, end } = interval;
  const jumps: readonly number[] = [...new Set([
    ...pushes.map(({ law }) => law.during.start),
    ...[
      ...influences.flatMap(({ source, law: { during }, present }) => {
        const law: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source];
        const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = law.type === "tie" ? [law.a, ...law.over, law.b]
          : law.type === "fluid" ? [law.surface] : law.type === "field" ? [law.in] : [law.at, law.in];
        return [...(present ?? [during]).flatMap((own) => [own.start, own.end]), ...[law.size, law.type === "tie" ? law.length : null, ...frames].flatMap(listJumps)];
      }),
      ...(influences.some(({ law }) => law.carry) ? body.links.flatMap((
        { moves },
      ) => listJumps(moves)) : []),
    ].filter((second) => second > start && second < end),
  ])].sort((a, b) => a - b);

  const root: Float64Array = new Float64Array(FRAME);
  const frames: readonly Float64Array[] = [
    new Float64Array(FRAME * body.links.length),
  ];
  const acts = (
    { law: { during }, present }: IPreparedInfluence,
    second: number,
  ): boolean =>
    (present ?? [during]).some(
      ({ start: from, end: to }) => second >= from && (second < to || second === to && to >= end),
    );
  const place = (second: number, state: Float64Array): void => {
    writeRootFrame(state, root, 0);
    readBodyFrames(body, second, root, frames[0]);
  };
  const each = (
    second: number,
    state: Float64Array,
    visit: (law: IInfluenceLaw) => void,
  ): void => {
    place(second, state);
    for (const influence of influences)
      if (acts(influence, second)) visit(influence.law);
  };
  const limit = (
    influence: IPreparedInfluence,
    type: AutoMoviePhysicsInfluencePreparing.ILimit["type"],
    read: (second: number, links: readonly Float64Array[]) => number,
  ): AutoMoviePhysicsInfluencePreparing.ILimit => ({
    statement: influence.law.statement,
    type,
    over: (second, state): number => {
      if (!acts(influence, second)) return -Infinity;
      place(second, state);
      return read(second, frames);
    },
  });
  /** Add what the links receive about their own origins, about that of the root. */
  const gather = (wrench: Float64Array, out: Float64Array): void => {
    for (let link: number = 0; link < body.links.length; ++link) {
      const [x, y, z]: [number, number, number] = [0, 1, 2].map(
        (axis) => frames[0][FRAME * link + axis] - root[axis],
      ) as [number, number, number];
      const at: number = 6 * link;
      const [fx, fy, fz]: [number, number, number] = [
        wrench[at],
        wrench[at + 1],
        wrench[at + 2],
      ];
      out[0] += fx;
      out[1] += fy;
      out[2] += fz;
      out[3] += wrench[at + 3] + y * fz - z * fy;
      out[4] += wrench[at + 4] + z * fx - x * fz;
      out[5] += wrench[at + 5] + x * fy - y * fx;
    }
  };
  return {
    jumps,
    pushes: pushes.map(
      (
        { load, law: { statement, during: { start: at }, size, impulse, moment }, place: readPlace, axes: readAxes },
      ): AutoMoviePhysicsInfluencePreparing.IPush => ({
        second: at,
        statement,
        read: (state, out): void => {
          place(at, state);
          const [point, axes]: [Float64Array, Float64Array] = [
            new Float64Array(FRAME),
            new Float64Array(FRAME),
          ];
          readPlace(at, frames, point);
          readAxes(at, frames, axes);
          const share: number = readSize(size, at);
          const wrench: Float64Array = new Float64Array(6 * body.links.length);
          load.add(
            at,
            frames,
            point,
            turnVector(axes, impulse, share),
            moment ? turnVector(axes, moment, share) : [0, 0, 0],
            wrench,
          );
          out.fill(0, 0, 6);
          gather(wrench, out);
        },
      }),
    ),
    even: influences.every(({ law }) => law.even),
    limits: influences.flatMap((influence) => {
      const { parts, inside } = influence.law;
      return [
        ...(parts ? [limit(influence, "parts", (second, links) => parts.pull(second, links) - parts.most)] : []),
        ...(inside ? [limit(influence, "inside", (second, links) => inside(second, links)[1])] : []),
      ];
    }),
    release: (statement) =>
      createReader(
        body,
        laws,
        interval,
        influences.filter(({ law }) => law.statement !== statement),
        pushes.filter(({ law }) => law.statement !== statement),
      ),
    read: (second, state, out): void => {
      out.fill(0, 0, 6);
      const wrench: Float64Array = new Float64Array(6 * body.links.length);
      each(second, state, (law) => {
        law.act(second, frames, wrench);
        law.carry?.(second, frames, root, null, null, out);
      });
      gather(wrench, out);
    },
    carried: (second, state, out): void => {
      out.fill(0, 0, 36);
      each(second, state, (law) =>
        law.carry?.(second, frames, root, out, null, null),
      );
    },
    driven: (second, state, out): void => {
      out.fill(0, 0, 6);
      each(second, state, (law) =>
        law.carry?.(second, frames, root, null, out, null),
      );
    },
  };
}
