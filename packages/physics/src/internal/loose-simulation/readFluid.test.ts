import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "../influence/FRAME";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseLaw } from "./ILooseLaw";
import { readFluid } from "./readFluid";

/** A frame that stands at a height. */
function frameAt(y: number): Float64Array {
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame({ position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, frame, 0);
  return frame;
}
function read(flow: IAutoMovieVector3, wave: ILooseLaw["wave"], frame: Float64Array): readonly number[] {
  const law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
    type: "fluid", statement: 0, during: { start: 0, end: 1 }, size: null, on: [0], bounded: true, density: 1000, viscosity: 0.001, flow,
    surface: { type: "link", body: 1, link: 0, at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  };
  return readFluid(
    { law, matters: [0], vary: null, wave, frame: { points: [], weights: [], mover: 0, rigid: -1, shift: -1, own: null, index: -1 } },
    law, frame, 0, [0, 0, 0],
  );
}

test("a stream adds to the speed of what carries it and to that of its waves", (): void => {
  const carried: Float64Array = frameAt(1);
  carried[12] = 0.5;
  assert.deepEqual([...read({ x: 2, y: 0, z: 0 }, null, carried)], [2.5, 0, 0]);
  const rises = read({ x: 2, y: 0, z: 0 }, (_second, _place, frame) => {
    frame[13] += 0.25;
  }, carried);
  assert.deepEqual([...rises], [2.5, 0.25, 0]);
  assert.equal(carried[13], 0, "the frame that carries it stays");
});
