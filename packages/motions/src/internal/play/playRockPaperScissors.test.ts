import type { IAutoMovieMotionError, IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPlay } from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

test("a free hand checks both beat lengths, an occupied hand checks neither", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const reads: string[] = [];
  const params: AutoMovieMotionHumanPlay.IRockPaperScissors = {
    side: "right",
    sign: "paper",
    flexion: 75,
    pump: 15,
    get beat(): number {
      reads.push("beat");
      return 0;
    },
    get hold(): number {
      reads.push("hold");
      return -1;
    },
  };
  const play: typeof AutoMovieMotionHumanPlay.rockPaperScissors = AutoMovieMotionHumanPlay.rockPaperScissors;
  const occupied: ReturnType<typeof play> = play(motionActionContext(body, params, { holds: { right: "cup" } }));
  assert.ok(!occupied.success);
  assert.deepEqual(occupied.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["side"]);
  assert.deepEqual(reads, []);
  const free: ReturnType<typeof play> = play(motionActionContext(body, params));
  assert.ok(!free.success);
  assert.equal(free.value, null);
  assert.deepEqual(free.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["beat", "hold"]);
  assert.deepEqual(reads, ["beat", "hold"]);
});
