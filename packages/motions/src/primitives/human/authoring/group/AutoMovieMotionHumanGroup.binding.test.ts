import type { IAutoMovieMotionHumanCueTrack, IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { movementModel } from "../../../../internal/test/motions/entity/playMovement";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../../internal/test/motions/movementRig";
import { placedRig } from "../../../../internal/test/motions/placedRig";
import { AutoMovieMotionHumanGroup } from "./AutoMovieMotionHumanGroup";

function standPerformance(
  subjects: readonly string[],
  entries: Readonly<Record<string, readonly IAutoMovieMotionHumanCueTrack[]>>,
): IAutoMoviePerformanceReader {
  const cues: Record<
    string,
    IAutoMovieMotionHumanCueTrack
  > = {};
  for (const [name, tracks] of Object.entries(entries))
    tracks.forEach((track, index) => {
      cues[`${name}.${index}`] = track;
    });
  const compiler = motionSession();
  const model = movementModel(movementRig.on("root", {}));
  const submitted = compiler.replace([model.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const location = { file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.binding.test.ts", line: 26, column: 18 };
  const result = compiler.motion.author.prepare({
    type: "performance", id: "standing-ensemble", location, cues,
    performers: subjects.map((id, x) => placedRig(location, id, model, 5, {
      position: { x, y: 0, z: 0 }, rotation: movementRig.ORIGIN.rotation,
    })),
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cueTime(
  performance: IAutoMoviePerformanceReader,
  track: string,
  event: string,
  index: number,
): number {
  const cue = performance.cues.find((row) =>
    row.track === track && row.event === event && row.index === index,
  );
  assert.ok(cue);
  return cue.filmSecond;
}

describe("AutoMovieMotionHumanGroup", () => {
  test("places each member's wave rise, peak and down time from the front, direction, start, speed and width", () => {
    const wave = AutoMovieMotionHumanGroup.wave({
      subjects: ["team.0", "team.1"], speed: 4, width: 3,
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: 0, z: 1 },
      time: 1,
    });
    assert.deepEqual(wave.map(({ member }) => member), [0, 1]);
    const performance = standPerformance(
      ["team.0", "team.1"],
      { wave: wave.map(({ passing }) => passing) },
    );
    assert.deepEqual(
      [0, 1].map((member) => [
        cueTime(performance, `wave.${member}`, "rise", 0),
        cueTime(performance, `wave.${member}`, "peak", 0),
        cueTime(performance, `wave.${member}`, "down", 0),
      ]),
      [[1, 1.375, 1.75], [1, 1.375, 1.75]],
    );
    const customized = AutoMovieMotionHumanGroup.wave({
      subjects: ["team.0"],
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 1, y: 0, z: 0 },
      time: 2,
      speed: 2,
      width: 4,
    });
    assert.equal(customized[0]!.passing.speed, 2);
    assert.equal(customized[0]!.passing.width, 4);
    const timed = standPerformance(["team.0"], { wave: [customized[0]!.passing] });
    assert.equal(cueTime(timed, "wave.0", "rise", 0), 2);
    assert.equal(cueTime(timed, "wave.0", "peak", 0), 3);
    assert.equal(cueTime(timed, "wave.0", "down", 0), 4);
  });

  test("places each member's applause pulses in the shared beat, in their own rate or at their start", () => {
    const tracks = AutoMovieMotionHumanGroup.applause({
      subjects: ["team.0", "team.1"], seed: "clap", own: { minimum: 3.6, maximum: 4.4 },
      start: 0.5,
      end: 2,
      shared: { rate: 2, chance: 0 },
    });
    assert.deepEqual(tracks.map(({ member }) => member), [0, 1]);
    const own = standPerformance(
      ["team.0", "team.1"],
      { applause: tracks.map(({ claps }) => claps) },
    );
    const firstZero = cueTime(own, "applause.0", "beat", 0);
    assert.equal(firstZero, 0.5);
    const secondZero = cueTime(own, "applause.0", "beat", 1);
    assert.ok(secondZero > 0.5 && secondZero < 2);
    const periodZero = secondZero - firstZero;
    assert.ok(periodZero >= 1 / 4.4 - 1e-9 && periodZero <= 1 / 3.6 + 1e-9);
    const firstOne = cueTime(own, "applause.1", "beat", 0);
    assert.ok(firstOne >= 0.5 && firstOne < 0.5 + 1 / 3.6 + 1e-9);
    assert.ok(secondZero < 2);
    const shared = standPerformance(
      ["team.0", "team.1"],
      { applause: AutoMovieMotionHumanGroup.applause({
        subjects: ["team.0", "team.1"], seed: "clap", own: { minimum: 3.6, maximum: 4.4 },
        start: 0.5,
        end: 2,
        shared: { rate: 2, chance: 1 },
      }).map(({ claps }) => claps) },
    );
    for (const member of [0, 1] as const) {
      assert.equal(cueTime(shared, `applause.${member}`, "beat", 0), 0.5);
      assert.equal(cueTime(shared, `applause.${member}`, "beat", 1), 1);
      assert.ok(cueTime(shared, `applause.${member}`, "beat", 2) < 2);
    }
  });
});
