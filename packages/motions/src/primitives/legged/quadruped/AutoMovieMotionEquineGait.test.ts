import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { HORSE } from "../../../internal/test/motions/leggedSubject";
import { readRig } from "../../../internal/test/motions/readRig";
import { AutoMovieMotionEquineGait } from "./AutoMovieMotionEquineGait";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";

function multiGaitTable(gallopHind: number = 0.42) {
  const flat = {
    bob: 0,
    nod: { range: 0, timing: "support" as const },
    lift: { fore: 0.04, hind: 0.04 },
    fold: { fore: 45, hind: 30 },
  };
  return AutoMovieMotionEquineGait.gaits({
    reference: 1.6,
    scaling: "absolute",
    follow: { fore: 0.3, hind: 0.3 },
    hysteresis: 0.2,
    gallopHind,
    pose: {
      walk: flat,
      trot: { ...flat, fold: AutoMovieMotionEquineGait.MEASURED.trotFold, lift: AutoMovieMotionEquineGait.MEASURED.trotLift },
      canter: { ...flat, fold: AutoMovieMotionEquineGait.MEASURED.trotFold, lift: AutoMovieMotionEquineGait.MEASURED.trotLift },
      gallop: { ...flat, fold: AutoMovieMotionEquineGait.MEASURED.trotFold, lift: AutoMovieMotionEquineGait.MEASURED.trotLift },
    },
    changes: {
      trot: { type: "overlap" },
      canter: { type: "overlap" },
      gallop: { type: "overlap" },
    },
  });
}

describe("AutoMovieMotionEquineGait", () => {
  test("recovers ordered Robilliard walk, trot, canter and gallop tables covering 1 to 8.5 m/s", () => {
    for (const [name, rows] of [
      ["walk", AutoMovieMotionEquineGait.WALK],
      ["trot", AutoMovieMotionEquineGait.TROT],
      ["canter", AutoMovieMotionEquineGait.CANTER],
      ["gallop", AutoMovieMotionEquineGait.GALLOP],
    ] as const) {
      assert.ok(rows.length >= 2, name);
      for (let i = 0; i < rows.length; ++i) {
        const row = rows[i]!;
        assert.ok(row.speed > 0 && row.stride > row.deviation && row.deviation >= 0, `${name}[${i}]`);
        assert.ok(row.stance > 0 && row.stance < row.stride, `${name}[${i}]`);
        if (i > 0) assert.ok(row.speed > rows[i - 1]!.speed, `${name}[${i}] strictly increasing`);
      }
    }
    assert.equal(AutoMovieMotionEquineGait.WALK[0]!.speed, 1);
    assert.equal(AutoMovieMotionEquineGait.WALK.at(-1)!.speed, 3);
    assert.equal(AutoMovieMotionEquineGait.TROT[0]!.speed, 2);
    assert.equal(AutoMovieMotionEquineGait.TROT.at(-1)!.speed, 6.5);
    assert.equal(AutoMovieMotionEquineGait.CANTER[0]!.speed, 4);
    assert.equal(AutoMovieMotionEquineGait.CANTER.at(-1)!.speed, 8.5);
    assert.equal(AutoMovieMotionEquineGait.GALLOP[0]!.speed, 5);
    assert.equal(AutoMovieMotionEquineGait.GALLOP.at(-1)!.speed, 8);
  });

  test("multi-gait equine table plans walk through gallop transitions up to 8 m/s", () => {
    const table = multiGaitTable();
    const planned = playMovement(
      AutoMovieMotionLegged.plan({
        table,
        body: { withers: 1.6, hip: 0.9, mass: 600 },
        trajectory: {
          start: { x: 0, z: 0, heading: 0 },
          legs: [
            { kind: "straight", length: 12 },
            { kind: "straight", length: 16 },
            { kind: "straight", length: 30 },
            { kind: "straight", length: 40 },
          ],
          cruise: 8,
          speeds: [1.6, 3.4, 5.5, 8],
          acceleration: 1.2,
          deceleration: 1.2,
          startSpeed: 1.6,
        },
      }),
    );
    assert.ok(planned.success, planned.success ? undefined : JSON.stringify(planned.errors));
    const instants = planned.value.bodies[0]!.instants.map((i) => i.name);
    assert.ok(instants.includes("gait:walk-trot"), `missing walk-trot in ${instants.filter((n) => n.startsWith("gait:"))}`);
    assert.ok(instants.includes("gait:trot-canter"), `missing trot-canter in ${instants.filter((n) => n.startsWith("gait:"))}`);
    assert.ok(instants.includes("gait:canter-gallop"), `missing canter-gallop in ${instants.filter((n) => n.startsWith("gait:"))}`);
  });

  test("multi-gait equine table drives the horse rig through a steady 8 m/s gallop", () => {
    const table = multiGaitTable();
    const plan = playMovementRig(
      AutoMovieMotionLegged.move({
        model: HORSE.reference,
        table,
        ground: { type: "plane", height: 0 },
        trajectory: {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 16 }],
          cruise: 8,
          startSpeed: 8,
          endSpeed: 8,
        },
      }),
      HORSE,
    );
    assert.ok(Math.abs(plan.end - 2) < 1e-6);
    assert.ok(Math.abs(plan.pose(1).root.position.z - 8) <= 0.005);
    const times = readRig.times(0.2, 1.8, 801);
    const down = (hoof: string, time: number): boolean => readRig.effector(plan, hoof, time).y <= 0.005;
    const hooves = ["leftFore", "rightFore", "leftHind", "rightHind"];
    // A gallop is one suspension a stride and never four hooves down.
    assert.ok(times.some((time) => hooves.every((hoof) => !down(hoof, time))), "no suspension");
    assert.ok(times.every((time) => hooves.some((hoof) => !down(hoof, time))), "four hooves down");
    // A planted hoof keeps its place on the ground while the body passes over it.
    for (const hoof of hooves) for (const [i, time] of times.slice(1).entries())
      if (down(hoof, time) && down(hoof, times[i]!))
        assert.ok(readRig.meets(readRig.effector(plan, hoof, time), readRig.effector(plan, hoof, times[i]!), 0.005), hoof);
  });

  test("the trailing hind lands at the author's share of the gallop stride after the leading fore", () => {
    for (const gallopHind of [0.42, 0.5]) {
      const planned = playMovement(AutoMovieMotionLegged.plan({
        table: { ...multiGaitTable(gallopHind), order: ["gallop"] },
        body: { withers: 1.6, hip: 0.9, mass: 600 },
        trajectory: {
          start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 16 }],
          cruise: 8, startSpeed: 8, endSpeed: 8,
        },
      }));
      if (!planned.success) assert.fail(JSON.stringify(planned.errors));
      const on = (hoof: string, after: number): number =>
        planned.value.bodies[0]!.instants.find(({ name, time }) => name.startsWith(hoof + "On") && time > after)!.time;
      const first: number = on("leftFore", 0.5);
      const stride: number = on("leftFore", first) - first;
      const share = (hoof: string): number => (on(hoof, first) - first) / stride;
      assert.ok(Math.abs(stride - 0.393) < 1e-6, `stride ${stride}`);
      assert.ok(Math.abs(share("rightHind") - gallopHind) < 1e-6);
      assert.ok(Math.abs(share("leftHind") - gallopHind - AutoMovieMotionEquineGait.GALLOP_PAIRS.hind) < 1e-6);
      assert.ok(Math.abs(share("rightFore") - AutoMovieMotionEquineGait.GALLOP_PAIRS.fore) < 1e-6);
    }
  });
});
