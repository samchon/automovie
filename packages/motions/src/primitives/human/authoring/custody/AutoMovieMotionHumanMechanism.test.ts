import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanMechanism as Mechanism, AutoMovieMotionHumanObject } from "../../../../index";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanMechanism.test.ts",
  line: 13,
  column: 46,
};

/** Play an empty office chair a metre ahead of a standing performer, turned about one of its joints. */
function findings(name: string, articulation: string, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand({
    name, location,
    props: [AutoMovieMotionHumanObject.prop({
      id: "chair", location,
      subject: AutoMovieArchetypeSeat.create({ location, kind: "office", mass: 15, seatWidth: 0.48 }, 1),
      frame: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      fixed: true,
    })],
    phases: [{ name: "turning", length: 1 }, { name: "turned", length: 0.5, event: true }, { name: "back", length: 1, event: true }],
    declare: () => [Mechanism.drive({
      prop: "chair", articulation,
      keys: [
        { time: "start", travel: 0 }, { time: "turned", travel: 90, stop: true },
        { time: "back", travel: 90, stop: true }, { time: "end", travel: 0, stop: true },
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

  test("a joint that the prop does not have is refused by its name", () => {
    assert.deepEqual(findings("mechanism-unknown-joint", "spin", [
      { type: "refuse", axis: "articulation", value: "spin" },
    ]), []);
  });
});
