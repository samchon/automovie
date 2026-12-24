import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingEvent, actingOrder } from "../../../../executable/cases/feature/actingCase";
import { AutoMovieMotionHumanChain, AutoMovieMotionHumanObject } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanCrossing as Crossing } from "./AutoMovieMotionHumanCrossing";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

test("vault recovery starts when the second landing frees the palm", () => {
  const { clock, operation } = Crossing.prepareVault({
    kind: "vault", hand: "right", over: { prop: "box", point: "top" },
    palmDepth: 0.2, footDepth: 0.4, spread: 0.4, clearance: 1.2, landing: "entered",
    timing: { planting: 0.7, palmBearing: 0.8, stepBearing: 1.1, throughLanded: 1.3, recovery: 0.55 },
  });
  assert.deepEqual(clock.phases.at(-1), { name: "bothLanded", length: 0.55 });
  assert.equal(operation.props.contacts?.[2]?.end, "bothLanded");
  assert.equal(operation.props.contacts?.[5]?.start, "bothLanded");
  assert.equal(operation.props.keys?.at(-1)?.time, "end");
});

const location = here();

describe("AutoMovieMotionHumanCrossing", () => {
  test("an authored vault preserves each unequal phase length and its contact boundaries", () => {
    const timed = Crossing.prepareVault({
      kind: "vault", over: { prop: "bench", point: "surface" }, hand: "right",
      palmDepth: 0.2, footDepth: 0.4, spread: 0.4, clearance: 1.2, landing: "entered",
      timing: { planting: 0.7, palmBearing: 0.8, stepBearing: 1.1, throughLanded: 1.3 },
    });
    assert.deepEqual(timed.clock.phases.map(({ name, length }) => [name, length]), [
      ["planting", 0.7], ["palmBearing", 0.8], ["stepBearing", 1.1], ["throughLanded", 1.3],
    ]);
    assert.equal(timed.operation.props.contacts?.[2]?.start, "palmBearing");
    assert.equal(timed.operation.props.contacts?.[3]?.end, "throughLanded");
  });
  test("a vault bears on its palm and the other foot and stands beyond the top, for either hand and any body", () => {
    // The first is timed by the author; the second takes as long as its own way.
    for (const [body, hand, timing] of [
      ["m-average", "left", { planting: 1, palmBearing: 1, stepBearing: 1, throughLanded: 1, recovery: 1 }],
      ["f-small", "right", undefined],
    ] as const) {
      const { clock, operation } = Crossing.prepareVault({
        kind: "vault", over: { prop: "bench", point: "surface" }, hand,
        palmDepth: 0.5, footDepth: 0.5, spread: 0.75, clearance: 1.2, landing: "entered",
        ...(timing === undefined ? {} : { timing }),
      });
      const step = hand === "left" ? "rightFoot" : "leftFoot";
      assert.deepEqual(playHumanOperand.feature({
        name: `crossing-vault-${body}`, location, performers: [{ subject: "a", body }],
        props: [AutoMovieMotionHumanObject.prop({
          id: "bench", location, fixed: true,
          subject: AutoMovieArchetypeBench.create({
            location, kind: "flat", height: 0.44, length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
          }, 1),
          // Its length lies across the way.
          frame: {
            position: { x: 0, y: 0, z: 0.6 },
            rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
          },
        })],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "act", id: "act", location,
          law: {
            type: "human", timing: { type: "input" },
            base: { type: "input", operation: "support", name: "vault" }, parts: [], policy: {},
          },
          binding: { timing: clock, operands: { vault: operation } },
        }),
        promises: [
          actingOrder("palmBearing", "stepBearing", "throughLanded", ...(timing === undefined ? [] : ["bothLanded"])),
          {
            type: "contact", part: `${hand}Hand`, open: true, with: "bench",
            during: { type: "at", instants: [actingEvent("stepBearing")] },
          },
          {
            type: "contact", part: step, open: true, with: "bench",
            during: { type: "at", instants: [actingEvent("stepBearing")] },
          },
          // The far edge of the bench lies 0.75 m ahead.
          {
            type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("end"),
            along: { x: 0, y: 0, z: 1 }, minimum: 0.75,
          },
          { type: "end", base: "standing" },
        ],
      }), [], body);
    }
  });
  test("a vault over a thing that is not there is refused", () => {
    const { clock, operation } = Crossing.prepareVault({
      kind: "vault", over: { prop: "nothing", point: "surface" }, hand: "left",
      palmDepth: 0.5, footDepth: 0.5, spread: 0.75, clearance: 1.2, landing: "entered",
    });
    // The refusal names the missing thing, so no other fault of the vault passes for it.
    assert.match(playHumanOperand.refusals({
      name: "crossing-vault-nothing", phases: clock, declare: () => [operation],
    })[0] ?? "played", / reference "nothing/);
  });
  for (const hand of ["left", "right"] as const) {
    test(`prepareVault declares a four-phase support crossing for the ${hand} palm and opposite foot`, () => {
      const timed = Crossing.prepareVault({
        kind: "vault",
        over: { prop: "bench", point: "surface" },
        palmDepth: 1 / 4,
        footDepth: 3 / 4,
        spread: 1 / 2,
        clearance: 1,
        landing: { trunk: { pitch: 0 } },
        hand,
      });

      assert.deepEqual(
        timed.clock.phases.map(({ name }) => name),
        ["planting", "palmBearing", "stepBearing", "throughLanded"],
      );
      assert.equal(timed.operation.type, "support");
      assert.equal(timed.operation.props.ends, "standing");
      const contacts = timed.operation.props.contacts ?? [];
      assert.equal(contacts.length, 6);
      assert.deepEqual(timed.operation.props.keys, [{ time: "end", posture: { trunk: { pitch: 0 } } }]);

      const opposite = hand === "left" ? "right" : "left";
      const palm = contacts.find(
        (c) => c.effector.type === "hand" && c.effector.side === hand,
      );
      const step = contacts.find(
        (c) => c.effector.type === "foot" && c.effector.side === opposite && c.start === "stepBearing",
      );
      assert.ok(palm !== undefined && palm.start === "palmBearing" && palm.end === "end");
      assert.ok(step !== undefined && step.end === "throughLanded");

      const [action] = humanPerformer(location, "a", [{
        name: "vault",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "input", operation: "support", name: "vault" },
          parts: [],
          policy: {},
        },
        binding: { timing: timed.clock, operands: { vault: timed.operation } },
      }]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    });
  }
});
