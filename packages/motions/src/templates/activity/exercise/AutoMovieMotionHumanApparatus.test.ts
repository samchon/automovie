import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanApparatus as Apparatus } from "./AutoMovieMotionHumanApparatus";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts",
  line: 14,
  column: 3,
};

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieGeometryQuaternion.identity() },
  };
}

describe("AutoMovieMotionHumanApparatus", () => {
  test("monkeyTraverse declares a line climb on the named rope and preserves continuation entry", () => {
    const mount = Apparatus.monkeyTraverse({
      rope: "rope",
      line: "line",
      along: 0.75,
    });
    const cont = Apparatus.monkeyTraverse({
      rope: "rope",
      line: "line",
      along: 1.4,
      entry: "hanging",
    });
    for (const [play, along, entry] of [
      [mount, 0.75, undefined],
      [cont, 1.4, "hanging"],
    ] as const) {
      const course = play.binding?.operands?.course;
      assert.ok(course?.type === "climb");
      assert.deepEqual(course.props.route, {
        type: "line",
        line: { type: "site", entity: "rope", site: "line" },
        along,
        style: "monkey",
        ...(entry === undefined ? {} : { entry }),
      });
      assert.equal(play.binding?.timing?.phases.length, 1);
      const [action] = humanPerformer(location, "a", [play]).actions;
      assert.ok(action?.program.type === "program");
      const result = motionSession().motion.author.program(action.program);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
    }
  });

  test("ropeSwing releases both grips at the authored second and lands on both feet", () => {
    const anchor = world({ x: 0, y: 3, z: 0 });
    const landing = world({ x: 0, y: -0.25, z: 0 });
    const play = Apparatus.ropeSwing({
      anchor,
      landing,
      rope: { type: "site", entity: "rope", site: "grip" },
      release: 0.6,
      seconds: 3,
      blend: 0.2,
    });
    assert.equal(play.law.policy?.decisive, "release");
    assert.deepEqual(play.law.policy?.interrupts?.stand?.[0]?.keep, ["stanceFoot"]);
    assert.deepEqual(play.binding?.timing?.names, { end: "relax" });
    assert.equal(play.binding?.timing?.phases[0]?.length, 0.6);
    assert.deepEqual(play.binding?.timing?.phases[2]?.length, { type: "at", time: 3 });

    const swing = play.binding?.operands?.swing;
    const flight = play.binding?.operands?.flight;
    const land = play.binding?.operands?.land;
    assert.ok(swing?.type === "swing");
    assert.equal(swing.props.release, true);
    assert.equal(swing.props.end, "release");
    assert.deepEqual(
      swing.props.holds.map((h) => [h.effector.type, "side" in h.effector ? h.effector.side : null, h.kind]),
      [
        ["hand", "left", "grip"],
        ["hand", "right", "grip"],
      ],
    );
    assert.ok(flight?.type === "flight");
    assert.equal(flight.props.start, "release");
    assert.equal(flight.props.end, "land");
    assert.ok(land?.type === "flightLand");
    assert.equal(land.props.time, "land");
    assert.equal(land.props.feet, "both");

    const [action] = humanPerformer(location, "a", [play]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  });

  test("trampolineBounce declares a bounce operand with relax cut keeping stanceFoot", () => {
    const play = Apparatus.trampolineBounce({
      bed: { type: "root", entity: "bed" },
      stiffness: { linear: 5000, cubic: 40000 },
      keep: 0.5,
      push: 0.25,
      apex: 0.3,
      count: 2,
      seconds: 5,
      blend: 0.2,
    });
    assert.equal(play.law.policy?.decisive, "relax");
    assert.deepEqual(play.binding?.timing?.names, { end: "relax" });
    assert.equal(play.binding?.timing?.phases[0]?.length, 5);
    assert.deepEqual(play.law.policy?.interrupts?.stand?.[0]?.keep, ["stanceFoot"]);
    assert.deepEqual(play.law.policy?.interrupts?.trampolineBounce?.[0]?.keep, ["stanceFoot"]);
    const bounce = play.binding?.operands?.bounce;
    assert.ok(bounce?.type === "flightBounce");
    assert.equal(bounce.props.count, 2);
    assert.deepEqual(bounce.props.bed, { type: "root", entity: "bed" });

    const [action] = humanPerformer(location, "a", [play]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  });

  test("ropeTraverse declares hand-over-hand holds with settle cut keeping grip", () => {
    const play = Apparatus.ropeTraverse({
      holds: [
        { type: "site", entity: "bar", site: "first" },
        { type: "site", entity: "bar", site: "second" },
      ],
      seconds: 1.5,
      hold: 0.2,
    });
    assert.equal(play.law.policy?.decisive, "settle");
    assert.deepEqual(
      play.binding?.timing?.phases.map(({ name, length }) => ({ name, length })),
      [
        { name: "traverse", length: 1.5 },
        { name: "settle", length: 0.2 },
      ],
    );
    assert.equal(play.law.policy?.interrupts?.ropeTraverse?.[0]?.window.start, "settle");
    assert.deepEqual(play.law.policy?.interrupts?.ropeTraverse?.[0]?.keep, ["grip"]);
    const course = play.binding?.operands?.course;
    assert.ok(course?.type === "climb");
    assert.equal(course.props.route.type, "hands");
    assert.equal(course.props.end, "settle");

    const longer = Apparatus.ropeTraverse({
      holds: [
        { type: "site", entity: "bar", site: "first" },
        { type: "site", entity: "bar", site: "second" },
      ],
      seconds: 1.5,
      hold: 0.5,
    });
    assert.equal(longer.binding?.timing?.phases[1]?.length, 0.5);

    const [action] = humanPerformer(location, "a", [play]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  });
});
