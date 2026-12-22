import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSelectiveSetDown } from "./AutoMovieMotionHumanSelectiveSetDown";

test("the pinch sets down only the selected die on the named face", (): void => {
  const mark = { x: 0.1, y: 0, z: -0.02 };
  const chain = AutoMovieMotionHumanSelectiveSetDown.stage({
    id: "sort",
    location: { file: "packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanSelectiveSetDown.test.ts", line: 8, column: 17 },
    performer: "dealer", hand: "left",
    retained: { prop: "white", grip: "edges" },
    selected: { prop: "red", grip: "sides" },
    table: { prop: "desk", face: "top", mark },
    timing: { reach: 0.5, load: 0.1, stow: 0.3, carry: 0.4, open: 0.2, withdraw: 0.3 },
    setback: 0.05, retreat: 0.05,
  });
  assert.equal(chain.subject, "dealer");
  const [action] = chain.actions;
  assert.equal(action?.id, "sort");
  const binding = action.bindings[0];
  assert.ok(binding?.type === "human");
  const sequence = binding.binding?.groups?.handling;
  assert.ok(sequence);
  const [first, palm, pinch, place] = sequence;
  assert.ok(first?.type === "gripOn" && palm?.type === "custodyRegrip");
  assert.deepEqual(first.props.target, { type: "site", entity: "white", site: "edges" });
  assert.equal(palm.props.prop, "white");
  assert.equal(palm.props.move.type, "stow");
  assert.ok(pinch?.type === "gripOn" && place?.type === "custodyPlace");
  assert.equal(palm.props.end, pinch.props.time);
  assert.deepEqual(pinch.props.digits?.close, ["Thumb", "Index", "Middle"]);
  assert.equal(place.props.prop, "red");
  assert.equal(place.props.time, "settled");
  assert.equal(place.props.holdEnd, "release");
  assert.deepEqual(place.props.target, {
    type: "rest",
    on: {
      type: "offset", of: { type: "site", entity: "desk", site: "top" },
      transform: { position: mark, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  });
});
