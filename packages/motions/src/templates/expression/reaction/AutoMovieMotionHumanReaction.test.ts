import { nclose } from "@automovie/config";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { F_SMALL } from "../../../internal/test/people/F_SMALL";
import type { IMotionHumanPerson } from "../../../internal/test/people/IMotionHumanPerson";
import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";
import { M_TALL } from "../../../internal/test/people/M_TALL";
import { AutoMovieMotionHumanReaction as Reaction } from "./AutoMovieMotionHumanReaction";

const location = here();

interface IStaging {
  body?: IMotionHumanPerson;
  shapes?: readonly string[];
  forces?: IAutoMovieMotionPerformance["forces"];
  frames?: IAutoMoviePerformanceReader.IRequest["frames"];
  props?: IAutoMovieMotionPerformance["props"];
}

function prepare(play: IAutoMovieMotionHumanPlay, staging: IStaging = {}) {
  const { body = M_AVERAGE, props, forces, frames } = staging;
  return motionSession().motion.author.prepare({
    type: "performance", id: "reaction", location,
    ...(props === undefined ? {} : { props }),
    ...(forces === undefined ? {} : { forces }),
    performers: [{
      ...humanPerformer(location, "a", [play]),
      source: {
        type: "spawn", frame: movementRig.ORIGIN,
        subject: analyticHuman({ id: "body", location, person: body }),
      },
    }],
  }, {
    ...(frames === undefined ? {} : { frames }),
    ...(staging.shapes === undefined ? {} : { shapes: staging.shapes }),
  });
}

function perform(play: IAutoMovieMotionHumanPlay, staging?: IStaging): IAutoMoviePerformanceReader {
  const result = prepare(play, staging);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(reader: IAutoMoviePerformanceReader, name: string): number {
  const event = reader.actions[0]!.events.find((item) => item.name === name);
  assert.ok(event, name);
  return event.filmSecond;
}

function joint(name: string): IAutoMoviePerformanceReader.IFrameRequest {
  return { type: "joint", performer: "a", path: [name] };
}

function site(name: string): IAutoMoviePerformanceReader.IFrameRequest {
  return { type: "site", performer: "a", path: [name] };
}

function positions(reader: IAutoMoviePerformanceReader, time: number) {
  return readPerformance(reader, time).performers[0]!.frames.map((frame) => frame.world.translation);
}

test.each([F_SMALL, M_AVERAGE, M_TALL])("seat and feet meet the floor before the back lands, body %#", (body) => {
  const reader = perform(Reaction.knockdown({ seated: 0.45, roll: 0.65, hold: 1 }), {
    body, shapes: ["a"], frames: [site("seat"), site("heelLeft"), site("heelRight")],
  });
  const seated = cue(reader, "seated");
  const down = cue(reader, "down");
  assert.ok(nclose(seated, 0.45) && nclose(down, 1.1));
  assert.equal(cue(reader, "stroke"), seated);
  assert.equal(cue(reader, "relax"), down);
  assert.equal(reader.actions[0]!.decisive, seated);
  assert.equal(reader.actions[0]!.exitBase, "lying");
  assert.ok(nclose(reader.interval.end, down + 1, 1e-9));
  const seat = reader.contacts.find((item) => item.part === "seat" && item.kind === "seat");
  assert.ok(seat?.material && seat.support.kind === "ground");
  assert.ok(nclose(seat.start, seated, 1e-9) && nclose(seat.end, down, 1e-9));
  for (const foot of ["leftFoot", "rightFoot"])
    assert.ok(reader.contacts.some((item) => item.part === foot && item.kind === "pivot" &&
      item.start === 0 && nclose(item.end, seated, 1e-9)));
  const landing = positions(reader, seated);
  assert.equal(landing.length, 3);
  for (const point of landing) assert.ok(Math.abs(point.y) <= 0.01);
  const shapes = readPerformance(reader, seated).shapes;
  for (const parts of [
    ["hips", "leftUpperLeg", "rightUpperLeg"],
    ["leftLowerLeg", "leftFoot", "leftToes"],
    ["rightLowerLeg", "rightFoot", "rightToes"],
  ]) {
    const heights = shapes
      .filter(({ entryId, partId }) => entryId === "a" && partId !== null && parts.includes(partId))
      .map(({ bounds }) => bounds.min.y);
    assert.ok(heights.length > 0, parts.join(", "));
    assert.ok(Math.abs(Math.min(...heights)) <= 0.01, parts.join(", "));
  }
});

test("the capture window starts at the disturbance and refuses an uncaught impulse", () => {
  const recover = (z: number, seconds: number) =>
    Reaction.balanceRecovery({ impulse: { x: 0, y: 0, z }, wait: 0.2, recover: seconds });
  const reader = perform(recover(5, 2.8));
  assert.equal(cue(reader, "disturbed"), 0.2);
  assert.equal(reader.actions[0]!.decisive, 0.2);
  assert.equal(reader.interval.end, 3);
  assert.equal(reader.contacts.filter((item) => item.kind === "plant").length, 2);
  const rejected = prepare(recover(1500, 2.8));
  assert.ok(!rejected.success && rejected.value);
  assert.equal(rejected.value.interval.end, 0.2);
  assert.equal(rejected.value.events.length, 0);
  const finding = rejected.errors[0]!;
  assert.ok("feasible" in finding && finding.feasible?.kind === "range");
  const limit = finding.feasible.maximum;
  assert.ok(limit !== null && limit !== undefined);
  const capture = perform(recover(0.7 * limit, 2.8));
  const first = cue(capture, "capture1");
  assert.ok(first > 0.2 && first < 3);
  const interrupted = prepare(recover(0.7 * limit, first - 0.2 - 1e-6));
  assert.ok(!interrupted.success && interrupted.value);
  assert.equal(interrupted.value.events.length, 0);
  assert.equal(interrupted.errors[0]!.kind, "parameter");
});

test("perturbation answers a real impulse and refuses an incompatible outcome", () => {
  function pushed(z: number): IStaging {
    return { forces: [{
      kind: "impulse", subject: "a", at: "sternum", time: 0, impulse: { x: 0, y: 0, z },
    }] };
  }
  const reader = perform(Reaction.perturb({}), pushed(20));
  assert.ok(reader.interval.end > 0);
  assert.equal(reader.contacts.filter((item) => item.kind === "plant").length, 2);
  const settled = prepare(Reaction.perturb({}), pushed(0.1));
  assert.ok(!settled.success && settled.errors[0]!.kind === "parameter");
  for (const outcome of ["step", "fall"] as const) {
    const result = prepare(Reaction.perturb({ outcome }), pushed(20));
    assert.ok(!result.success && result.value === null);
    const finding = result.errors[0]!;
    assert.equal(finding.kind, "parameter");
    assert.match(finding.path, /outcome/);
    if (outcome === "fall") assert.ok("feasible" in finding && finding.feasible?.kind === "range");
  }
});

test("stagger and shove land after tipping and catch the reported limit", () => {
  for (const action of [Reaction.stagger, Reaction.shoved]) {
    const reader = perform(action({ speed: 0.8 }));
    const tipped = cue(reader, "tipped");
    const caught = cue(reader, "caught");
    assert.ok(tipped > 0 && tipped < caught && caught < reader.interval.end);
    assert.equal(cue(reader, "stroke"), caught);
    assert.equal(cue(reader, "relax"), caught);
    assert.equal(reader.actions[0]!.decisive, caught);
    assert.ok(reader.contacts.some(({ kind, start, end }) =>
      kind === "plant" && start === 0 && end < reader.interval.end));
    const rejected = prepare(action({ speed: 6 }));
    assert.ok(!rejected.success);
    const finding = rejected.errors[0]!;
    assert.equal(finding.kind, "parameter");
    assert.ok("feasible" in finding && finding.feasible?.kind === "range" && finding.feasible.unit === "m/s");
    const limit = finding.feasible.maximum;
    assert.ok(limit !== null && limit !== undefined && limit > 0.8 && limit < 6);
    assert.ok(cue(perform(action({ speed: limit })), "caught") > 0);
  }
});

test.each(["left", "right"] as const)("sliding the %s heel leaves the other foot planted", (side) => {
  const reader = perform(Reaction.slipOnIce({ side, travel: 0.3, slip: 0.3, recover: 1, lean: 15 }), {
    frames: [site("heelLeft"), site("heelRight")],
  });
  const start = positions(reader, cue(reader, "slipped"));
  const caught = positions(reader, cue(reader, "caught"));
  assert.ok(nclose(cue(reader, "recovered"), 1.3));
  for (const [index, foot] of (["left", "right"] as const).entries())
    assert.ok(nclose(caught[index]!.z - start[index]!.z, foot === side ? 0.3 : 0,
      AutoMovieGeometryFilmToleranceOperations.FILM_SITE));
});

test("the chest follows a grab and gives way in the opposite direction for a push", () => {
  const staging = { lean: 15, shift: 0.08, rise: 0.8, hold: 0.6, recover: 0.8 };
  for (const action of [Reaction.grabbed, Reaction.leanBack]) {
    const reader = perform(action(staging), { frames: [joint("chest")] });
    const entry = positions(reader, 0)[0]!.z;
    const peak = positions(reader, cue(reader, "stroke"))[0]!.z;
    assert.ok(action === Reaction.grabbed ? peak > entry + 0.01 : peak < entry - 0.01);
    assert.ok(nclose(cue(reader, "relax"), 1.4));
    assert.ok(nclose(positions(reader, reader.interval.end)[0]!.z, entry));
  }
});

test("leanBack with recoil brakes from its impact angular velocity and steps cleanly", () => {
  const stepTarget = {
    type: "proportional" as const,
    of: { type: "root" as const },
    axes: "of" as const,
    x: { from: { type: "site" as const, site: "soleRight" } },
    y: { from: { type: "site" as const, site: "soleRight" } },
    z: { from: { type: "site" as const, site: "soleRight" }, metres: -0.15 },
  };
  const play = Reaction.leanBack({
    lean: 7, shift: 0, rise: 0.12, hold: 0.08, recover: 0.12,
    recoil: { speed: 720, feet: { lift: 0.025, steps: [
      { side: "right", point: "sole", leave: "start", time: "end", target: stepTarget },
    ] } },
  });
  const session = motionSession();
  const prepared = session.motion.author.prepare({
    type: "performance", id: "recoil-lean", location,
    performers: [{
      ...humanPerformer(location, "a", [play]),
      source: {
        type: "spawn", frame: movementRig.ORIGIN,
        subject: analyticHuman({ id: "body", location, person: M_AVERAGE }),
      },
    }],
  }, { frames: [joint("chest"), site("soleLeft"), site("soleRight")] });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const reader = prepared.value;
  const start = readPerformance(reader, 0).performers[0]!;
  // Before the brake has taken anything off, the pelvis goes back at the asked 720 degrees a second.
  const after = readPerformance(reader, 0.00001).performers[0]!;
  assert.ok(after.angularVelocity && nclose(after.angularVelocity.x, -4 * Math.PI, 0.04 * Math.PI));
  assert.ok(positions(reader, cue(reader, "stroke"))[0]!.z < start.frames[0]!.world.translation.z - 0.05);
  const leftStart = start.frames[1]!.world.translation;
  const rightStart = start.frames[2]!.world.translation;
  const end = positions(reader, reader.interval.end);
  const tolerance = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  assert.ok(nclose(end[1]!.z, leftStart.z, tolerance));
  assert.ok(nclose(end[2]!.z - rightStart.z, -0.15, tolerance));
  for (const t of [0.001, 0.06, 0.12, 0.16, 0.2, 0.26, 0.32]) {
    const sample = reader.read({ filmSecond: t });
    assert.ok(sample.success, sample.success ? undefined : JSON.stringify(sample.errors));
  }
});

test("a duck refuses unreachable palm targets in a shallow crouch", () => {
  const result = prepare(Reaction.duck({
    depth: { type: "knee", degrees: 35 }, pitch: 20, descend: 0.8, hold: 0.6, ascend: 0.8,
  }), { frames: [joint("hips")] });
  assert.ok(!result.success);
  assert.ok(result.errors.some((error) =>
    error.kind === "reach" && error.termination === "infeasible" && error.segments[0] === "duck",
  ), JSON.stringify(result.errors));
});

test("a duck braces both palms during the low hold", () => {
  // Keep the shallow case's pitch. The partial squat depth from
  // aae68a6b2c^ everyday/CROUCH_KNEE puts both thighs in reach.
  const reader = perform(Reaction.duck({
    depth: { type: "knee", degrees: 100 }, pitch: 20, descend: 0.8, hold: 0.6, ascend: 0.8,
  }), { frames: [joint("hips"), site("palmLeft"), site("palmRight")] });
  const from = cue(reader, "lowest");
  const to = cue(reader, "ascend");
  const braces = reader.contacts.filter((contact) => contact.kind === "bear");
  assert.deepEqual(braces.map(({ part }) => part).sort(), ["leftHand", "rightHand"]);
  for (const contact of braces) assert.ok(nclose(contact.start, from) && nclose(contact.end, to));
  // Use the same one-millimetre material bound as the limb endpoint.
  for (const time of [to, from, (from + to) / 2]) {
    const pose = readPerformance(reader, time).performers[0]!;
    for (const side of ["left", "right"]) {
      const arm = pose.limbs.find((limb) => limb.limb === side + "Arm");
      assert.ok(arm && arm.contacts.length === 1 && arm.contacts[0]!.errorMetres <= 0.001);
    }
  }
});

test("a duck lowers the hips and rises while a dive ends prone", () => {
  const duck = perform(Reaction.duck({
    depth: { type: "knee", degrees: 100 }, pitch: 20, descend: 0.8, hold: 0.6, ascend: 0.8,
  }), { frames: [joint("hips")] });
  assert.ok(cue(duck, "descend") < cue(duck, "lowest") && cue(duck, "lowest") < cue(duck, "ascend"));
  assert.ok(positions(duck, cue(duck, "lowest"))[0]!.y < positions(duck, 0)[0]!.y);
  assert.equal(duck.actions[0]!.exitBase, "standing");
  const dive = perform(Reaction.diveForCover({ kneel: 1.2, stage: 1.2, hold: 1, from: "standing" }));
  assert.ok(cue(dive, "kneeContact") < cue(dive, "handsDown") && cue(dive, "handsDown") < cue(dive, "prone"));
  assert.equal(dive.actions[0]!.exitBase, "lying");
});

test("a dodge to either side brings the foot of that side across first and the other after it", () => {
  for (const [side, near, way] of [["left", 0, 1], ["right", 1, -1]] as const) {
    const reader = perform(Reaction.dodge({ side, length: 0.3, leadSeconds: 0.4, followSeconds: 0.4 }), {
      frames: [site("soleLeft"), site("soleRight")],
    });
    const start = positions(reader, 0);
    const lead = positions(reader, cue(reader, "follow"));
    const end = positions(reader, reader.interval.end);
    assert.equal(start.length, 2);
    const tolerance = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
    assert.ok(nclose(lead[1 - near]!.x, start[1 - near]!.x, tolerance), side);
    assert.ok(nclose(lead[near]!.x, start[near]!.x + 0.3 * way, tolerance), side);
    for (const [index, foot] of end.entries())
      assert.ok(nclose(foot.x, start[index]!.x + 0.3 * way, tolerance), side);
  }
});

test("a head turns from the side it is slapped on, or to a target it follows, and comes back", () => {
  const head = { yaw: 6, roll: 5, rise: 0.8, hold: 0.6, recover: 0.8 };
  for (const from of [1, -1]) {
    const target = { kind: "point", frame: "world", at: { x: from, y: 1.6, z: 0 } } as const;
    for (const [play, way] of [
      [Reaction.slapped({ ...head, target }), -from],
      [Reaction.give({ ...head, target, part: "head", way: "away" }), -from],
      [Reaction.give({ ...head, target, part: "head", way: "toward" }), from],
    ] as const) {
      const reader = perform(play, { frames: [site("nose"), joint("head")] });
      const facing = (time: number): number => {
        const points = positions(reader, time);
        return points[0]!.x - points[1]!.x;
      };
      assert.ok((facing(cue(reader, "stroke")) - facing(0)) * way > 0.005);
      assert.ok(nclose(facing(reader.interval.end), facing(0)));
    }
  }
});

test("the startle covers with free hands and retains a weapon on the same clock", () => {
  // Isolate the hip and arm response with neutral neck flexion.
  const pose: Reaction.IStartle = {
    target: { kind: "point", frame: "world", at: { x: 0, y: 1.6, z: 1 } },
    rise: 0.2, recover: 0.4,
    lean: 15, shift: 0.08, duck: 0,
    left: {
      effector: { type: "hand", side: "left", surface: "fist" },
      target: { type: "site", site: "cheekLeft" },
    },
    right: {
      effector: { type: "hand", side: "right", surface: "fist" },
      target: { type: "site", site: "cheekRight" },
    },
  };
  const frames = [joint("leftHand"), joint("rightHand"), joint("chest")];
  const full = perform(Reaction.startle(pose), { frames });
  const half = perform(Reaction.flinch({ ...pose, intensity: 0.5 }), { frames });
  const swordModel = movementModel(movementRig.entity("sword-model", [
    movementRig.bone("blade", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ], {
    sites: [{
      id: "grip",
      link: "blade",
      affordance: {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        extent: null,
        frame: {
          translation: movementRig.ORIGIN.position,
          rotation: movementRig.ORIGIN.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    }],
  }));
  const armed = perform(Reaction.flinch(pose), {
    frames,
    props: [{
      id: "sword", location, frame: movementRig.ORIGIN,
      subject: swordModel.declaration,
      points: { grip: { point: movementRig.ORIGIN.position, normal: { x: 0, y: 1, z: 0 } } },
      held: { subject: "a", side: "right", site: "grip" },
    }],
  });
  for (const reader of [full, half, armed]) {
    assert.equal(cue(reader, "strokeStart"), 0);
    assert.equal(cue(reader, "stroke"), 0.2);
    assert.equal(cue(reader, "relax"), 0.2);
    assert.equal(reader.actions[0]!.decisive, 0.2);
    assert.ok(nclose(reader.interval.end, 0.6));
    const peak = positions(reader, 0.2);
    assert.ok(peak[0]!.y > peak[2]!.y);
    assert.equal(peak[1]!.y > peak[2]!.y, reader !== armed);
  }
  assert.ok(positions(full, 0.2)[2]!.z < positions(half, 0.2)[2]!.z);
  assert.deepEqual(Object.keys(Reaction.flinch(pose).law.policy?.interrupts ?? {}), ["any"]);
  assert.ok(armed.custody.some(({ prop, site, interval }) =>
    prop === "sword" && site === "gripRight" && interval.start === 0 && nclose(interval.end, 0.6)));
});
