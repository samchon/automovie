import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSample } from "./ILooseSample";

/** Share of the tolerance by which the stored cubics may miss the states between them. */
const SHARE: number = 1 / 10;

/** Seconds by which two frames of one length differ through rounding. */
const SAME: number = 1 / 1_073_741_824;

/**
 * Store the states of each cord, as few as the cubics between them allow.
 *
 * The steps of a frame differ from those of the next one, and a block has one step. So the
 * frames of one length make a block, and the block takes the longest step whose cubics stay
 * near every state that was computed. With the finest step of its frames they pass through
 * all of them but those of an impact, and near these.
 *
 * @returns For each cord its blocks in order of time.
 */
export function storeStates({ cords, distance, links }: ILooseCase, spans: readonly (readonly ILooseFrame[])[]): readonly (readonly IAutoMovieStagedLoose[])[] {
  const blocks: ILooseFrame[][] = [];
  for (const frames of spans)
    for (const [index, frame] of frames.entries()) {
      const before: ILooseFrame | undefined = frames[index - 1];
      if (before && Math.abs(before.end - before.start - frame.end + frame.start) <= SAME) blocks[blocks.length - 1].push(frame);
      else blocks.push([frame]);
    }
  return cords.map(({ part, first, count }) => blocks.map((frames): IAutoMovieStagedLoose => {
    const most: number = Math.max(...frames.map((frame) => frame.count));
    let parts: number = 1;
    let error: number = 0;
    for (; parts <= most; parts *= 2) {
      error = 0;
      for (const frame of frames) error = Math.max(error, measureMiss(frame, parts, first, count));
      if (error <= SHARE * distance || parts === most) break;
    }
    const [start, end]: [number, number] = [frames[0].start, frames[frames.length - 1].end];
    const states: number = frames.length * parts + 1;
    const places: Float32Array = new Float32Array(3 * count * states);
    const speeds: Float32Array = new Float32Array(3 * count * states);
    for (let state: number = 0; state < states; ++state) {
      const frame: ILooseFrame = frames[Math.min(frames.length - 1, Math.floor(state / parts))];
      const second: number = state === states - 1 ? frame.end : frame.start + ((frame.end - frame.start) * (state % parts)) / parts;
      const read: (at: number) => readonly [number, number] = readFrame(frame, second);
      for (let k: number = 0; k < 3 * count; ++k) {
        const [place, speed] = read(3 * first + k);
        places[3 * count * state + k] = place;
        speeds[3 * count * state + k] = speed;
      }
    }
    return {
      part: part.loose!, interval: { start, end }, step: (end - start) / (states - 1), points: count, link: -1, places, speeds, error,
      depth: links ? Math.max(...frames.map(({ depth }) => depth)) : null,
    };
  }));
}

/** Read numbers and their rates at a second of a frame, on the cubics through its states. */
function readFrame({ states }: ILooseFrame, second: number): (at: number) => readonly [number, number] {
  let piece: number = 0;
  // An impact leaves two states of one second, and nothing lies between them.
  for (let k: number = 0; k + 1 < states.length; ++k) if (states[k + 1].second > states[k].second && states[k].second <= second + SAME) piece = k;
  const [from, to]: readonly ILooseSample[] = [states[piece], states[piece + 1]];
  const length: number = to.second - from.second;
  const u: number = Math.min(1, Math.max(0, (second - from.second) / length));
  // At a computed second the stored numbers are those that were computed.
  if (u <= SAME) return (at) => [from.places[at], from.speeds[at]];
  if (u >= 1 - SAME) return (at) => [to.places[at], to.speeds[at]];
  return (at) => readCubic(from.places[at], from.speeds[at], to.places[at], to.speeds[at], length, u);
}

/** Read the cubic through two places with two speeds at a share of its length. */
function readCubic(a: number, v: number, b: number, w: number, length: number, u: number): readonly [number, number] {
  const [rise, turn]: [number, number] = [b - a, length * (v + w)];
  const [square, cube]: [number, number] = [3 * rise - length * (2 * v + w), turn - 2 * rise];
  return [a + u * (length * v + u * (square + u * cube)), (length * v + u * (2 * square + 3 * u * cube)) / length];
}

/** Find how far the computed states of a frame lie off the cubics through a few of them. */
function measureMiss(frame: ILooseFrame, parts: number, first: number, count: number): number {
  const { start, end, states } = frame;
  const length: number = (end - start) / parts;
  const knots = Array.from({ length: parts + 1 }, (_, part) => readFrame(frame, part === parts ? end : start + part * length));
  let most: number = 0;
  for (const { second, places } of states) {
    const part: number = Math.min(parts - 1, Math.max(0, Math.floor((second - start) / length + SAME)));
    const u: number = (second - start) / length - part;
    if (Math.abs(u) <= SAME || Math.abs(1 - u) <= SAME) continue;
    for (let point: number = first; point < first + count; ++point) {
      let square: number = 0;
      for (let k: number = 3 * point; k < 3 * point + 3; ++k) {
        const [a, v] = knots[part](k);
        const [b, w] = knots[part + 1](k);
        square += (readCubic(a, v, b, w, length, u)[0] - places[k]) ** 2;
      }
      most = Math.max(most, Math.sqrt(square));
    }
  }
  return most;
}
