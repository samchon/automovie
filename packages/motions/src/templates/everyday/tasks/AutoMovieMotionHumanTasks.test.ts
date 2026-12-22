import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { placedRig } from "../../../internal/test/motions/placedRig";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTasks as Tasks } from "./AutoMovieMotionHumanTasks";

const location = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts",
  line: 79, column: 14,
};
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;

function cue(action: IAutoMoviePerformanceReader.IAction, name: string, seconds: number) {
  const events = action.events.filter((event) => event.name === name);
  assert.equal(events.length, 1, name);
  assert.ok(nclose(events[0]!.filmSecond - action.entry, seconds, 1e-12), name);
  return events[0]!.filmSecond;
}

test("two carriers keep their individual grips on a single shared load", () => {
  const compiler = motionSession();
  const body: IAutoMovieHumanInput = analyticHuman({ id: "front-body", location });
  function measure(name: "shoulderHalfWidth" | "waistHeight" | "shoulderHeight") {
    const result = compiler.model.product(body, { type: "bodyMeasure", name });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }
  const separation: number = 0.68;
  const shoulder: number = measure("shoulderHalfWidth");
  const gripRadius: number = 0.018;
  const alongPlank: IAutoMovieRigidTransform["rotation"] =
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
  const departure: IAutoMovieRigidTransform = {
    position: {
      x: 0,
      y: (measure("waistHeight") + measure("shoulderHeight")) / 2,
      z: 0.36,
    },
    rotation: IDENTITY,
  };
  const handles: readonly IAutoMovieAffordance[] = [
    {
      id: "front",
      kind: "bar",
      aperture: 2 * gripRadius,
      symmetry: "round",
      extent: null,
      frame: {
        translation: { x: shoulder, y: 0, z: 0 },
        rotation: { x: 0, y: 1, z: 0, w: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    },
    {
      id: "rear",
      kind: "bar",
      aperture: 2 * gripRadius,
      symmetry: "round",
      extent: null,
      frame: {
        translation: { x: separation - shoulder, y: 0, z: 0 },
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
    },
  ];
  const model = movementModel(movementRig.entity("plank-model", [
    movementRig.bone("plank", null, ZERO, { type: "fixed" }),
  ], {
    sites: handles.map((affordance) => ({ id: affordance.id, link: "plank", affordance })),
    bodies: [{
      link: "plank", body: null, parts: [],
      shapes: handles.map(({ id, frame }) => ({
        id, kind: "capsule", material: "wood", radius: gripRadius, halfLength: 0.055,
        transform: { position: frame.translation, rotation: alongPlank },
      })),
    }],
  }));
  const params: Tasks.ICarryWorkLoad = {
    load: "plank",
    frame: { type: "world", transform: { position: ZERO, rotation: IDENTITY } },
    departure,
    arrival: { ...departure, position: { ...departure.position, z: 0.395 } },
    holders: [
      { subject: "front", side: "left", site: "front", start: "start" },
      { subject: "rear", side: "right", site: "rear", start: "start" },
    ],
    travelSeconds: 1.2,
    settleSeconds: 0.3,
  };
  function prepare(
    p: Tasks.ICarryWorkLoad,
    rearRoute?: NonNullable<Tasks.ICarryWorkLoad["route"]>,
  ) {
    const rear = { position: { x: separation, y: 0, z: 0 }, rotation: IDENTITY };
    const rearPlay: Tasks.ICarryWorkLoad = rearRoute === undefined
      ? p
      : { ...p, travelSeconds: undefined, route: rearRoute };
    return motionSession().motion.author.prepare({
      type: "performance", location, id: "carry",
      props: [{ id: "plank", location, frame: departure, subject: model.declaration, points: {} }],
      performers: [
        humanPerformer(location, "front", [Tasks.carryWorkLoad(p)]),
        humanPerformer(location, "rear", [Tasks.carryWorkLoad(rearPlay)], rear),
      ],
    });
  }
  const result = prepare(params);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  for (const [performer, part] of [["front", "leftHand"], ["rear", "rightHand"]]) {
    const action = reader.actions.find((item) => item.performer === performer)!;
    cue(action, "carry", 0);
    assert.equal(action.decisive, cue(action, "carried", 1.2));
    assert.ok(nclose(action.interval.end, 1.5, 1e-12));
    assert.ok(reader.contacts.some((contact) => contact.performer === performer &&
      contact.part === part && contact.kind === "grip" && contact.start === 0 && contact.end === action.interval.end &&
      contact.support.kind === "prop" && contact.support.subject === "plank"));
  }
  const owners = reader.custody.filter((item) => item.prop === "plank");
  assert.equal(owners.length, 1);
  assert.equal(owners[0]!.carrier, "front");
  for (const filmSecond of [0, 1.2, 1.5]) {
    const pose = reader.prop("plank", { filmSecond });
    if (!pose.success) assert.fail(JSON.stringify(pose.errors));
    assert.ok(vclose(pose.value.position, filmSecond === 0 ? departure.position : params.arrival.position));
  }
  const { travelSeconds: _, ...baseCarry } = params;
  const walking = prepare({
    ...baseCarry, arrival: { ...departure, position: { ...departure.position, z: 0.58 } },
    route: {
      target: { type: "world", transform: { position: { x: 0, y: 0, z: 0.22 }, rotation: IDENTITY } },
      steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 },
    },
  }, {
    target: { type: "world", transform: { position: { x: separation, y: 0, z: 0.22 }, rotation: IDENTITY } },
    steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 },
  });
  if (!walking.success) assert.fail(JSON.stringify(walking.errors));
  const front = walking.value.actions.find((item) => item.performer === "front")!;
  const carriedEvent = front.events.find(({ name }) => name === "carried");
  assert.ok(carriedEvent && carriedEvent.filmSecond > 0);
  const carried = carriedEvent.filmSecond;
  assert.ok(front.events.some(({ name, filmSecond }) =>
    name === "lastFootfall" && filmSecond > 0 && filmSecond <= carried + 1e-9));
  const missing = prepare({ ...params, holders: [params.holders[0]!, { ...params.holders[1]!, site: "missing" }] });
  assert.equal(missing.success, false);
  assert.ok(missing.errors.some((error) => error.kind === "affordance" && error.path.includes("holders[1].site")));
  const collapsed = prepare({ ...params, travelSeconds: 0 });
  assert.equal(collapsed.success, false);
  assert.ok(collapsed.errors.some((error) => error.kind === "parameter" && error.path.includes("path[1].time")));
});

function reach(plays: IAutoMovieMotionHumanPlay[], props: IAutoMovieMotionPerformance.IProp[] = []) {
  return motionSession().motion.author.prepare({
    type: "performance", location, id: "reach", props, performers: [humanPerformer(location, "a", plays)],
  }, { frames: ["leftUpperArm", "rightUpperArm", "leftHand", "rightHand"].map((bone) => ({
    type: "joint" as const, performer: "a", path: [bone] as const,
  })) });
}

function entered(play: IAutoMovieMotionHumanPlay) {
  const result = reach([play]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return readPerformance(result.value, result.value.interval.end).performers[0]!.frames;
}

const lying = AutoMovieMotionHumanFloor.lieStill({
  kind: "supine", lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 1,
});

test("the underbody reach uses only the free arm while the back stays supported", () => {
  const shoulder = entered(lying)[1]!.world.translation;
  const play = Tasks.workUnderCar({
    side: "right",
    target: { type: "world", transform: {
      position: { x: shoulder.x - 0.02, y: shoulder.y + 0.37, z: shoulder.z + 0.12 },
      rotation: { x: 1, y: 0, z: 0, w: 0 },
    } },
    approachSeconds: 0.8, holdSeconds: 0.3, withdrawSeconds: 0.8,
  });
  const result = reach([lying, play]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const action = reader.actions[1]!;
  const contact = cue(action, "contact", 0.8);
  cue(action, "withdraw", 1.1);
  assert.equal(action.decisive, contact);
  const before = readPerformance(reader, action.entry).performers[0]!.frames;
  const at = readPerformance(reader, contact).performers[0]!.frames;
  assert.ok(vclose(before[2]!.world.translation, at[2]!.world.translation));
  assert.ok(!vclose(before[3]!.world.translation, at[3]!.world.translation));
  assert.ok(reader.contacts.some((item) => item.part === "back" && item.kind === "lie" &&
    item.start <= action.entry && item.end >= action.interval.end));
  const standing = reach([play]);
  assert.equal(standing.success, false);
  assert.ok(standing.errors.some((error) => "producer" in error && error.producer === "motion.entry" &&
    error.kind === "parameter" && error.value === "a" && error.expected === "a compatible base"));
  const prone = reach([
    AutoMovieMotionHumanFloor.lieDown({ kind: "prone", from: "standing", kneel: 1.2, stage: 1.2, hold: 1 }), play,
  ]);
  assert.equal(prone.success, false);
  assert.ok(prone.errors.some((error) => error.kind === "base" && error.value === "back"));
  const model = movementModel(movementRig.entity("tool-model", [
    movementRig.bone("handle", null, ZERO, { type: "fixed" }),
  ], { sites: [{ id: "grip", link: "handle", affordance: {
    id: "grip", kind: "handle", extent: null,
    frame: { translation: ZERO, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
  } }] }));
  const occupied = reach([lying, play], [{
    location, id: "tool", frame: movementRig.ORIGIN, subject: model.declaration, points: {},
    held: { subject: "a", side: "right", site: "grip" },
  }]);
  assert.equal(occupied.success, false);
  assert.ok(occupied.errors.some((error) => error.kind === "conflict" &&
    error.segments.slice(-3).join(".") === "require.free.0"));
});

test("both palms reach from the supported kneel", () => {
  const kneel = AutoMovieMotionHumanEveryday.kneel({
    kind: "both", knee: "right", step: 0.5, lower: 0.5, settle: 0.5, hold: 1, rise: false, posture: {},
  });
  const shoulders = entered(kneel);
  function target(index: number) {
    const point = shoulders[index]!.world.translation;
    return { type: "world" as const, transform: {
      position: { x: point.x, y: point.y - 0.3, z: point.z + 0.35 }, rotation: IDENTITY,
    } };
  }
  const play = Tasks.cprReach({ leftPalm: target(0), rightPalm: target(1), reachSeconds: 0.5, holdSeconds: 0.25 });
  const result = reach([kneel, play]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const action = reader.actions[1]!;
  const placed = cue(action, "handsPlaced", 0.5);
  const before = readPerformance(reader, action.entry).performers[0]!.frames;
  const at = readPerformance(reader, placed).performers[0]!.frames;
  for (const [index, region] of [[2, "kneeLeft"], [3, "kneeRight"]] as const) {
    assert.ok(!vclose(before[index]!.world.translation, at[index]!.world.translation));
    assert.ok(reader.contacts.some((contact) => contact.region === region &&
      contact.start <= action.entry && contact.end >= action.interval.end));
  }
  const standing = reach([play]);
  assert.equal(standing.success, false);
  assert.ok(standing.errors.some((error) => "producer" in error && error.producer === "motion.entry" &&
    error.kind === "parameter" && error.value === "a" && error.expected === "a compatible base"));
});

test("the casualty reads the moving press throughout the supported window", () => {
  const compiler = motionSession();
  const model = movementModel(movementRig.entity("press-model", [
    movementRig.bone("pad", null, ZERO, { type: "fixed" }),
  ]));
  const registered = compiler.replace([model.declaration]);
  if (!registered.success) assert.fail(JSON.stringify(registered.errors));
  const rest = compiler.motion.author.prepare({
    type: "performance", location, id: "patient-entry", performers: [humanPerformer(location, "a", [lying])],
  }, { frames: [{ type: "site", performer: "a", path: ["sternum"] }] });
  if (!rest.success) assert.fail(JSON.stringify(rest.errors));
  const start = rest.value.interval.end;
  const point = readPerformance(rest.value, start).performers[0]!.frames[0]!.world.translation;
  const end = start + 1.25;
  const frame = { position: { ...point, y: point.y + 0.025 * start }, rotation: IDENTITY };
  const press = placedRig(location, "press", model, end, frame);
  const response = Tasks.cprChestResponse({ by: { type: "root", entity: "press" }, depth: 0.025, seconds: 1.25 });
  const result = compiler.motion.author.prepare({
    type: "performance", location, id: "moving-press",
    performers: [humanPerformer(location, "a", [lying, response]), {
      ...press, actions: [{
        ...press.actions[0]!,
        bindings: [{ type: "movement", name: "rig", value: {
          type: "entity", model: model.reference, start: 0, end,
          course: { type: "translation", frame, velocity: { x: 0, y: -0.025, z: 0 } },
        } }],
      }],
    }],
  }, { frames: [{ type: "site", performer: "a", path: ["sternum"] }] });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const action = reader.actions.find((item) => item.action === response.name)!;
  assert.equal(cue(action, "compressionWindow", 0), start);
  assert.equal(action.interval.end, end);
  assert.ok(reader.contacts.some(({ part, kind, start, end }) =>
    part === "back" && kind === "lie" && start <= action.entry && end >= action.interval.end));
  for (const second of [start, start + 0.5, start + 1, end]) {
    const sample = readPerformance(reader, second);
    const sternum = sample.performers.find((item) => item.id === "a")!.frames[0]!.world.translation;
    const pad = sample.performers.find((item) => item.id === "press")!.root.position;
    assert.ok(nclose(pad.y, point.y - 0.025 * (second - start), 1e-12));
    assert.ok(nclose(sternum.y, Math.max(pad.y, point.y - 0.025), 1e-12));
  }
});
