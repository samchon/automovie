import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameShares } from "./IFrameShares";
import type { IPreparedInfluence } from "./IPreparedInfluence";
import type { IPreparedPush } from "./IPreparedPush";
import { listJumps } from "./listJumps";
import { readBodyFrames } from "./readBodyFrames";
import { readSize } from "./readSize";
import { turnVector } from "./turnVector";
import { writeRootFrame } from "./writeRootFrame";

interface IReaderScratch {
  readonly root: Float64Array;
  readonly frames: readonly Float64Array[];
  readonly readWrench: Float64Array;
  readonly previous: Float64Array;
  placed: number;
  point: Float64Array | null;
  axes: Float64Array | null;
}

/** Turn prepared influences on one body into functions of the state of its root. */
export function createReader(
  body: AutoMoviePhysicsInfluencePreparing.IBody,
  laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[],
  interval: IAutoMovieMotionInterval,
  influences: readonly IPreparedInfluence[],
  pushes: readonly IPreparedPush[],
  sample: { epoch: number },
): AutoMoviePhysicsInfluencePreparing.IReader {
  const { start, end } = interval;
  const influenceJumps: readonly (readonly number[])[] = influences.map(({ source, law: { during }, edges }) => {
    const law: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source]!;
    const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = law.type === "tie" ? [law.a, ...law.over, law.b]
      : law.type === "fluid" ? [law.surface] : law.type === "field" ? [law.in] : [law.at, law.in];
    return [
      during.start,
      during.end,
      ...edges,
      ...[
        law.size,
        law.type === "tie"
          ? law.length
          : law.type === "fluid"
            ? (law.level ?? null)
            : null,
        ...frames,
      ].flatMap((curve) => listJumps(curve, start, end)),
    ].filter((second) => second > start && second < end);
  });
  const scratch: IReaderScratch = {
    root: new Float64Array(FRAME),
    frames: [new Float64Array(FRAME * body.links.length)],
    readWrench: new Float64Array(6 * body.links.length),
    previous: new Float64Array(13),
    placed: NaN,
    point: pushes.length ? new Float64Array(FRAME) : null,
    axes: pushes.length ? new Float64Array(FRAME) : null,
  };
  return buildReader(body, interval, influences, influenceJumps, pushes, sample, scratch);
}

function buildReader(
  body: AutoMoviePhysicsInfluencePreparing.IBody,
  interval: IAutoMovieMotionInterval,
  influences: readonly IPreparedInfluence[],
  influenceJumps: readonly (readonly number[])[],
  pushes: readonly IPreparedPush[],
  sample: { epoch: number },
  scratch: IReaderScratch,
): AutoMoviePhysicsInfluencePreparing.IReader {
  const { end } = interval;
  const jumpSet: Set<number> = new Set();
  for (let i: number = 0; i < pushes.length; ++i)
    jumpSet.add(pushes[i]!.law.during.start);
  for (let i: number = 0; i < influenceJumps.length; ++i) {
    const list = influenceJumps[i]!;
    for (let j: number = 0; j < list.length; ++j) jumpSet.add(list[j]!);
  }
  const jumps: readonly number[] = [...jumpSet].sort((a, b) => a - b);

  const { root, frames, readWrench, previous } = scratch;
  if (pushes.length > 0 && scratch.point === null) {
    scratch.point = new Float64Array(FRAME);
    scratch.axes = new Float64Array(FRAME);
  }
  const point = scratch.point;
  const axes = scratch.axes;
  const acts = (
    { law: { during: { start: from, end: to } } }: IPreparedInfluence,
    second: number,
  ): boolean =>
    second >= from && (second < to || (second === to && to >= end));
  // The integrator edits its state buffer in place. Compare the thirteen
  // physical coordinates, including both velocities, before reusing frames.
  const place = (second: number, state: Float64Array): void => {
    let same: boolean = scratch.placed === second;
    for (let k: number = 0; k < previous.length; ++k) {
      if (!Object.is(previous[k], state[k])) same = false;
      previous[k] = state[k];
    }
    if (same) return;
    scratch.placed = second;
    writeRootFrame(state, root, 0);
    readBodyFrames(body, second, root, frames[0]);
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
      ++sample.epoch;
      place(second, state);
      return read(second, frames);
    },
  });
  /** Add what the links receive about their own origins, about that of the root. */
  const gather = (wrench: Float64Array, out: Float64Array): void => {
    for (let link: number = 0; link < body.links.length; ++link) {
      const offset: number = FRAME * link;
      const x: number = frames[0][offset] - root[0];
      const y: number = frames[0][offset + 1] - root[1];
      const z: number = frames[0][offset + 2] - root[2];
      const at: number = 6 * link;
      const fx: number = wrench[at];
      const fy: number = wrench[at + 1];
      const fz: number = wrench[at + 2];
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
          ++sample.epoch;
          place(at, state);
          const shares: IFrameShares | null = readPlace(at, frames, point!.fill(0));
          readAxes(at, frames, axes!.fill(0));
          const share: number = readSize(size, at);
          const wrench: Float64Array = readWrench.fill(0);
          load.add(
            shares,
            frames,
            point!,
            turnVector(axes!, impulse, share),
            moment ? turnVector(axes!, moment, share) : [0, 0, 0],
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
    release: (statement) => {
      const nextInfluences: IPreparedInfluence[] = [];
      const nextJumps: (readonly number[])[] = [];
      for (let i: number = 0; i < influences.length; ++i) {
        if (influences[i]!.law.statement !== statement) {
          nextInfluences.push(influences[i]!);
          nextJumps.push(influenceJumps[i]!);
        }
      }
      return buildReader(
        body,
        interval,
        nextInfluences,
        nextJumps,
        pushes.filter(({ law }) => law.statement !== statement),
        sample,
        scratch,
      );
    },
    read: (second, state, out): void => {
      out.fill(0, 0, 6);
      let first: number = -1;
      for (let i: number = 0; i < influences.length; ++i) {
        if (acts(influences[i]!, second)) {
          first = i;
          break;
        }
      }
      if (first < 0) return;
      ++sample.epoch;
      place(second, state);
      readWrench.fill(0);
      for (let i: number = first; i < influences.length; ++i) {
        const influence: IPreparedInfluence = influences[i]!;
        if (acts(influence, second)) influence.law.act(second, frames, readWrench);
      }
      gather(readWrench, out);
    },
  };
}
