import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGait } from "./AutoMovieMotionHumanGait";

test("the same route determines the walking base and the duration of the track", (): void => {
  const to = { x: 0, y: 0, z: 2 };
  const via = [{ x: 1, y: 0, z: 1 }];
  const [action] = AutoMovieMotionHumanChain.subject("a").play({
    id: "arrive",
    location: { file: "AutoMovieMotionHumanGait.test.ts", line: 11, column: 20 },
    ...AutoMovieMotionHumanGait.walk({ to, via, face: 90 }),
  }).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [actor] = action.bindings;
  assert.ok(actor?.type === "human");
  const route = actor.binding?.operands?.route;
  assert.ok(route?.type === "travel");
  assert.deepEqual(actor.binding?.timing?.phases[0]?.length, {
    type: "operation", operation: { type: "input", name: "route" },
  });
  assert.deepEqual(route.props.arrivalFacing, { type: "yaw", yaw: 90 });
  assert.deepEqual(route.props.target, {
    type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  assert.deepEqual(route.props.via, [{
    type: "world", transform: { position: via[0], rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }]);
});
