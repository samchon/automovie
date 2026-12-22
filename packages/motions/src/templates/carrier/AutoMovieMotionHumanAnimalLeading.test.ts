import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAnimalLeading as Leading } from "./AutoMovieMotionHumanAnimalLeading";

/** What a stated time leaves after its first part. */
const rest = <Of>(of: Of, lead: number) => ({ type: "split", exact: true, take: "rest", of, lead }) as const;

test("one arm follows the lead while the handler and animal retain their separate paths", () => {
  const { binding } = Leading.leadAnimal({ on: "dog", hand: "right", duration: 3, transition: 0.5 });
  const lead = binding?.operands?.lead;
  assert.ok(lead?.type === "gripOn");
  assert.equal(lead.props.take, false);
  assert.deepEqual(lead.props.recourse, ["lower"]);
  assert.deepEqual(lead.props.target, { type: "site", entity: "dog", site: "lead" });
  assert.equal(lead.props.time, "grip");
  assert.equal(lead.props.release, "release");
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.length), [0.5, rest(rest(3, 0.5), 0.5), 0.5]);
});
