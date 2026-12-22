import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay, IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanStretching } from "./AutoMovieMotionHumanStretching";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.test.ts",
  line: 23,
  column: 18,
};

function perform(
  entry: IAutoMovieMotionHumanPlay,
  stretch: IAutoMovieMotionHumanPlay,
  joint: string,
): IAutoMoviePerformanceReader {
  const compiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const track = AutoMovieMotionHumanChain.subject("actor")
    .play({ ...entry, id: "entry", location })
    .play({ ...stretch, id: "stretch", location });
  const result = compiler.motion.author.prepare({
    type: "performance", id: "stretch", location,
    performers: [{
      id: "actor", location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "body", location }),
        frame: movementRig.ORIGIN,
      },
      actions: track.actions,
    }],
    props: [],
  }, { frames: [{ type: "joint", performer: "actor", path: [joint] }] });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  const instant = action.instants.find((item) => item.name === name);
  assert.ok(instant, name);
  return instant.filmSecond;
}

function height(reader: IAutoMoviePerformanceReader, filmSecond: number): number {
  const sample = reader.read({ filmSecond });
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  return sample.value.performers[0]!.frames[0]!.world.translation.y;
}

test("the seated fold lowers the head and keeps the seat and both heels supported", () => {
  const reader = perform(
    AutoMovieMotionHumanFloor.sitOnFloor({ lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 1 }),
    AutoMovieMotionHumanStretching.seatedFold({
      bend: [40, 15, 10], enter: 1.5, hold: 3, release: 1.5,
    }),
    "head",
  );
  const action = reader.actions[1]!;
  const reached = cue(action, "reached");
  const release = cue(action, "release");
  assert.equal(action.exitBase, "seated");
  assert.ok(nclose(release - reached, 3));
  assert.ok(height(reader, release) < height(reader, action.entry));
  for (const part of ["leftFoot", "rightFoot", "seat"])
    assert.ok(reader.contacts.some((item) =>
      item.action === "stretch" && item.part === part && item.start <= reached && item.end >= release,
    ), part);
});

for (const side of ["left", "right"] as const)
  test(`contract-relax raises the ${side} leg farther after the isometric hold`, () => {
    const reader = perform(
      AutoMovieMotionHumanFloor.lieStill({
        kind: "supine", lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 1,
      }),
      AutoMovieMotionHumanStretching.pnfHamstring({
        side, initial: 60, relaxed: 75, raise: 1.5, acquire: 0.5,
        contract: 1, deepen: 1, hold: 1.5, release: 1.5,
      }),
      `${side}Foot`,
    );
    const action = reader.actions[1]!;
    const second = cue(action, "reachEnd2");
    const first = cue(action, "reachEnd1");
    assert.ok(height(reader, second) > height(reader, first));
    assert.ok(nclose(cue(action, "relax") - cue(action, "contract"), 1));
    assert.ok(nclose(cue(action, "release") - second, 1.5));
    assert.equal(action.exitBase, "lying");
    assert.ok(reader.contacts.some((item) =>
      item.action === "stretch" && item.part === "back" &&
      item.start <= first && item.end >= cue(action, "release"),
    ));
  });
