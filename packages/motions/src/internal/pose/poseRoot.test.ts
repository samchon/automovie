import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { readAuthoredHumanPhases } from "../phase-clock/readAuthoredHumanPhases";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { preparePoseRoot as poseRoot } from "../motion-compiler/composition/preparePoseRoot";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

async function travel(
  velocity: IAutoMovieVector3 | undefined,
): Promise<(t: number) => IAutoMovieVector3> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const part = requireMotionValue(
    poseRoot(context, {
      phases: readAuthoredHumanPhases(motionClock(1, []), {
        aliases: [],
        silent: [],
        uses: [],
      }),
      frame: "world",
      keys: [
        {
          time: "start",
          root: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
          ...(velocity === undefined ? {} : { velocity }),
        },
        { time: "end", root: { position: { x: 0, y: 1, z: 1 }, rotation: IDENTITY } },
      ],
    }),
  );
  const roots: readonly IAutoMovieMotionHumanPreparedTrack[] = part.tracks.filter(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean => track.type === "root",
  );
  assert.equal(roots.length, 1);
  assert.equal(
    part.tracks.some((track: IAutoMovieMotionHumanPreparedTrack): boolean => track.type === "joint"),
    false,
  );
  return prepareReadPreparedVector((roots[0] as IAutoMovieMotionHumanPreparedRoot).position);
}

test("keys only the root through its declared keys and leaves with a declared velocity", async () => {
  const rest: (t: number) => IAutoMovieVector3 = await travel(undefined);
  const pushed: (t: number) => IAutoMovieVector3 = await travel({ x: 0, y: 0, z: 3 });
  for (const read of [rest, pushed]) {
    assert.ok(Math.abs(read(0).z) < 1e-9);
    assert.ok(Math.abs(read(1).z - 1) < 1e-9);
    assert.ok(Math.abs(read(1).y - 1) < 1e-9);
  }
  // A body pushed off at three metres a second is ahead of one leaving rest.
  const step: number = 0.01;
  assert.ok(Math.abs(pushed(step).z / step - 3) < 0.2);
  assert.ok(rest(step).z < pushed(step).z);
});
