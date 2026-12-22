import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanGymnastics } from "./AutoMovieMotionHumanGymnastics";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.barSwing.test.ts",
  line: 13,
  column: 3,
};

/**
 * A bar routine keeps two held sites and times whole cycles after its draw.
 */
test("draws off a dead hang on two offset grips and times complete bar cycles", () => {
  const rotation = AutoMovieGeometryQuaternion.identity();
  const holds: readonly IAutoMovieMotionHumanBase.IHold[] = (["left", "right"] as const).map(
    (side): IAutoMovieMotionHumanBase.IHold => ({
      effector: { type: "hand", side },
      kind: "grip",
      target: {
        type: "offset",
        of: { type: "site", entity: "bar", site: "bar" },
        transform: { position: { x: side === "left" ? 0.25 : -0.25, y: 0, z: 0 }, rotation },
      },
    }),
  );
  const play = AutoMovieMotionHumanGymnastics.barSwing({
    holds,
    amplitude: 25,
    count: 2,
    draw: 0.5,
    toward: "forward",
    blend: 0.2,
  });
  assert.equal(play.law.policy?.decisive, "bottom1");
  assert.deepEqual(play.binding?.timing?.names, { end: "relax" });
  const phases = play.binding?.timing?.phases ?? [];
  assert.equal(phases.length, 5);
  assert.deepEqual(phases[0], { name: "draw", length: 0.5, fixed: true, event: false });
  assert.deepEqual(
    phases.slice(1).map(({ name }) => name),
    ["swing1", "swing2", "swing3", "swing4"],
  );
  const swing = play.binding?.operands?.swing;
  assert.ok(swing?.type === "swing");
  assert.equal(swing.props.amplitude, 25);
  assert.equal(swing.props.draw, "forward");
  assert.equal(swing.props.start, "swing1");
  assert.equal(swing.props.end, "end");
  assert.equal(swing.props.holds.length, 2);
  for (const phase of phases.slice(1)) {
    assert.deepEqual(phase.length, {
      type: "operation", operation: swing, start: "bottom1", end: "bottom2",
    });
  }
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});
