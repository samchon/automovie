import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanTasks } from "./AutoMovieMotionHumanTasks";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.performance.test.ts",
  line: 16, column: 10,
};

function response(kind: "supine" | "prone", depth: number) {
  return motionSession().motion.author.prepare({
    type: "performance", location, id: "compression",
    props: [{ id: "press", location, frame: movementRig.ORIGIN, points: {} }],
    performers: [humanPerformer(location, "patient", [
      AutoMovieMotionHumanFloor.lieStill({ kind, side: "right", kneel: 1.2, stage: 1.2, hold: 1 }),
      AutoMovieMotionHumanTasks.cprChestResponse({
        by: { type: "root", entity: "press" }, depth, seconds: 1.25,
      }),
    ])],
  }, { frames: [{ type: "site", performer: "patient", path: ["sternum"] }] });
}

test("a supine chest response keeps the back supported throughout the compression window", () => {
  const result = response("supine", 0.025);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const [down, chest] = reader.actions;
  assert.ok(down && chest);
  assert.equal(chest.entryBase, "lying");
  assert.equal(chest.entry, down.interval.end);
  assert.equal(chest.instants.find((cue) => cue.name === "compressionWindow")?.filmSecond, chest.entry);
  assert.equal(chest.interval.end, chest.entry + 1.25);
  assert.ok(reader.contacts.some((contact) =>
    contact.performer === "patient" && contact.part === "back" && contact.kind === "lie" &&
    contact.start <= chest.entry && contact.end >= chest.interval.end,
  ));
  for (const second of [chest.entry, chest.interval.end])
    assert.ok(readPerformance(reader, second).performers[0]?.frames[0]);
});

test("chest support cannot substitute for back support on a lying entry", () => {
  const result = response("prone", 0.025);
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) => finding.kind === "base" &&
    finding.value === "back" && finding.path.includes("bearing")), JSON.stringify(result.errors));
});

test("back support does not authorize a zero compression depth", () => {
  const result = response("supine", 0);
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) => finding.kind === "parameter" &&
    finding.path.includes("depth")), JSON.stringify(result.errors));
});

/**
 * A held infant is brought into the carrying arm's crook and rocked there.
 *
 * Scenarios:
 *
 * 1. The approach ends at `held`, the hold lasts its authored seconds, and the
 *    carrying grip stays through the `relax` cut.
 * 2. Changing the approach and hold lengths changes the plan's end, and an
 *    absent sway leaves the rock motion out.
 * 3. A missing held infant and a zero approach are refused.
 */
describe("tasks hold infant plan", () => {
  const location = {
    file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.performance.test.ts",
    line: 74, column: 3,
  };

  function cradle(play: IAutoMovieMotionHumanPlay, held: boolean) {
    const infant = AutoMovieMotionHumanObject.prop({
      location, id: "infant",
      frame: { position: { x: 0, y: 1, z: 0 }, rotation: movementRig.ORIGIN.rotation },
      subject: AutoMovieArchetypeInfant.create({
        location, id: "bundle", length: 0.46, head: 0.12, width: 0.14, depth: 0.12,
        mass: 4, headMass: 1,
      }),
      ...(held ? { held: { subject: "a", side: "right" as const, site: "seat" } } : {}),
    });
    return motionSession().motion.author.prepare({
      type: "performance", location, id: "cradle", props: [infant],
      performers: [humanPerformer(location, "a", [play])],
    }, { frames: [{ type: "joint", performer: "a", path: ["rightLowerArm"] }] });
  }

  test("cradles the held infant through its approach and hold and keeps the grip", () => {
    const input = { prop: "infant", approachSeconds: 0.9, holdSeconds: 2 };
    const play = AutoMovieMotionHumanTasks.holdInfant({
      ...input, sway: { amplitude: 0.03, period: 1.2 },
    });
    const rocking = cradle(play, true);
    if (!rocking.success) assert.fail(JSON.stringify(rocking.errors));
    const reader = rocking.value;
    const action = reader.actions[0]!;
    const event = (name: string): number => {
      const match = action.events.find((candidate) => candidate.name === name);
      assert.ok(match, `missing ${name}`);
      return match.filmSecond;
    };
    assert.equal(action.decisive, event("held"));
    assert.equal(play.law.policy.family, "holdInfant");
    assert.ok(nclose(event("held"), 0.9, 1e-9));
    assert.ok(nclose(event("relax"), action.interval.end, 1e-9));
    assert.ok(nclose(action.interval.end, 2.9, 1e-9));
    assert.ok(reader.contacts.some(({ part, kind, support, end }) =>
      part === "rightHand" && kind === "grip" &&
      support.kind === "prop" && support.subject === "infant" &&
      end >= action.interval.end,
    ));
    assert.equal(play.law.policy.interrupts?.any?.[0]?.window.start, "relax");

    const plain = cradle(AutoMovieMotionHumanTasks.holdInfant(input), true);
    if (!plain.success) assert.fail(JSON.stringify(plain.errors));
    assert.ok(nclose(plain.value.actions[0]!.interval.end, action.interval.end, 1e-9));
    const quarter = event("held") + 1.2 / 4;
    assert.notDeepEqual(
      readPerformance(plain.value, quarter).performers[0]!.frames,
      readPerformance(reader, quarter).performers[0]!.frames,
      "rocking changes the supporting elbow while the timing holds",
    );

    const brief = AutoMovieMotionHumanTasks.holdInfant({
      prop: "infant", approachSeconds: 0.4, holdSeconds: 1.1,
    });
    const still = cradle(brief, true);
    if (!still.success) assert.fail(JSON.stringify(still.errors));
    assert.ok(nclose(still.value.actions[0]!.interval.end, 1.5, 1e-9));
    const zero = cradle(AutoMovieMotionHumanTasks.holdInfant({ ...input, approachSeconds: 0 }), true);
    assert.equal(zero.success, false);
    assert.ok(zero.errors.some((finding) => finding.kind === "parameter"), JSON.stringify(zero.errors));
    const unheld = cradle(brief, false);
    assert.equal(unheld.success, false);
    assert.ok(unheld.errors.some((finding) => finding.kind === "participant"),
      JSON.stringify(unheld.errors));
  });
});
