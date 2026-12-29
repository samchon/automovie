import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieStagingRelation, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { ZERO } from "../../../internal/statement/ZERO";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { initialFrames as sweep } from "../../../internal/test/staging/initialFrames";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { reactionDetails } from "../../../internal/test/staging/reactionDetails";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

useStageCompiler();

const START = { body: "a", from: STAGE_START, ground: onPart("ground", "top"), notices: 0.2 };
// The staging uses 1 mm per held axis and half a degree per turn.
const DISTANCE = 0.001;
const ANGLE = 0.5;

// Only declarations and their support lookup survive construction. No
// compiled play, sampled pose or compiler session is shared by these checks.
let seatFixture: ReturnType<typeof buildSeat> | undefined;
let feetFixture: ReturnType<typeof buildFeet> | undefined;
let sweeps = 0;
function initialFrames(body: IAutoMovieStagingBody) {
  const frames = sweep(body);
  ++sweeps;
  return frames;
}
function roundedSeat() {
  return seatFixture ??= buildSeat();
}
function shiftedFeet() {
  return feetFixture ??= buildFeet();
}
afterAll(() => {
  seatFixture = feetFixture = undefined;
});

test("Share immutable reaction fixtures across geometry and play checks", () => {
  const feet = shiftedFeet();
  const seat = roundedSeat();
  assert.equal(roundedSeat(), seat);
  assert.equal(shiftedFeet(), feet);
  assert.equal(sweeps, 10);
});

/** Read the actual supports, including their simultaneous presence at the beat in question. */
function supportsOf(act: IAutoMovieStagingGroup) {
  const { way, sites } = readSupports(act, "a");
  return (beat: string, site: string): IAutoMovieStagingRelation => {
    assert.ok(sites(beat).includes(site));
    const matches = way.statements.filter((one): one is IAutoMovieStagingRelation =>
      one.type === "relation" && one.b.type === "offset" && one.b.from.type === "body" && one.b.from.frame === site);
    assert.equal(matches.length, 1);
    const match = matches[0]!;
    assert.equal(match.meet, "frames");
    for (const axis of ["x", "y", "z"] as const) {
      const direction = match.hold?.[axis] ?? ZERO;
      if (axis !== "y" && (site === "seat" || site.endsWith("Back")))
        assert.equal(direction.type, "kept");
      else assert.deepEqual(direction, ZERO);
    }
    return match;
  };
}

/** One symmetric pose, checked against the actual hinges before the tree is swept. */
function pose(body: IAutoMovieStagingBody, position: IAutoMovieVector3, pitch: number, bends: Record<string, number>) {
  const { rig } = body;
  assert.ok(rig.type === "rig");
  const values = Object.entries(bends).flatMap(([part, value]) => {
    const names = part === "waist" || part === "chest" ? [part] : SIDES.map((side) => side + part);
    return names.map((of) => {
      const motion = rig.joints?.find(({ child }) => child === of)?.motion;
      assert.ok(motion?.type === "axes");
      const axis = part === "UpperArm" ? "x" : "flexion";
      const range = motion.axes.find(({ id }) => id === axis)?.range;
      assert.ok(range && range.least <= value && value <= range.most, `${of} at ${value} degrees`);
      return { of, axis, value };
    });
  });
  return initialFrames({ ...body, start: { in: { type: "world" }, place: { position, rotation: rotatedBy("x", pitch) }, values } });
}

/** Match the two bounded components of the rotation vector after opposing the normals. */
function onFloor(frame: IAutoMovieRigidTransform, contact: IAutoMovieStagingRelation): void {
  assert.ok(Math.abs(frame.position.y) <= DISTANCE, JSON.stringify(frame.position));
  const q = Q.multiply(frame.rotation, rotatedBy("z", 180));
  const sine = M.hypot(q.x, q.y, q.z);
  const factor = sine === 0 ? 0 : M.degrees(2 * M.atan2(sine, Math.abs(q.w))) / sine;
  for (const [name, component] of [["turnX", q.x], ["turnZ", q.z]] as const) {
    const bound = contact.hold?.[name];
    assert.ok(bound?.type === "bounded");
    assert.equal(numberOf(bound.least), -numberOf(bound.most));
    assert.ok(Math.abs(component * factor) <= numberOf(bound.most) + ANGLE, `${name} at ${component * factor} degrees`);
  }
}

test("the back needs a seat whose normal lets it roll to the lower back", () => {
  roundedSeat();
});

function buildSeat() {
  const fall = AutoMovieMotionReaction.fall({
    ...START, id: "fallsBack", onto: "back", seated: 0.5, rolls: 0.4, supine: 0.4, rollLean: -45,
  });
  const support = supportsOf(fall);
  const seat = support("rolls", "seat");
  const back = support("rolls", "lowerBack");
  assert.deepEqual(seat.a, START.ground);
  assert.deepEqual(back.a, START.ground);
  assert.deepEqual(initialFrames(GROUND)("top").position, ORIGIN);
  const body = placeAthlete("a", "f-average", "floor");
  const { rig } = body;
  assert.ok(rig.type === "rig");
  const rest = pose(body, ORIGIN, 0, {});
  const pelvis = rig.sites?.find(({ id }) => id === "seat")?.on;
  const lumbar = rig.sites?.find(({ id }) => id === "lowerBack")?.on;
  assert.ok(pelvis?.type === "link" && lumbar?.type === "link" && pelvis.id === lumbar.id);
  assert.equal(Q.rotateVector(rest("seat").rotation, { ...ORIGIN, y: 1 }).y, -1);
  const a = rest("seat").position;
  const b = rest("lowerBack").position;
  const up = b.y - a.y;
  const behind = a.z - b.z;
  // Both points belong to the same rigid link. Even the largest permitted
  // swing of its downward normal leaves more than two height budgets.
  const components = (["turnX", "turnZ"] as const).map((key) => {
    const limit = seat.hold?.[key];
    assert.ok(limit?.type === "bounded");
    return numberOf(limit.most) + ANGLE;
  });
  const swing = M.radians(M.hypot(components[0]!, components[1]!));
  assert.ok(up * M.cos(swing) - behind * M.sin(swing) > 2 * DISTANCE);

  // Control: the same points on a rounded pelvis. The seat points away
  // from the hip centre, with its forward axis tangent to the surface.
  const pitch = -M.degrees(M.atan2(up, behind));
  const radial = M.degrees(M.atan2(-a.z, -a.y));
  const rotation = Q.multiply(rotatedBy("x", radial), rotatedBy("z", 180));
  const sites = rig.sites!.map((site) => {
    if (site.id !== "seat") return site;
    const { on } = site;
    assert.ok(on.type === "link");
    return { ...site, on: { ...on, frame: { ...on.frame, rotation } } };
  });
  const height = -Q.rotateVector(rotatedBy("x", pitch), a).y;
  const rounded = { ...body, rig: { ...rig, sites } };
  const stood = initialFrames(rounded);
  const ankle = stood("leftFoot").position;
  const z = -0.54 * distanceOf(rest(null).position, rest("leftSole").position);
  const run = ankle.z - z;
  const drop = height - ankle.y;
  const thigh = distanceOf(rest("leftUpperLeg").position, rest("leftLowerLeg").position);
  const slope = M.degrees(M.atan2(run, drop));
  // Equal thigh and shank lengths put the knee on the perpendicular bisector.
  const half = M.degrees(M.acos(M.hypot(run, drop) / (2 * thigh)));
  const legs = { UpperLeg: pitch + slope + half, LowerLeg: 2 * half, Foot: half - slope };
  const position = { x: 0, y: height, z };
  const rolled = pose(rounded, position, pitch, { ...legs, waist: -45 - pitch, UpperArm: 45 });
  onFloor(rolled("seat"), seat);
  assert.throws(() => onFloor({ ...rolled("seat"), rotation: rotatedBy("x", 90) }, seat), /degrees/);
  onFloor(rolled("lowerBack"), back);

  // Keep both points and the feet in place while the chest settles flat.
  const waist = rest("waist").position.y;
  const chest = rest("chest").position.y;
  const rise = -rest("upperBack").position.z - height - waist * M.cos(M.radians(pitch));
  const lean = -M.degrees(M.acos(rise / (chest - waist)));
  const lying = pose(rounded, position, pitch, { ...legs, waist: lean - pitch, chest: -90 - lean });
  for (const part of ["seat", "lowerBack", "upperBack", "headBack"])
    onFloor(lying(part), support("supine", part));
  for (const side of SIDES) for (const part of ["Heel", "ToePads"]) {
    const site = side + part;
    support("supine", site);
    for (const at of [rolled, lying])
      assert.ok(distanceOf(at(site).position, stood(site).position) <= DISTANCE, site);
  }
  return { body: rounded, fall, support };
}

test("a knee target counts from the ground origin while the toe pads stay where the body stood", () => {
  shiftedFeet();
});

function buildFeet() {
  const fall = AutoMovieMotionReaction.fall({
    ...START, id: "fallsFront", onto: "front", kneels: 0.5, braced: 0.4, prone: 0.5,
    kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30, kneeAhead: 0.2, palmOut: 0.22, palmAhead: 0.55,
  });
  const body = placeAthlete("a", "f-average", "floor");
  const rest = pose(body, ORIGIN, 0, {});
  const stood = initialFrames(body);
  const span = (from: string, to: string) => distanceOf(rest(from).position, rest(to).position);
  const reach = span("leftKnee", "leftFoot");
  const minimum = reach - span("leftFoot", "leftToes") - span("leftToes", "leftToePads");
  const support = supportsOf(fall);
  const target = (side: string) => {
    const { a } = support("kneels", side + "Knee");
    assert.ok(a.type === "offset");
    assert.deepEqual(a.from, START.ground);
    const length = (key: "x" | "z") => {
      const by = a.shift?.[key];
      assert.ok(typeof by === "object" && by.type === "length");
      return numberOf(by.share) * distanceOf(rest(by.from.frame ?? null).position, rest(by.to.frame ?? null).position);
    };
    return { x: length("x"), y: 0, z: length("z") };
  };
  for (const side of SIDES) {
    const toe = support("kneels", side + "ToePads");
    assert.ok(toe.a.type === "offset" && toe.a.from.type === "held");
    assert.deepEqual(toe.a.from.frame, onPart("a", side + "ToePads"));
    assert.equal(toe.a.shift, undefined);
    const asked = distanceOf(stood(side + "ToePads").position, target(side));
    assert.ok(asked + 2 * Math.sqrt(3) * DISTANCE < minimum, `${asked} m requested, at least ${minimum} m possible`);
  }

  // Control: put the same feet farther back on the same ground. With the
  // toes level and the heel raised, close the vertical triangle at the ankle.
  const foot = 75;
  const ankle = rest("leftFoot").position;
  const toes = rest("leftToes").position;
  const height = (ankle.y - toes.y) * M.cos(M.radians(foot)) + (toes.z - ankle.z) * M.sin(M.radians(foot));
  const knee = rest("leftKnee").position;
  const shank = M.degrees(M.acos(-height / reach) - M.atan2(knee.z - ankle.z, knee.y - ankle.y));
  const bends = { UpperLeg: 100, LowerLeg: shank + 40, Foot: shank - foot, Toes: foot, waist: -15, chest: -15 };
  const local = pose(body, ORIGIN, 60, bends);
  const at = local("leftKnee").position;
  const position = { x: 0, y: -at.y, z: target("left").z - at.z };
  const down = pose(body, position, 60, bends);
  const shift = down("leftToePads").position.z - stood("leftToePads").position.z;
  assert.ok(shift < 0);
  const { start } = body;
  assert.ok(start);
  const shifted = { ...body, start: {
    ...start, place: { ...start.place, position: { ...start.place.position, z: start.place.position.z + shift } },
  } };
  const moved = initialFrames(shifted);
  for (const side of SIDES) {
    const pad = side + "ToePads";
    const held = (at: IAutoMovieVector3) => assert.ok(distanceOf(down(pad).position, at) <= DISTANCE, pad);
    const toe = moved(pad).position;
    held(toe);
    assert.throws(() => held({ ...toe, z: toe.z + 3 * DISTANCE }), new RegExp(pad));
    const joint = down(side + "Knee");
    assert.ok(distanceOf(joint.position, target(side)) <= DISTANCE);
    onFloor(joint, support("kneels", side + "Knee"));
  }
  return { body: shifted, fall, support };
}

test("the rounded seat control plays through the roll and the final supports", () => {
  const { body, fall, support } = roundedSeat();
  const played = playActs({ bodies: [GROUND, body], statements: [fall] }, reactionDetails);
  for (const [beat, second] of [["still", 0.2], ["seated", 0.7], ["rolls", 1.1], ["supine", 1.5], ["end", 1.5]] as const)
    assertNear(played.second(`fallsBack/${beat}`), second, beat);
  for (const site of ["seat", "lowerBack", "upperBack", "headBack"]) {
    if (site === "seat" || site === "lowerBack")
      onFloor(played.frame("a", site, 1.1), support("rolls", site));
    onFloor(played.frame("a", site, 1.5), support("supine", site));
  }
  for (const side of SIDES) for (const suffix of ["Heel", "ToePads"]) {
    const site = side + suffix;
    const start = played.frame("a", site, 0).position;
    for (const second of [1.1, 1.5])
      assert.ok(distanceOf(start, played.frame("a", site, second).position) <= DISTANCE, site);
  }
  assert.ok(played.frame("a", "upperBack", 1.5).position.y < played.frame("a", "upperBack", 0).position.y - 0.8);
});

test("the shifted stance control plays through the brace and prone landing", () => {
  const { body, fall, support } = shiftedFeet();
  const played = playActs({ bodies: [GROUND, body], statements: [fall] }, reactionDetails);
  for (const [beat, second] of [["still", 0.2], ["kneels", 0.7], ["braced", 1.1], ["prone", 1.6], ["end", 1.6]] as const)
    assertNear(played.second(`fallsFront/${beat}`), second, beat);
  for (const side of SIDES) {
    const pad = side + "ToePads";
    const knee = side + "Knee";
    assert.ok(distanceOf(played.frame("a", pad, 0).position, played.frame("a", pad, 0.7).position) <= DISTANCE);
    onFloor(played.frame("a", knee, 0.7), support("kneels", knee));
    assert.ok(Math.abs(played.frame("a", side + "Palm", 1.1).position.y) <= DISTANCE);
  }
  assert.ok(played.frame("a", "chest", 1.6).position.y < played.frame("a", "chest", 0).position.y - 0.8);
});
