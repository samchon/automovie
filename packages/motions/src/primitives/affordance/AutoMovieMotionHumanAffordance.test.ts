import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanAffordance } from "./AutoMovieMotionHumanAffordance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.test.ts",
  line: 10,
  column: 3,
};

/** openDoor reaches the door's handle, closes on it and keeps it through the hold. */
test("openDoor declares a handle grip on the door and admits the program through the compiler", (): void => {
  const compiler = motionSession();
  const door = AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", id: "door", location }, 1);
  const compiledDoor = compiler.model.compile(door);
  if (!compiledDoor.success) assert.fail(JSON.stringify(compiledDoor.errors));

  const play = AutoMovieMotionHumanAffordance.openDoor({
    door: "door",
    handle: "pull",
    duration: 2.5,
    hand: "right",
  });
  assert.equal(play.law.policy?.decisive, "held");
  const handle = play.binding?.operands?.handle;
  assert.ok(handle?.type === "gripOn");
  assert.equal(handle.props.take, false);
  assert.equal(handle.props.side, "right");
  assert.deepEqual(handle.props.target, { type: "site", entity: "door", site: "pull" });
  assert.deepEqual(play.binding?.timing?.phases[1], {
    name: "held",
    length: { type: "at", time: 2.5 },
  });
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const program = compiler.motion.author.program(action.program);
  if (!program.success) assert.fail(JSON.stringify(program.errors));
});
