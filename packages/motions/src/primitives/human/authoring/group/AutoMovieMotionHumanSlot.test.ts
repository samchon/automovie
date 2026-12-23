import { AutoMovieArchetypeDrinkware, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartClaim,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanObject, AutoMovieMotionHumanSlot as Slot } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { heldPose, humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location = here();

/** Prepare people who keep these claims for a second, a cup and a chair for one person beside them, and list who refuses it and why. */
function kept(
  claims: Readonly<Record<string, IAutoMovieMotionHumanPartClaim<string>>>,
  cup: Pick<IAutoMovieMotionPerformance.IProp, "held" | "fixed">,
): string[] {
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "slot-claims", location,
    props: [
      {
        ...AutoMovieMotionHumanObject.prop({
          id: "cup", location,
          subject: AutoMovieArchetypeDrinkware.create({
            location, kind: "cup", wall: 0.004, handleDiameter: 0.008, handleLoop: 0.025, handleOpening: 0.018, mass: 0.18,
          }, 1),
          frame: { position: { x: 0.6, y: 0.95, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }),
        ...cup,
      },
      {
        ...AutoMovieMotionHumanObject.prop({
          id: "chair", location, subject: AutoMovieArchetypeSeat.create({ location, id: "chair", kind: "dining", mass: 5 }, 1),
          frame: { position: { x: 0, y: 0, z: -0.6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }),
        fixed: true,
      },
    ],
    performers: Object.entries(claims).map(([id, claim], i) => humanPerformer(location, id, [{
      name: "keep",
      law: { type: "human", timing: { type: "input" }, base: { type: "entered", props: {} }, parts: [claim], policy: {} },
      binding: { timing: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    }], { position: { x: i, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } })),
  });
  return result.success ? [] : result.errors.map((error) => "producer" in error ? `${error.producer} ${error.kind}` : error.reason);
}

describe("AutoMovieMotionHumanSlot", () => {
  test("claim and frame declare site reservations and station targets", () => {
    const seatClaim = Slot.claim<string>({
      entity: "chair",
      site: "seat",
      role: "seat",
      start: "hold",
      end: "end",
    });
    assert.deepEqual(seatClaim, {
      type: "claim",
      props: { entity: "chair", site: "seat", role: "seat", start: "hold", end: "end" },
    });

    const gripClaim = Slot.claim<string>({
      entity: "trolley",
      site: "handle",
      role: "grip",
      side: "right",
      start: "hold",
      end: "after",
    });
    assert.deepEqual(gripClaim, {
      type: "claim",
      props: { entity: "trolley", site: "handle", role: "grip", side: "right", start: "hold", end: "after" },
    });

    const station = Slot.frame({ entity: "trolley", site: "handle", posture: "stand" });
    assert.deepEqual(station, { type: "station", entity: "trolley", site: "handle", posture: "stand" });

    for (const op of [seatClaim, gripClaim]) {
      const [action] = humanPerformer(location, "a", [{
        name: "keep",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [op],
          policy: {},
        },
        binding: {
          timing: { phases: [{ name: "wait", length: 0.2, fixed: true, event: false }, { name: "hold", length: 1, fixed: true }] },
        },
      }]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });

  test("a grip claim is kept by the hand that holds the site, and refused to a hand that holds nothing or another site", () => {
    const grip = (site: string, side: AutoMovieHumanSide) =>
      ({ a: Slot.claim<string>({ entity: "cup", site, role: "grip", side, start: "start", end: "end" }) });
    const held = { held: { subject: "a", side: "right", site: "handle" } } as const;
    assert.deepEqual({
      held: kept(grip("handle", "right"), held),
      standing: kept(grip("handle", "right"), { fixed: true }),
      left: kept(grip("handle", "left"), held),
      lip: kept(grip("lip", "right"), held),
    }, {
      held: [], standing: ["motion.custody reference"], left: ["motion.custody reference"], lip: ["motion.custody reference"],
    });
  });

  test("a chair for one takes one claim and refuses a second person over the same seconds", () => {
    const seat = Slot.claim<string>({ entity: "chair", site: "seat", role: "seat", start: "start", end: "end" });
    assert.deepEqual(kept({ a: seat }, { fixed: true }), []);
    assert.equal(kept({ a: seat, b: seat }, { fixed: true }).length, 1);
  });

  test("a body that stands at the station has the site ahead of it within its arm's length", () => {
    const top = { x: 0.6, y: 0.95, z: 2 };
    const compiler = motionSession();
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "slot-station-frame",
      location,
      props: [AutoMovieMotionHumanObject.prop({
        id: "cup",
        location,
        subject: AutoMovieArchetypeDrinkware.create({
          location, kind: "cup", wall: 0.004, handleDiameter: 0.008, handleLoop: 0.025, handleOpening: 0.018, mass: 0.18,
        }, 1),
        // The side the handle and the lip face is the world's -Z, toward the performer.
        frame: { position: top, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        fixed: true,
      })],
      performers: [humanPerformer(location, "a", [heldPose("stand", 0.5)])],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const station = compiler.motion.query.frame(
      prepared.value,
      "a",
      Slot.frame({ entity: "cup", site: "lip", posture: "stand" }),
      { filmSecond: 0 },
    );
    if (!station.success) assert.fail(JSON.stringify(station.errors));
    const { position, rotation } = station.value;
    const line = { x: top.x - position.x, y: 0, z: top.z - position.z };
    const away = AutoMovieGeometryVector3.length(line);
    assert.ok(nclose(position.y, 0, 1e-3), `the body stands ${position.y} m above the floor`);
    assert.ok(away > 0.2 && away < 0.75, `the site is ${away} m from the root`);
    const ahead = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    assert.ok(AutoMovieGeometryVector3.dot(ahead, line) / away > 0.9, "the body does not face the site");
  });
});
