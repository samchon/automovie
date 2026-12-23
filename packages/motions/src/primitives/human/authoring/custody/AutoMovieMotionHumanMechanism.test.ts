import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanMechanism as Mechanism, AutoMovieMotionHumanObject } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();

/** Play an empty office chair of a width a metre ahead of a standing performer, turned about one of its joints by these degrees. */
function findings(
  name: string, articulation: string, promises: readonly IMotionFeaturePromise[], seatWidth = 0.48, travel = 90,
): string[] {
  return playHumanOperand({
    name, location,
    props: [AutoMovieMotionHumanObject.prop({
      id: "chair", location,
      subject: AutoMovieArchetypeSeat.create({ location, kind: "office", mass: 15, seatWidth }, 1),
      frame: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      fixed: true,
    })],
    phases: [{ name: "turning", length: 1 }, { name: "turned", length: 0.5, event: true }, { name: "back", length: 1, event: true }],
    declare: () => [Mechanism.drive({
      prop: "chair", articulation,
      keys: [
        { time: "start", travel: 0 }, { time: "turned", travel, stop: true },
        { time: "back", travel, stop: true }, { time: "end", travel: 0, stop: true },
      ],
    })],
    promises,
  }, session);
}

/** How far the backrest goes to the right of the stage between two instants. */
function goesRight(from: string, to: string, bound: { minimum?: number; maximum?: number }): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "site", prop: "chair", site: "back" }, along: { x: -1, y: 0, z: 0 },
    from: actingEvent(from), to: actingEvent(to), ...bound,
  };
}

describe("AutoMovieMotionHumanMechanism", () => {
  test("a quarter turn to the left takes the backrest to the right, holds it there and brings it back", () => {
    assert.deepEqual(findings("mechanism-swivel", "swivel", [
      // The backrest stands behind the axis, so a quarter turn puts all its distance to the side.
      goesRight("start", "turned", { minimum: 0.1 }),
      goesRight("turned", "back", { minimum: -1e-6, maximum: 1e-6 }),
      goesRight("start", "end", { minimum: -1e-6, maximum: 1e-6 }),
    ]), []);
  });

  test("the same turn to the right takes the backrest to the left, and a wider chair keeps to the stated degrees", () => {
    for (const seatWidth of [0.42, 0.52])
      assert.deepEqual(findings(`mechanism-swivel-right-${seatWidth}`, "swivel", [
        goesRight("start", "turned", { maximum: -0.1 }),
        goesRight("turned", "back", { minimum: -1e-6, maximum: 1e-6 }),
        goesRight("start", "end", { minimum: -1e-6, maximum: 1e-6 }),
        // A quarter turn brings the back from behind the axis to beside it.
        {
          type: "past", as: "share", point: { type: "site", prop: "chair", site: "back" }, of: { type: "root", subject: "chair" },
          along: { x: 0, y: 0, z: 1 }, minimum: -0.02, maximum: 0.02, during: { type: "at", instants: [actingEvent("turned")] },
        },
      ], seatWidth, -90), []);
  });

  test("a joint that the prop does not have is refused by its name", () => {
    assert.deepEqual(findings("mechanism-unknown-joint", "spin", [
      { type: "refuse", axis: "articulation", value: "spin" },
    ]), []);
  });
});
