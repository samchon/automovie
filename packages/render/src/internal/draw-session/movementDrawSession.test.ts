import type {
  IAutoMovieCaptureSampling,
  IAutoMovieDrawMovementCall,
  IAutoMovieDrawMovementResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import type { IMovingFrameChoice } from "../capture-host/IMovingFrameChoice";
import { chooseMovingFrame } from "../capture-host/chooseMovingFrame";
import { chooseMovingFrames } from "../capture-host/chooseMovingFrames";
import type { IDrawSession } from "./IDrawSession";
import { movementDrawSession } from "./movementDrawSession";

/** A minute that stands still but for a blow of 80 ms from its 30th second. */
function picture(frame: number): AutoMovieRenderCapture.IPicturePoints {
  const part: number = Math.min(5, Math.max(0, frame - 1800)) / 5;
  return new Map([["fist", [[0.3 * part, 0]]]]);
}

/** A page that answers each stretch from the pictures above. */
function answer(call: IAutoMovieDrawMovementCall): IAutoMovieDrawMovementResult {
  const choice: IMovingFrameChoice = {
    chosen: call.chosen,
    from: picture(call.chosen),
    previous: picture(call.frames[0] - 1),
    largestStep: 0,
  };
  const frames: number[] = [];
  for (let frame: number = call.frames[0]; frame <= call.frames[1]; ++frame) {
    const chosen: number | null = chooseMovingFrame(
      choice, call, frame, picture(frame),
    );
    if (chosen !== null) frames.push(chosen);
  }
  return { frames };
}

const session: IDrawSession = {
  timeout: 1000,
  answered: Promise.resolve(),
  observe: undefined,
  subject: { durationSeconds: 60, fps: 60, width: 160, height: 90 },
  page: {
    evaluate: async (
      _task: unknown,
      arg: { call: IAutoMovieDrawMovementCall },
    ): Promise<IAutoMovieDrawMovementResult> => answer(arg.call),
  },
} as unknown as IDrawSession;

test("asks for a film in stretches and chooses the frames of one whole choice", async (): Promise<void> => {
  const chosen: IAutoMovieCaptureSampling = await movementDrawSession(
    session, { kind: "movement", from: 0, to: null, share: 0.02 }, "movement",
  );
  assert.equal(chosen.kind, "at");
  const frames: number[] =
    chosen.kind === "at"
      ? chosen.seconds.map((second: number): number => Math.round(second * 60))
      : [];
  assert.deepEqual(
    frames,
    chooseMovingFrames({ first: 0, last: 3599, stride: 120, share: 0.02, picture }).frames,
  );
  // The blow is shown in every frame it has.
  assert.deepEqual(
    frames.filter((frame: number): boolean => frame > 1799 && frame < 1806),
    [1800, 1801, 1802, 1803, 1804, 1805],
  );
});

test("leaves a range outside the subject to the plan", async (): Promise<void> => {
  const outside: IAutoMovieCaptureSampling = await movementDrawSession(
    session, { kind: "movement", from: 0, to: 61, share: 0.02 }, "movement",
  );
  assert.equal(outside.kind, "movement");
});
