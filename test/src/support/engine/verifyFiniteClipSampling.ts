import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieEngineSequence as Sequence } from "../../../../packages/engine/src/index";

/** Verify finite interpolation at exact keys and at negative held and looped times. */
export function verifyFiniteClipSampling(): void {
  const extent = Number.MAX_VALUE;
  const track: IAutoMovieTrack = {
    channel: { kind: "node", node: "slider", path: "translation" },
    interpolation: "linear",
    times: [0, 1, 2],
    values: [-extent, extent, 0, extent, -extent, 4, extent, -extent, 4],
  };
  const held = Sequence.prepareSampleClip(clip("held", 2, "none", [track]));
  const loop = Sequence.prepareSampleClip(clip("loop", 2, "repeat", [track]));
  assert.deepEqual(held.sample(0.5)[0]!.value, [0, 0, 2]);
  assert.deepEqual(held.sample(1)[0]!.value, [extent, -extent, 4]);
  assert.deepEqual(loop.sample(-1.5)[0]!.value, [0, 0, 2]);
  assert.deepEqual(held.sample(-1.5)[0]!.value, [-extent, extent, 0]);
}

/** Build the clip fixture shared by the sequence checks. */
export function clip(
  id: string,
  duration: number,
  loop: IAutoMovieClip["loop"],
  tracks: IAutoMovieTrack[],
): IAutoMovieClip {
  return { id, name: null, duration, loop, tracks };
}
