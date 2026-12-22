import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import {
  heldPose, humanPerformer, motionSession, readPerformance,
} from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { placedRig } from "../../../internal/test/motions/placedRig";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSeatedTransitions as Seated } from "./AutoMovieMotionHumanSeatedTransitions";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts",
  line: 38, column: 17,
};

const timing = { descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 };
const rise = { seatOff: 0.9, standing: 2.15, seconds: 2.5 };
const shift = { by: 0.05, seatOff: 0.16, seatContact: 0.71, seconds: 0.9 };
const cross = {
  side: "right", knee: { type: "site", site: "kneeLeft" }, travel: 0.85 * 1.25, hold: 0.5,
} as const;
const heel = { side: "left", count: 3, cadence: 5, amplitude: 6 } as const;

function fixture() {
  const compiler = motionSession();
  const body: IAutoMovieHumanInput = analyticHuman({ id: "a-body", location });
  function measure(name: "ankleHeight" | "shank" | "thighRadius" | "thigh") {
    const result = compiler.model.product(body, { type: "bodyMeasure", name });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }
  const rest = compiler.motion.author.prepare({
    type: "performance", id: "rest", location,
    performers: [humanPerformer(location, "a", [heldPose("origin", timing.hold)])],
  }, { frames: [{ type: "joint", performer: "a", path: ["leftFoot"] }] });
  if (!rest.success) assert.fail(JSON.stringify(rest.errors));
  const foot = readPerformance(rest.value, 0).performers[0]!.frames[0]!.world.translation;
  const shank = measure("shank");
  const seat = {
    at: { x: 0, y: measure("ankleHeight") + shank - measure("thighRadius"), z: foot.z - 0.1 },
    yaw: 0, depth: 0.45,
  };
  const sit = Seated.sit({ ...timing, seat });
  return { compiler, seat, sit, leg: shank + measure("thigh") };
}

function perform(
  props: ReturnType<typeof fixture>, actor: IAutoMovieMotionPerformance.IPerformer,
  carriers: IAutoMovieMotionPerformance.IPerformer[] = [],
) {
  return props.compiler.motion.author.prepare({
    type: "performance", id: "seating", location, performers: [actor, ...carriers],
  }, { frames: [{ type: "joint", performer: "a", path: ["rightFoot"] }] });
}

function success(result: ReturnType<typeof perform>): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(action: IAutoMoviePerformanceReader.IAction, name: string) {
  const event = action.instants.find((instant) => instant.name === name);
  assert.ok(event, name);
  return event.filmSecond - action.entry;
}

function continuation(p: ReturnType<typeof fixture>, play: IAutoMovieMotionHumanPlay) {
  const reader = success(perform(p, humanPerformer(location, "a", [p.sit, play])));
  const [sit, action] = reader.actions;
  assert.ok(sit && action);
  assert.equal(sit.exitBase, "seated");
  assert.equal(action.entryBase, "seated");
  assert.equal(action.entry, sit.interval.end);
  const contacts = reader.contacts.filter((c) => c.action === action.action);
  return { reader, action, contacts, duration: action.interval.end - action.entry };
}

test("rising releases the seat at seatOff and reaches the standing cue", () => {
  const p = fixture();
  const { action, contacts, duration } = continuation(p, Seated.rise(rise));
  assert.equal(action.exitBase, "standing");
  assert.ok(nclose(duration, rise.seconds));
  assert.ok(nclose(cue(action, "standing"), rise.standing));
  assert.ok(nclose(cue(action, "seatOff"), rise.seatOff));
  assert.equal(action.decisive, action.entry + rise.standing);
  const released = contacts.find(({ kind }) => kind === "seat");
  assert.ok(released && nclose(released.end - action.entry, rise.seatOff));
  const refused = perform(p, humanPerformer(location, "a", [Seated.rise(rise)]));
  assert.equal(refused.success, false);
  assert.ok(refused.errors.some(({ kind }) => kind === "base"));
});

test("a shift lifts the seat between seatOff and seatContact and the measured clock responds to distance", () => {
  const p = fixture();
  const { action, contacts, duration } = continuation(p, Seated.shift(shift));
  assert.equal(action.exitBase, "seated");
  assert.equal(action.action, "shift");
  assert.ok(nclose(duration, shift.seconds));
  assert.ok(nclose(cue(action, "seatOff"), shift.seatOff));
  assert.ok(nclose(cue(action, "seatContact"), shift.seatContact));
  assert.equal(action.decisive, action.entry + shift.seatContact);
  const seatWindows = contacts
    .filter((c) => c.kind === "seat")
    .sort((a, b) => a.start - b.start);
  assert.equal(seatWindows.length, 2);
  assert.ok(nclose(seatWindows[0]!.start, action.entry));
  assert.ok(nclose(seatWindows[0]!.end, action.entry + shift.seatOff));
  assert.ok(nclose(seatWindows[1]!.start, action.entry + shift.seatContact));
  assert.ok(nclose(seatWindows[1]!.end, action.interval.end));
  const near = continuation(p, Seated.shift({ by: 0.05 }));
  const far = continuation(p, Seated.shift({ by: 0.12 }));
  assert.ok(near.duration > 0 && far.duration > near.duration);
  assert.ok(cue(near.action, "seatOff") < cue(near.action, "seatContact"));
  assert.ok(cue(near.action, "seatContact") <= near.duration);
});

test("the crossed ankle rises to the opposite knee and returns to its original plant", () => {
  const p = fixture();
  const { reader, action, contacts, duration } = continuation(p, Seated.crossAnkleOverKnee(cross));
  const release = cross.travel + cross.hold;
  assert.equal(action.exitBase, "seated");
  assert.equal(action.decisive, action.entry + cross.travel);
  assert.deepEqual(action.events.map(({ name }) => name), ["ankleContact", "ankleRelease", "footDown"]);
  assert.ok(nclose(cue(action, "ankleContact"), cross.travel));
  assert.ok(nclose(cue(action, "ankleRelease"), release));
  assert.ok(nclose(cue(action, "footDown"), duration));
  assert.ok(nclose(duration, release + cross.travel));
  for (const part of ["seat", "leftFoot"]) {
    const kept = contacts.filter((c) => c.part === part);
    assert.equal(kept.length, 1);
    assert.ok(kept[0]?.start === action.entry && kept[0].end === action.interval.end);
  }
  const ankle = (at: number) => readPerformance(reader, at).performers[0]!.frames[0]!.world.translation;
  const entry = ankle(action.entry);
  const held = ankle(action.entry + (cross.travel + release) / 2);
  assert.ok(held.y - entry.y > 0.08);
  assert.ok(nclose(AutoMovieGeometryVector3.distance(ankle(action.interval.end), entry), 0, 0.02));
  const result = perform(p, humanPerformer(location, "a", [
    p.sit, Seated.crossAnkleOverKnee({ ...cross, hold: -0.01 }),
  ]));
  assert.equal(result.success, false);
  assert.ok(result.errors.some((e) => e.segments.slice(-4).join(".") === "timing.phases.1.length"));
});

test("the heel bounces on its ball without lifting the seat or the other foot", () => {
  const { action, duration, contacts } = continuation(fixture(), Seated.seatedHeelBounce(heel));
  assert.equal(action.exitBase, "seated");
  assert.equal(action.decisive, action.interval.end);
  assert.ok(nclose(duration, 0.6));
  assert.deepEqual(action.events.map(({ name }) => name), ["heelPeak", "heelDown"]);
  assert.ok(nclose(cue(action, "heelPeak"), 0.1));
  assert.ok(nclose(cue(action, "heelDown"), 0.6));
  for (const part of ["seat", "rightFoot", "leftFoot"])
    assert.ok(contacts.some((c) => c.part === part && c.start === action.entry &&
      c.end === action.interval.end && (part !== "leftFoot" || c.socket === "ball")));
});

test("seated continuations admit the next act at the named support change", () => {
  const p = fixture();
  const stand = AutoMovieMotionHumanEveryday.stand({ hold: 1 });
  const raised = Seated.rise(rise);
  const crossed = Seated.crossAnkleOverKnee(cross);
  const rows: readonly [IAutoMovieMotionHumanPlay, string, IAutoMovieMotionHumanPlay][] = [
    [p.sit, "seated", crossed],
    [crossed, "footDown", raised],
    [Seated.seatedHeelBounce(heel), "heelDown", raised],
    [Seated.shift(shift), "seatContact", raised],
    [raised, "standing", stand],
  ];
  for (const [whole, name, next] of rows) {
    // The scene that cuts an act says in how many seconds its movement dies away.
    const from = AutoMovieMotionHumanChain.modify(whole, { release: 0.2 });
    const actor =humanPerformer(location, "a", whole === p.sit ? [from, next] : [p.sit, from, next]);
    const reader = success(perform(p, {
      ...actor,
      actions: actor.actions.map((action) => action.id !== from.name ? action : {
        ...action, interruptedBy: { performer: "a", action: next.name },
        until: { type: "instant", performer: "a", anchor: from.name, calls: [], iterations: [], name },
      }),
    }));
    const source = reader.actions.find((a) => a.action === from.name)!;
    const target = reader.actions.find((a) => a.action === next.name)!;
    assert.ok(nclose(target.entry - source.entry, cue(source, name)));
  }
});

test("fixed and moving seats bear from first contact and a distant seat refuses", () => {
  const p = fixture();
  const { seat, compiler } = p;
  const fixed = success(perform(p, humanPerformer(location, "a", [Seated.sitCarried({ seat, ...timing })])));
  const action = fixed.actions[0]!;
  assert.equal(action.exitBase, "seated");
  assert.equal(action.decisive, cue(action, "seatContact"));
  assert.ok(cue(action, "seatContact") < cue(action, "seated") && cue(action, "seated") < action.interval.end);
  assert.ok(fixed.contacts.some((c) => c.part === "seat" && c.kind === "seat" &&
    c.support.kind === "ground" && nclose(c.start, action.decisive!, 1e-6) && c.end === action.interval.end));
  for (const part of ["leftFoot", "rightFoot"])
    assert.ok(fixed.contacts.some((c) => c.part === part && c.kind === "plant" && c.support.kind === "ground"));

  const distant = perform(p, humanPerformer(location, "a", [Seated.sitCarried({
    ...timing, seat: { ...seat, at: { ...seat.at, z: -2 * p.leg } },
  })]));
  assert.equal(distant.success, false);
  assert.ok(distant.errors.some((e) => e.kind === "reach" &&
    e.segments.slice(-3).join(".") === "contacts.2.target"));

  const at = { ...seat.at, y: seat.at.y * 1.25 };
  const model = movementModel(movementRig.entity("platform-model", [
    movementRig.bone("deck", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ], { sites: [{ id: "seat", link: "deck", affordance: {
    id: "seat", kind: "seat", depth: seat.depth, extent: null,
    frame: { translation: at, rotation: movementRig.ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } },
  } }] }));
  const registered = compiler.replace([model.declaration]);
  if (!registered.success) assert.fail(JSON.stringify(registered.errors));
  const platform = placedRig(location, "platform", model, action.interval.end);
  const carrier: IAutoMovieMotionPerformance.IPerformer = {
    ...platform,
    actions: [{
      ...platform.actions[0]!,
      bindings: [{ type: "movement", name: "rig", value: {
        type: "entity", model: model.reference, start: 0, end: action.interval.end,
        course: { type: "translation", frame: movementRig.ORIGIN, velocity: { x: 0.005, y: 0, z: 0 } },
      } }],
    }],
  };
  const carried = success(perform(p, humanPerformer(location, "a", [Seated.sitCarried({
    ...timing, seat: { ...seat, at, carrier: carrier.id, point: "seat" },
  })]), [carrier]));
  const sit = carried.actions.find((row) => row.performer === "a")!;
  assert.equal(sit.exitBase, "seated");
  assert.equal(sit.decisive, cue(sit, "seatContact"));
  assert.ok(cue(sit, "seatContact") < cue(sit, "seated"));
  assert.ok(carried.contacts.some((c) => c.part === "seat" && c.kind === "seat" &&
    c.support.kind === "prop" && c.support.subject === carrier.id &&
    nclose(c.start, sit.decisive!, 1e-6) && c.end === sit.interval.end));

  const movingCross = perform(p, humanPerformer(location, "a", [
    Seated.sitCarried({ ...timing, seat: { ...seat, at, carrier: carrier.id, point: "seat" } }),
    Seated.crossAnkleOverKnee(cross),
  ]), [carrier]);
  assert.equal(movingCross.success, false);
  assert.ok(movingCross.errors.some((e) => e.kind === "base"));

  const work: IAutoMovieCompilerExecution[] = [];
  const observed = new AutoMovieCompiler({ observe: (event) => work.push(event) });
  onTestFinished(() => observed.close());
  const performance: IAutoMovieMotionPerformance = {
    type: "performance", id: "seated-reuse", location,
    performers: [humanPerformer(location, "a", [p.sit, Seated.seatedHeelBounce(heel)])],
  };
  const submitted = observed.replace([performance]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const first = observed.motion.author.prepare(performance.id);
  if (!first.success) assert.fail(JSON.stringify(first.errors));
  assert.ok(work.some(({ type, name }) => type === "execute" && name === "motion.performance"));
  work.length = 0;
  const second = observed.motion.author.prepare(performance.id);
  if (!second.success) assert.fail(JSON.stringify(second.errors));
  assert.equal(work.filter(({ type, name }) => type === "execute" && name === "motion.performance").length, 0);
  assert.ok(work.some(({ type, name }) => type === "reuse" && name === "motion.performance"));
});

test("sitCarried transfers both feet from the floor onto linked carrier footrests when requested", () => {
  const p = fixture();
  const { seat, compiler } = p;
  const foot = (side: number) => ({
    translation: { x: side * 0.12, y: 0.08, z: seat.at.z + 0.35 },
    rotation: movementRig.ORIGIN.rotation,
    scale: { x: 1, y: 1, z: 1 },
  });
  const boatModel = movementModel(movementRig.entity("boat-model", [
    movementRig.bone("hull", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ], {
    sites: [
      { id: "seat", link: "hull", affordance: {
        id: "seat", kind: "seat", depth: seat.depth, extent: null,
        footrests: { left: "leftFoot", right: "rightFoot" },
        frame: { translation: seat.at, rotation: movementRig.ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } },
      } },
      { id: "leftFoot", link: "hull", affordance: { id: "leftFoot", kind: "surface", extent: null, frame: foot(1) } },
      { id: "rightFoot", link: "hull", affordance: { id: "rightFoot", kind: "surface", extent: null, frame: foot(-1) } },
    ],
  }));
  const registered = compiler.replace([boatModel.declaration]);
  if (!registered.success) assert.fail(JSON.stringify(registered.errors));
  const result = success(compiler.motion.author.prepare({
    type: "performance",
    id: "seating-footrests",
    location,
    props: [AutoMovieMotionHumanObject.prop({
      id: "boat", location, subject: boatModel.declaration, frame: movementRig.ORIGIN, fixed: true,
    })],
    performers: [humanPerformer(location, "a", [Seated.sitCarried({
      ...timing,
      footrests: true,
      seat: AutoMovieMotionHumanObject.prepareSeat("boat", "seat"),
    })])],
  }));
  const sit = result.actions.find((row) => row.performer === "a")!;
  const seatContact = cue(sit, "seatContact");
  const seated = cue(sit, "seated");
  assert.ok(result.contacts.some((c) => c.part === "seat" && c.kind === "seat" &&
    c.support.kind === "prop" && c.support.subject === "boat" &&
    nclose(c.start, seatContact, 1e-6) && c.end === sit.interval.end));
  for (const part of ["leftFoot", "rightFoot"] as const) {
    assert.ok(result.contacts.some((c) => c.part === part && c.support.kind === "ground" &&
      nclose(c.end, seatContact, 1e-6)));
    assert.ok(result.contacts.some((c) => c.part === part && c.support.kind === "prop" &&
      c.support.subject === "boat" &&
      nclose(c.start, seated, 1e-6) && c.end === sit.interval.end));
  }
});
