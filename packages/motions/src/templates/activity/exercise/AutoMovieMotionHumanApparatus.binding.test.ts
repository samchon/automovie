import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";
import { AutoMovieMotionHumanBar } from "./AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanWorkout } from "./AutoMovieMotionHumanWorkout";

test("the rope clock uses the actual course and preserves the requested hanging entry", (): void => {
  const route = { rope: "rope", line: "bar", along: 0.75 };
  const mount = AutoMovieMotionHumanApparatus.monkeyTraverse(route);
  const next = AutoMovieMotionHumanApparatus.monkeyTraverse({
    ...route, entry: "hanging", along: -0.25,
  });
  for (const play of [mount, next]) {
    const course = play.binding?.operands?.course;
    assert.ok(course?.type === "climb");
    const phase = play.binding?.timing?.phases[0];
    assert.deepEqual(phase?.length, { type: "operation", operation: course });
    assert.deepEqual(course.props.route, {
      type: "line",
      line: { type: "site", entity: "rope", site: "bar" },
      style: "monkey",
      ...(play === mount ? { along: 0.75 } : { along: -0.25, entry: "hanging" }),
    });
  }
});

test("apparatus support distinguishes suspended hands, bearing palms and planted feet", (): void => {
  for (const apparatus of ["bar", "rings", "pommel", "beam"] as const) {
    const play = AutoMovieMotionHumanApparatus.hold({
      apparatus,
      left: { type: "site", entity: apparatus, site: "left" },
      right: { type: "site", entity: apparatus, site: "right" },
      approach: 0.4,
      hold: 1.5,
    });
    const support = play.binding?.operands?.hold;
    assert.ok(support?.type === "support");
    const contacts = support.props.contacts ?? [];
    assert.equal(contacts.length, 2);
    for (const [index, contact] of contacts.entries()) {
      assert.deepEqual(contact.effector, {
        type: apparatus === "beam" ? "foot" : "hand",
        side: index === 0 ? "left" : "right",
      });
      assert.equal(contact.kind, apparatus === "bar" || apparatus === "rings" ? "grip" : "bear");
      assert.equal(contact.start, "supported");
    }
    assert.deepEqual(play.binding?.timing?.phases.map((phase) => phase.length), [0.4, 1.5, 0]);
  }
});

test("entered hanging hold omits contact start while keeping supported and held milestones and paired bar grips", (): void => {
  const grips = AutoMovieMotionHumanBar.grips({
    bar: { type: "site", entity: "apparatus", site: "bar" },
    grip: "overhand",
    width: 0.6,
  });
  for (const play of [
    AutoMovieMotionHumanApparatus.hold({ apparatus: "bar", ...grips, approach: 0.8, hold: 2, entry: "hanging" }),
    AutoMovieMotionHumanWorkout.deadHang({ ...grips, approach: 0.8, hold: 2, entry: "hanging" }),
  ]) {
    const support = play.binding?.operands?.hold;
    assert.ok(support?.type === "support");
    const contacts = support.props.contacts ?? [];
    assert.deepEqual(play.binding?.timing?.phases.map((phase) => phase.name), ["approach", "supported", "held"]);
    for (const contact of contacts) {
      assert.equal(contact.kind, "grip");
      assert.equal(contact.start, undefined);
    }
    assert.deepEqual(contacts[0]?.target, grips.left);
    assert.deepEqual(contacts[1]?.target, grips.right);
  }
});
