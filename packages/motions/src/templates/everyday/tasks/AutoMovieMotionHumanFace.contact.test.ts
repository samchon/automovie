import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanInput,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { heldPose, humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanFace as Face } from "./AutoMovieMotionHumanFace";

const location = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.contact.test.ts",
  line: 33, column: 10,
};
// A common test clock isolates changes to the contact interval.
const visit = { approach: 1, recover: 1 };
type Prop = IAutoMovieMotionPerformance.IProp;

function prepare(play: IAutoMovieMotionHumanPlay, props: Prop[] = [], seed?: string) {
  const actor = humanPerformer(location, "a", [play]);
  return motionSession().motion.author.prepare({
    type: "performance", location, id: "contact", props,
    performers: [seed === undefined ? actor : { ...actor, seed }],
  }, { frames: [{ type: "joint", performer: "a", path: ["rightHand"] }] });
}

function success(result: ReturnType<typeof prepare>): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function clock(reader: IAutoMoviePerformanceReader, play: IAutoMovieMotionHumanPlay, arrival: string, dwell: number) {
  const action = reader.actions[0]!;
  function event(name: string): number {
    const matches = action.events.filter((item) => item.name === name);
    assert.equal(matches.length, 1, name);
    return matches[0]!.filmSecond;
  }
  const ready = event("ready");
  const relax = event("relax");
  const strokeEnd = event("strokeEnd");
  assert.equal(action.decisive, ready);
  assert.equal(event(arrival), ready);
  assert.equal(event("contact"), ready);
  assert.equal(event("strokeStart"), ready);
  assert.equal(event("taskEnd"), strokeEnd);
  assert.equal(event("release"), relax);
  assert.ok(nclose(relax - strokeEnd, dwell));
  assert.ok(ready > 0 && ready <= strokeEnd && relax < action.interval.end);
  for (const target of ["stand", "walk", "gesture", "putDown"] as const)
    assert.deepEqual(play.law.policy.interrupts?.[target]?.[0]?.window, { start: "relax", end: 1 });
  return { ready, relax, strokeEnd };
}

for (const [contact, hand, region, hold, arrival] of [
  ["touch", "right", "nose", 1, "atFace"],
  ["cover", "left", "cheekLeft", 1.2, "atFace"],
  ["cover", "left", "cheekLeft", 0.8, "contact"],
  ["wipe", "right", "mouth", 0.6, "atFace"],
  ["wipe", "right", "mouth", 0.8, "atFace"],
] as const) {
  test(`${contact} keeps the ${region} contact through a ${hold} second dwell`, () => {
    const play = Face.handToFace({
      ...visit, hand, region, hold, arrival, contact, strokeSeconds: contact === "wipe" ? 1 : 0,
    });
    const reader = success(prepare(play, [], "touch-replay"));
    const { ready, relax } = clock(reader, play, arrival, hold);
    const contacts = reader.contacts.filter(({ part }) => part === "leftHand" || part === "rightHand");
    assert.equal(contacts.length, 1);
    const window = contacts[0]!;
    assert.equal(window.part, `${hand}Hand`);
    assert.ok(window.support.kind === "person" && window.support.subject === "a" && window.support.region === region);
    assert.ok(nclose(window.start, ready) && nclose(window.end, relax));
    assert.deepEqual(reader.custody, []);
    if (contact !== "touch") return;
    const alternate = clock(success(prepare(play, [], "touch-other")), play, arrival, hold);
    assert.equal(alternate.ready, ready);
    const wrist = (at: number) => readPerformance(reader, at).performers[0]!.frames[0]!.world;
    const original = wrist(ready);
    wrist(relax);
    wrist(0);
    const replay = wrist(ready);
    assert.ok(vclose(original.translation, replay.translation) && qclose(original.rotation, replay.rotation));
  });
}

function object(id: "cup" | "phone" | "bag"): Prop {
  const compiler = motionSession();
  const human: IAutoMovieHumanInput = analyticHuman({ id: "a-body", location });
  const length = compiler.model.product(human, { type: "bodyMeasure", name: "hand" });
  if (!length.success) assert.fail(JSON.stringify(length.errors));
  const entry = compiler.motion.author.prepare({
    type: "performance", location, id: "entry", performers: [humanPerformer(location, "a", [heldPose("origin", 1)])],
  }, { frames: [
    { type: "joint", performer: "a", path: ["rightHand"] },
    { type: "site", performer: "a", path: ["palmRight"] },
    { type: "site", performer: "a", path: ["gripRight"] },
  ] });
  if (!entry.success) assert.fail(JSON.stringify(entry.errors));
  const frames = readPerformance(entry.value, 0).performers[0]!.frames;
  function frame(index: number) {
    const { translation, rotation } = frames[index]!.world;
    return { position: translation, rotation };
  }
  const local = Rigid.prepareRelative(frame(0));
  const palm = local(frame(1)).position;
  const grip = local(frame(2));
  const rimHeight = 0.055;
  const radius = 0.035;
  const yaw = 20;
  const radians = yaw * Math.PI / 180;
  const x = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const carried = id === "cup" ? {
    position: {
      x: grip.position.x + Math.sin(radians) * rimHeight,
      y: grip.position.y - 0.2 * length.value + radius,
      z: grip.position.z + 0.4 * length.value - Math.cos(radians) * rimHeight,
    },
    rotation: Q.multiply(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-yaw), x(90)),
  } : movementRig.ORIGIN;
  const handle = Rigid.prepareRelative(carried)(grip);
  const scale = { x: 1, y: 1, z: 1 };
  const sites: IAutoMovieAffordance[] = [{
    id: "grip", kind: "handle", extent: null,
    frame: { translation: handle.position, rotation: handle.rotation, scale },
  }];
  if (id === "cup") sites.push({
    id: "lip", kind: "surface", extent: null,
    frame: { translation: { x: 0, y: rimHeight, z: radius }, rotation: movementRig.ORIGIN.rotation, scale },
  });
  if (id === "phone") sites.push({
    id: "screen", kind: "surface", extent: null,
    frame: { translation: { x: palm.x, y: palm.y - 0.025, z: palm.z + 0.006 }, rotation: x(180), scale },
  });
  const model = movementModel(movementRig.entity(id + "-model", [
    movementRig.bone("frame", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ], { sites: sites.map((affordance) => ({ id: affordance.id, link: "frame", affordance })) }));
  return {
    id, location, frame: movementRig.ORIGIN, subject: model.declaration, points: {},
    held: { subject: "a", side: "right", site: "grip" },
  };
}

// Drinking transport and dwell from Alt Murphy et al. (2006), Table 2.
// https://doi.org/10.1186/1743-0003-3-18
for (const [prop, site, contact, region, arrival, hold, transport] of [
  ["cup", "lip", "drink", "mouth", "atMouth", 1.71, { approach: 1.15, recover: 1.77 }],
  ["phone", "screen", "phone", "earRight", "atEar", 3, visit],
] as const) {
  test(`${prop} stays in the same grip and its mime preserves the contact clock`, () => {
    const input = { ...transport, hand: "right", region, contact, arrival, hold, strokeSeconds: 0 } as const;
    const play = Face.handToFace({ ...input, prop, site });
    const reader = success(prepare(play, [object(prop)]));
    const window = clock(reader, play, arrival, hold);
    const end = reader.actions[0]!.interval.end;
    if (contact === "drink") {
      assert.ok(window.ready >= 1.15 - 1e-9);
      assert.ok(end - window.relax >= 1.77 - 1e-9);
    }
    assert.ok(reader.contacts.some((item) => item.part === "rightHand" && item.kind === "grip" &&
      item.support.kind === "prop" && item.support.subject === prop && nclose(item.start, 0) && nclose(item.end, end)));
    assert.equal(reader.custody.length, 1);
    const grip = reader.custody[0]!;
    assert.equal(grip.prop, prop);
    assert.equal(grip.site, "gripRight");
    assert.equal(grip.carrier, "a");
    assert.equal(grip.interval.start, 0);
    assert.equal(grip.interval.end, end);
    const mime = Face.handToFace(input);
    const mimed = success(prepare(mime));
    assert.deepEqual(clock(mimed, mime, arrival, hold), window);
    assert.deepEqual(mimed.custody, []);
    const busy = prepare(mime, [object("bag")]);
    assert.equal(busy.success, false);
    assert.ok(busy.errors.some((error) => error.kind === "conflict" && error.value === "right" &&
      error.segments.slice(-3).join(".") === "require.free.0"));
  });
}

test("an occupied hand, a wrong grip and negative intervals refuse independently", () => {
  const wipe = { ...visit, contact: "wipe", region: "mouth", hand: "right",
    arrival: "atFace", strokeSeconds: 1, hold: 0 } as const;
  const busy = prepare(Face.handToFace({ ...wipe, contact: "cover", region: "cheekRight", hold: 1.2 }), [object("bag")]);
  assert.equal(busy.success, false);
  assert.ok(busy.errors.some((error) => error.kind === "conflict" && error.value === "right" &&
    error.segments.slice(-3).join(".") === "require.free.0"));
  const wrong = prepare(Face.handToFace({
    ...visit, contact: "phone", hand: "left", prop: "phone", site: "screen", region: "earLeft", arrival: "atEar", hold: 3, strokeSeconds: 0,
  }), [object("phone")]);
  assert.equal(wrong.success, false);
  assert.ok(wrong.errors.some((error) => error.kind === "participant" && error.value === "phone" &&
    error.segments.slice(-3).join(".") === "require.held.0"));
  for (const [field, index] of [["hold", 2], ["strokeSeconds", 1]] as const) {
    const negative = prepare(Face.handToFace({ ...wipe, [field]: -0.01 }));
    assert.equal(negative.success, false);
    assert.ok(negative.errors.some((error) => error.kind === "parameter" && error.domain === "compiler" && error.producer === "motion.phase" &&
      error.segments.slice(-3).join(".") === `phases.${index}.length`));
  }
  const play = Face.handToFace(wipe);
  const window = clock(success(prepare(play)), play, "atFace", 0);
  assert.ok(window.strokeEnd > window.ready);
});

/**
 * A photograph declares the camera presentation its earlier pickup must hold.
 *
 * Scenarios:
 * 1. The presentation names the grip, screen, lens and support the
 *    photograph itself uses, with the authored camera and target.
 * 2. The framing target stays the authored reference and is not read.
 * 3. The holding hand is declared only when the author names one.
 */
test("A photograph declares its camera presentation without reading it", () => {
  let reads: number = 0;
  const target: IAutoMovieMotionFrameTarget = new Proxy(
    { type: "site", entity: "gil", site: "face" } as const,
    {
      get(source, key, receiver): unknown {
        ++reads;
        return Reflect.get(source, key, receiver);
      },
    },
  );
  const playing = Face.photographPlaying({ ...visit, hold: 0.8, prop: "camera", target });
  assert.equal(reads, 0);
  assert.equal(playing.name, "photograph");
  const stages = playing.binding?.groups?.task;
  assert.equal(stages?.length, 3);
  const aiming = stages![1]!;
  assert.ok(aiming.type === "sided");
  assert.deepEqual(aiming.by, { type: "holder", prop: "camera" });
  for (const side of [aiming.left, aiming.right]) {
    assert.ok(side.type === "aim");
    assert.equal(side.props.target, target);
  }
  assert.equal(playing.presentation?.aim.target, target);
  assert.deepStrictEqual(
    { ...playing.presentation, aim: { ...playing.presentation?.aim, target: null } },
    {
      prop: "camera",
      handle: "grip",
      point: "screen",
      aim: { site: "lens", target: null },
      other: "support",
    },
  );
  assert.equal(reads, 0);
  assert.equal(
    Face.photographPlaying({ ...visit, hold: 0.8, prop: "camera", target, hand: "left" }).presentation?.side,
    "left",
  );
});
