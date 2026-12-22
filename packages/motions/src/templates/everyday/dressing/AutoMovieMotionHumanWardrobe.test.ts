import {
  AutoMovieArchetypeFingerRing,
  AutoMovieArchetypeHandcuffs,
  AutoMovieArchetypeStageJacket,
} from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { heldPose, humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanWardrobe as Wardrobe } from "./AutoMovieMotionHumanWardrobe";

const location = {
  file: "packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts",
  line: 49, column: 10,
};
const ONE = { x: 1, y: 1, z: 1 };
const { position: ZERO, rotation: IDENTITY } = movementRig.ORIGIN;
type Prop = IAutoMovieMotionPerformance.IProp;

// The dressing fixture's direct placement and one-second stages.
const placement = { setback: 0, retreat: 0.5 };
const visit = { approach: 1, recover: 1 };
const jacket = {
  location, id: "jacket-model", width: 0.39, depth: 0.3, length: 0.48, mass: 0.46,
  sleeveWidth: 0.19, sleeveLength: 0.04, zipTravel: 0.15,
};

function prepare(plays: IAutoMovieMotionHumanPlay[], props: Prop[], partner?: number) {
  const actors = [{ ...humanPerformer(location, "a", plays), seed: "headwear" }];
  const other = partner === undefined ? [] : [humanPerformer(location, "b", [heldPose("wait", 3)], {
    position: { x: 0, y: 0, z: partner }, rotation: IDENTITY,
  })];
  const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [];
  if (partner !== undefined && props.some((item) => item.id === "cuffs"))
    frames.push({ type: "site", performer: "b", path: ["wristLeft"] });
  return motionSession().motion.author.prepare({
    type: "performance", location, id: "dressing", props, performers: [...actors, ...other],
  }, { frames });
}

function success(result: ReturnType<typeof prepare>): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(reader: IAutoMoviePerformanceReader, name: string): number {
  const event = reader.actions.find((item) => item.performer === "a")!.events.find((item) => item.name === name);
  assert.ok(event, name);
  return event.filmSecond;
}

function loose({ held, ...prop }: Prop): Prop {
  assert.ok(held);
  return prop;
}

function collar(entity: string) {
  return { type: "offset" as const, of: { type: "link" as const, entity, link: "neck" as const },
    transform: movementRig.ORIGIN };
}

test("the jacket seats its wear socket at the neck on the selected hand's clock", () => {
  const seat = Wardrobe.prepareJacketSeat({
    prop: "jacket", hand: "left", seat: collar("a"), ...placement,
    start: "ready", worn: "on", end: "recovered",
  });
  assert.ok(seat.type === "custodyPlace");
  assert.equal(seat.props.prop, "jacket");
  assert.equal(seat.props.side, "left");
  assert.equal(seat.props.start, "ready");
  assert.equal(seat.props.time, "on");
  assert.equal(seat.props.end, "recovered");
  assert.equal(seat.props.via, "wear");
  assert.equal(seat.props.target.type, "wear");
  assert.deepEqual(seat.props.target.on, { type: "link", link: "chest" });
  assert.deepEqual(seat.props.target.seat, collar("a"));
  const other = Wardrobe.prepareJacketSeat({
    prop: "coat", seat: collar("a"), ...placement, start: "a", worn: "b", end: "c",
  });
  assert.ok(other.type === "sided");
  assert.deepEqual(other.by, { type: "holder", prop: "coat" });
  assert.ok(other.right.type === "custodyPlace");
  assert.equal(other.right.props.time, "b");
  assert.notDeepEqual(other, seat);
});

function headwear(item: "hat" | "glasses", side: AutoMovieHumanSide) {
  const origin = motionSession().motion.author.prepare({
    type: "performance", location, id: "origin",
    performers: [humanPerformer(location, "a", [heldPose("rest", 1)])],
  }, { frames: [
    { type: "joint", performer: "a", path: [`${side}Hand`] },
    { type: "site", performer: "a", path: [side === "right" ? "gripRight" : "gripLeft"] },
  ] });
  if (!origin.success) assert.fail(JSON.stringify(origin.errors));
  const frames = readPerformance(origin.value, 0).performers[0]!.frames;
  const hand = frames[0]!.world.translation;
  const socket = frames[1]!.world;
  const frame = {
    position: { x: hand.x + (side === "right" ? 0.12 : -0.02), y: hand.y + 0.14, z: hand.z + 0.1 },
    rotation: IDENTITY,
  };
  const local = Rigid.prepareRelative(frame)({ position: socket.translation, rotation: socket.rotation });
  const hat = item === "hat";
  const sites: IAutoMovieAffordance[] = [
    { id: "hold", kind: "handle", extent: null,
      frame: { translation: local.position, rotation: local.rotation, scale: ONE } },
    { id: "wear", kind: "socket", extent: null, frame: {
      translation: hat ? { x: 0, y: 0.1, z: 0 } : ZERO,
      rotation: hat ? { x: 1, y: 0, z: 0, w: 0 }
        : { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      scale: ONE,
    } },
  ];
  const model = movementModel(movementRig.entity(item + "-model", [
    movementRig.bone("frame", null, ZERO, { type: "fixed" }),
  ], {
    sites: sites.map((affordance) => ({ id: affordance.id, link: "frame", affordance })),
    bodies: hat ? [{ link: "frame", body: null, parts: [], shapes: [{
      id: "brim", material: "felt", kind: "box", transform: movementRig.ORIGIN,
      halfExtents: { x: 0.14, y: 0.002, z: 0.14 },
    }] }] : [],
  }));
  return AutoMovieMotionHumanObject.prop({
    location, id: item, frame, subject: model.declaration, held: { subject: "a", side, site: "hold" },
  });
}

for (const [item, hand, region] of [
  ["hat", "right", "crown"], ["glasses", "left", "noseBridge"],
] as const) {
  test(`${item} transfers from the carrying hand to the head at stroke`, () => {
    const prop = headwear(item, hand);
    const dress = item === "hat" ? Wardrobe.dressHat : Wardrobe.dressGlasses;
    const play = dress({
      ...visit, ...placement, prop: item, stroke: 1, hold: 1,
      ready: { type: "offset", of: { type: "site", site: region }, axes: "world",
        transform: { position: { x: 0, y: 0, z: 0.1 }, rotation: IDENTITY } },
    });
    const reader = success(prepare([play], [prop]));
    const action = reader.actions[0]!;
    const ready = cue(reader, "ready");
    const stroke = cue(reader, "stroke");
    const relax = cue(reader, "relax");
    assert.equal(play.law.policy.family, "dress");
    assert.equal(action.decisive, stroke);
    assert.ok(0 < ready && ready <= stroke && stroke < relax && relax < action.interval.end);
    assert.equal(cue(reader, "strokeStart"), ready);
    const grip = reader.contacts.find((c) => c.kind === "grip" && c.part === `${hand}Hand` &&
      c.support.kind === "prop" && c.support.subject === item);
    assert.ok(grip && nclose(grip.start, 0, 1e-6) && nclose(grip.end, stroke, 1e-6));
    const worn = reader.custody.filter((entry) => entry.prop === item && entry.bone === "head");
    assert.equal(worn.length, 1);
    assert.ok(nclose(worn[0]!.interval.start, stroke, 1e-6));
    for (const family of ["stand", "walk"] as const)
      assert.equal(play.law.policy.interrupts?.[family]?.[0]?.window.start, "relax");
    const unheld = prepare([play], [loose(prop)]);
    assert.equal(unheld.success, false);
    assert.ok(unheld.errors.some((error) => error.kind === "participant" && error.value === item));
  });
}

function slider(side: AutoMovieHumanSide): Prop {
  const subject = AutoMovieArchetypeStageJacket.create({ ...jacket, zipTravel: 0.12 });
  const sites = motionSession().model.product(subject, { type: "affordances" });
  if (!sites.success) assert.fail(JSON.stringify(sites.errors));
  const zip = sites.value.find((item) => item.id === "zip");
  assert.ok(zip);
  const local = zip.frame.translation;
  const position = { x: side === "left" ? 0.3 : -0.3, y: 1.1, z: 0.35 };
  return AutoMovieMotionHumanObject.prop({
    location, id: "jacket", subject, travels: { zip: 0.05 },
    frame: {
      position: { x: position.x - local.x, y: position.y - local.y, z: position.z - local.z },
      rotation: IDENTITY,
    },
  });
}

for (const [kind, side, endpoint] of [["openZip", "left", 0], ["closeZip", "right", 0.12]] as const) {
  test(`${kind} starts at the displayed zip travel and finishes at its own stop`, () => {
    const play = Wardrobe.wardrobe({ ...visit, prop: "jacket", side, kind, stroke: 1 });
    const reader = success(prepare([play], [slider(side)]));
    const action = reader.actions[0]!;
    const grip = cue(reader, "zipHeld");
    const release = cue(reader, "strokeEnd");
    assert.equal(play.law.policy.family, "wardrobe");
    assert.equal(action.decisive, release);
    assert.ok(0 < grip && grip < release && release < action.interval.end);
    assert.ok(nclose(cue(reader, "drive"), grip, 1e-6));
    assert.ok(nclose(cue(reader, "driven"), release, 1e-6));
    assert.ok(nclose(cue(reader, "relax"), action.interval.end, 1e-6));
    for (const filmSecond of [0, grip, release, action.interval.end]) {
      const pose = reader.propPose("jacket", { filmSecond });
      if (!pose.success) assert.fail(JSON.stringify(pose.errors));
      assert.deepEqual(Object.keys(pose.value.travels), ["zip"]);
      assert.ok(nclose(pose.value.travels.zip!, filmSecond <= grip ? 0.05 : endpoint, 1e-6));
    }
    const claims = reader.contacts.filter((contact) => contact.support.kind === "prop" &&
      contact.support.subject === "jacket" && contact.support.point === "zip");
    assert.equal(claims.length, 1);
    const claim = claims[0]!;
    assert.equal(claim.part, `${side}Hand`);
    assert.equal(claim.kind, "grip");
    assert.equal(claim.start, grip);
    assert.equal(claim.end, release);
  });
}

test("a missing slider, a load and a planted hand each block the zip", () => {
  const play = Wardrobe.wardrobe({ ...visit, prop: "jacket", kind: "closeZip", side: "right", stroke: 1 });
  const ring = AutoMovieArchetypeFingerRing.create({
    location, id: "ring-model", circumference: 0.058, wire: 0.002, mass: 0.005,
  });
  const missing = prepare([play], [AutoMovieMotionHumanObject.prop({
    id: "jacket", location, subject: ring, frame: movementRig.ORIGIN,
  })]);
  assert.equal(missing.success, false);
  assert.ok(missing.errors.some((error) => error.kind === "affordance" &&
    error.segments.slice(-2).join(".") === "target.site" && error.value === "zip"));
  const other = AutoMovieMotionHumanObject.prop({
    id: "other", location, subject: ring, frame: movementRig.ORIGIN,
    held: { subject: "a", side: "right", site: "hold" },
  });
  const supporting = AutoMovieMotionHumanFloor.crawlDown({ toPalms: 2, settle: 1, hold: 0.5 });
  for (const result of [prepare([supporting, play], [slider("right")]), prepare([play], [slider("right"), other])]) {
    assert.equal(result.success, false);
    assert.ok(result.errors.some((error) => error.kind === "conflict" &&
      error.segments.slice(-3).join(".") === "require.free.0"), JSON.stringify(result.errors));
  }
});

function partnerTransfer(play: IAutoMovieMotionHumanPlay, prop: Prop, partner: number, at: string) {
  const reader = success(prepare([play], [prop], partner));
  const transfer = cue(reader, at);
  assert.equal(reader.actions.find((item) => item.performer === "a")!.decisive, transfer);
  assert.ok(transfer < cue(reader, "relax"));
  assert.ok(reader.contacts.some(({ part, kind, support, start, end }) =>
    part === "rightHand" && kind === "grip" && support.kind === "prop" &&
    support.subject === prop.id && start < end && nclose(end, transfer, 1e-6)));
  const worn = reader.custody.find((item) => item.prop === prop.id && item.carrier === "b");
  assert.ok(worn && nclose(worn.interval.start, transfer, 1e-6));
  const unheld = prepare([play], [loose(prop)], partner);
  assert.equal(unheld.success, false);
  assert.ok(unheld.errors.some((error) => error.kind === "participant" && error.value === prop.id));
  return reader;
}

const held = { subject: "a", side: "right", site: "hold" } as const;
const frame = { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY };
const common = { ...visit, ...placement, point: "wear", partner: "b", side: "right", hold: 0.5 } as const;

test("the partner takes the ring on the stroke cue", () => {
  const ring = AutoMovieMotionHumanObject.prop({
    id: "ring", location, held,
    frame: { ...frame, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(910) },
    subject: AutoMovieArchetypeFingerRing.create({
      location, id: "ring-model", circumference: 0.058, wire: 0.002, mass: 0.005,
    }),
  });
  partnerTransfer(Wardrobe.dressPartner({ ...common, prop: ring.id, region: "handBackRight" }), ring, 0.4, "stroke");
});

test("the wrist bond remains attached after the carrying hand releases the cuffs", () => {
  const cuffs = AutoMovieMotionHumanObject.prop({
    id: "cuffs", location, frame, held,
    subject: AutoMovieArchetypeHandcuffs.create({
      location, id: "cuffs-model", model: "700C", perimeter: 0.18, chain: 0.048,
      strand: 0.0035, boxHeight: 0.012, boxWidth: 0.028, boxLength: 0.015, link: 0.003,
    }),
  });
  const bind = (partner: string) => Wardrobe.bindPartner({
    ...common, prop: cuffs.id, partner, region: "wristRight",
    bond: { to: { type: "site", entity: partner, site: "wristLeft" }, length: 0.12 },
  });
  assert.equal(prepare([bind("missing")], [cuffs], 0.4).success, false);
  const bound = partnerTransfer(bind("b"), cuffs, 0.4, "stroke");
  assert.ok(bound.contacts.some((item) => item.performer === "b" && item.support.kind === "prop" &&
    item.support.subject === "cuffs"));
  for (const filmSecond of [cue(bound, "stroke"), cue(bound, "relax"), bound.interval.end]) {
    const wearer = readPerformance(bound, filmSecond).performers.find((item) => item.id === "b")!;
    const worn = bound.prop("cuffs", { filmSecond }, "wear");
    if (!worn.success) assert.fail(JSON.stringify(worn.errors));
    assert.ok(AutoMovieGeometryVector3.distance(worn.value.position, wearer.frames[0]!.world.translation) <= 0.12);
  }
});

test("the partner takes the jacket after the collar is ready", () => {
  const coat = AutoMovieMotionHumanObject.prop({
    id: "jacket", location, frame, held: { ...held, site: "backCollar" },
    subject: AutoMovieArchetypeStageJacket.create(jacket),
  });
  const coated = partnerTransfer(Wardrobe.coatPartner({
    ...visit, ...placement, prop: coat.id, partner: "b", hand: "right", hold: 0.5, seat: collar("b"),
  }), coat, 0.5, "jacketWorn");
  assert.ok(cue(coated, "collarReady") < cue(coated, "jacketWorn"));
});
