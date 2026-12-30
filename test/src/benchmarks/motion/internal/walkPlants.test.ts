import type { IAutoMovieStaging, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { SDK_STAGE_TOLERANCE } from "./SDK_STAGE_TOLERANCE.ts";
import { compareWalkPlants } from "./compareWalkPlants.ts";
import { digestValue } from "./digestValue.ts";
import { measureWalkPatch } from "./measureWalkPatch.ts";
import { sdkFrames } from "./sdkFrames.ts";
import { walkPlantCases } from "./walkPlantCases.ts";

const outline = [{ x: -0.03, z: -0.04 }, { x: 0.03, z: -0.04 }, { x: 0.03, z: 0.04 }, { x: -0.03, z: 0.04 }];
const zero = { x: 0, y: 0, z: 0 };
const close = (a: number, b: number) => assert(Math.abs(a - b) < 1e-10, a + " versus " + b);

function reading(second: number, x: number, yaw: number, pitch = 0) {
  const half = yaw * Math.PI / 360;
  const bend = pitch * Math.PI / 360;
  const rotation = {
    x: Math.sin(bend) * Math.cos(half), y: Math.sin(half) * Math.cos(bend),
    z: -Math.sin(half) * Math.sin(bend), w: Math.cos(half) * Math.cos(bend),
  };
  const foot = { frame: { position: { ...zero, x }, rotation }, velocity: () => zero };
  const support = { frame: { position: zero, rotation: { ...zero, w: 1 } }, velocity: () => zero };
  return { second, side: "right" as const, foot, support };
}

test("a returning sole separates horizontal travel from the largest same-corner displacement", () => {
  const first = reading(0, 0, 0);
  const result = measureWalkPatch(outline, [first, reading(0.2, 0.012, 0), reading(0.4, 0, 0)]);
  close(result.travel, 0.024);
  close(result.origin, 0.012);
  close(result.slip, 0.012);
  close(result.witness.rotation.x, 0);
  close(result.witness.last.second, 0.2);
  for (const distance of result.distances) close(distance, 0.024);
});

test("pure yaw across the wrap moves a corner without moving the origin", () => {
  const result = measureWalkPatch(outline, [reading(0, 0, 175), reading(1, 0, -175)]);
  close(result.turn, 10);
  close(result.witness.yaw, 10);
  close(result.origin, 0);
  close(result.slip, 0.1 * Math.sin(5 * Math.PI / 180));
  close(result.witness.residual, 0);
});

test("the slip witness uses the same material point and both sides of a cut", () => {
  const from = { ...reading(0.5, 0, 0), side: "left" as const };
  const to = reading(0.5, 0.01, 10);
  const { witness, slip } = measureWalkPatch(outline, [from, to]);
  assert.equal(witness.first.side, "left");
  assert.equal(witness.last.side, "right");
  close(witness.translation.x, 0.01);
  const p = outline[witness.corner]!;
  const angle = Math.PI / 18;
  const dx = p.x * (Math.cos(angle) - 1) + p.z * Math.sin(angle);
  const dz = p.z * (Math.cos(angle) - 1) - p.x * Math.sin(angle);
  close(witness.rotation.x, dx);
  close(witness.rotation.z, dz);
  close(slip, Math.hypot(0.01 + dx, dz));
});

test("a rocking pad has a stationary pivot, a moving low edge and signed penetration", () => {
  const last = reading(1, 0, 0, 10);
  const foot = { ...last.foot, velocity: ({ y, z }: IAutoMovieVector3) => ({ x: 0, y: -z, z: y }) };
  const result = measureWalkPatch(outline, [reading(0, 0, 0), { ...last, foot }]);
  const radians = 10 * Math.PI / 180;
  close(result.slip, 0.04 * (1 - Math.cos(radians)));
  close(result.lowest, -0.04 * Math.sin(radians));
  close(result.highest, -result.lowest);
  close(result.deepest.pivot.z, 0);
  assert.deepEqual(result.deepest.bearing.map((p) => p.index), [2, 3]);
  close(result.deepest.bearing[0]!.velocity.z, result.lowest);
});

test("a sole riding a rotating carrier has zero relative material speed and slip", () => {
  const samples = [0, 1].map((second) => {
    const sample = reading(second, 0, second * 90);
    const velocity = ({ x, z }: IAutoMovieVector3) => ({ x: z, y: 0, z: -x });
    const position = second ? { ...zero, z: -1 } : { ...zero, x: 1 };
    return { ...sample,
      support: { frame: sample.foot.frame, velocity },
      foot: { frame: { ...sample.foot.frame, position }, velocity },
    };
  });
  const result = measureWalkPatch(outline, samples);
  close(result.slip, 0);
  close(result.turn, 0);
  close(result.fastest.speed, 0);
});

test("the closing walk holds only the four landing yaws and keeps the floor and subject fixed", () => {
  const layouts = walkPlantCases();
  const floor = layouts[0]!.requests[0]!.staging.bodies[0];
  for (const { layout, requests } of layouts) {
    const original = requests[0]!.staging;
    const held = requests.find(({ name }) => name === "held")!.staging;
    assert.equal(requests.some(({ name }) => name === "reverse"), layout === "pair");
    for (const { goals, name, staging } of requests) {
      assert.deepEqual(staging.bodies[0], floor);
      assert.deepEqual(goals.at(-1), {
        id: "person-1", x: layout === "solo" ? 0 : 1.5, z: name === "distance" ? 1.3 : 1.25,
      });
    }
    const before = touches(original);
    const after = touches(held);
    assert.equal(before.length, 9);
    assert.deepEqual(after.filter((touch, i) => touch !== before[i]).map((touch) => touch.id),
      ["touch3", "touch5", "touch7", "touch8"]);
    for (const [i, touch] of after.entries())
      if (touch !== before[i])
        assert.deepEqual(touch, { ...before[i], hold: { ...before[i]!.hold, turnY: { type: "held", value: 0 } } });
  }
});

function touches(staging: IAutoMovieStaging) {
  const group = staging.statements.at(-1);
  assert(group?.type === "group");
  const way = group.statements.find(({ id }) => id === "way");
  assert(way?.type === "group");
  return way.statements.filter((s) => s.type === "relation");
}

test("public readers preserve a fixed plant across translation, a neighbour, an edit and undo", () => {
  const cases = walkPlantCases().map(({ layout, requests }) => ({
    layout, declarations: [],
    requests: requests.filter(({ name }) => name === "original" || name === "distance" || name === "reverse")
      .map(({ name, goals, staging }) => ({ name, goals, staging: placeFeet(staging, goals) })),
  }));
  const rows = [...compareWalkPlants(cases)];
  assert.equal(rows.length, 18);
  for (const row of rows) {
    const { playback, findings } = row.observation;
    assert(playback, JSON.stringify(findings));
    assert.equal(playback.actors.length, row.layout === "pair" ? 2 : 1);
    for (const { finish, plants, drift } of playback.actors) {
      assert.equal(finish.length, 4);
      for (const point of finish) {
        assert(Math.abs(point.dx) <= SDK_STAGE_TOLERANCE.distance);
        assert(Math.abs(point.dz - 0.01) <= SDK_STAGE_TOLERANCE.distance);
        assert(point.missed);
      }
      assert(Math.abs(drift.z) <= SDK_STAGE_TOLERANCE.distance);
      assert.equal(plants.length, 1);
      assert.equal(plants[0]!.wrongSide, 0);
      assert.equal(plants[0]!.part, "rightSole");
      assert(plants[0]!.measurement!.slip <= SDK_STAGE_TOLERANCE.distance);
    }
    if (row.phase === "fresh") {
      assert.deepEqual(row.expected, row.observation);
      assert.equal(digestValue(row.expected), digestValue(row.observation));
      if (row.layout !== "solo") {
        assert(row.local && row.local.metres <= SDK_STAGE_TOLERANCE.distance);
        assert(row.local.degrees <= SDK_STAGE_TOLERANCE.angle);
      }
    }
    if (row.phase === "undo") {
      assert.deepEqual(row.observation, row.expected);
      assert.equal(digestValue(row.observation), digestValue(row.expected));
      assert(row.oldReaderStable);
    }
  }
});

test("public playback distinguishes yaw about a fixed origin from a sole carried through the same turn", () => {
  const { goals, staging } = walkPlantCases()[1]!.requests[0]!;
  const requests = (["original", "twist", "ride"] as const).map((name) => ({
    name, goals, staging: placeFeet(staging, goals, name),
  }));
  for (const row of compareWalkPlants([{ layout: "translated", declarations: [], requests }])) {
    if (row.phase === "undo") continue;
    const plant = row.observation.playback?.actors[0]?.plants[0]?.measurement;
    assert(plant, JSON.stringify(row.observation.findings));
    const twist = row.name === "twist";
    assert(plant.origin <= SDK_STAGE_TOLERANCE.distance);
    assert(Math.abs(plant.turn - (twist ? 10 : 0)) <= SDK_STAGE_TOLERANCE.angle);
    const chord = twist ? 0.1 * Math.sin(5 * Math.PI / 180) : 0;
    assert(Math.abs(plant.slip - chord) <= SDK_STAGE_TOLERANCE.distance);
    if (twist) assert(plant.fastest.speed > 0.01);
    else assert(plant.fastest.speed < 0.001);
    if (row.name === "ride") {
      const at = row.observation.playback!.actors[0]!.finish[0]!;
      assert(Math.hypot(at.dx, at.dz) > 0.05);
    }
  }
});

/** One rigid foot per actor isolates the reader from the cost and feasibility of a whole walk. */
function placeFeet(
  stage: IAutoMovieStaging,
  goals: readonly { id: string; x: number; z: number }[],
  mode: "original" | "ride" | "twist" = "original",
): IAutoMovieStaging {
  const { beside, on, facing, moment } = sdkFrames;
  const order = stage.bodies.slice(1).map((body) => goals.find(({ id }) => id === body.id)!);
  const floor = stage.bodies[0]!;
  const ride = mode === "ride";
  const during = { type: "interval" as const, from: moment("start"), to: null };
  const turnY = { type: "held" as const, value: { keys: [
    { at: moment("start"), value: 0, rate: 0 },
    { at: moment("start", 0.5), value: 10, rate: 0 },
    { at: moment("start", 1), value: 0, rate: 0 },
  ] } };
  return {
    ...stage, end: moment("start", 1),
    bodies: [floor, ...(ride ? [{ id: "carrier", rig: floor.rig }] : []), ...order.map(({ id }) => ({
      id, rig: {
        type: "rig" as const, id,
        links: [{ id: "foot", mass: null, solids: [] }],
        sites: [{
          id: "rightSole", on: { type: "link" as const, id: "foot", frame: facing(on(id)).by },
          surface: { type: "patch" as const, outline },
        }],
      },
    }))],
    statements: [stage.statements[0]!, ...(ride ? [{
      type: "relation" as const, id: "turn", during, meet: "frames" as const,
      a: on("floor", "top"), b: on("carrier", "top"), hold: { turnY },
    }] : []), ...order.map(({ id, x, z }) => ({
      type: "group" as const, id: id + "Walks",
      statements: [
        { type: "instant" as const, id: "stands", at: { type: "second" as const, second: 0.75 } },
        {
          type: "relation" as const, id: "touch8", during, meet: "frames" as const,
          a: beside(on(ride ? "carrier" : "floor", "top"), { x, z: z + 0.01 }),
          b: facing(on(id, "rightSole")), hold: mode === "twist" ? { turnY } : {},
        },
      ],
    }))],
  };
}
