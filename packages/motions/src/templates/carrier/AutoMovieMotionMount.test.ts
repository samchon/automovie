import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { grip } from "../../internal/handling/grip";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { ZERO } from "../../internal/statement/ZERO";
import { bounded } from "../../internal/statement/bounded";
import { facing } from "../../internal/statement/facing";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { HORSE_INPUTS } from "../../internal/test/staging/HORSE_INPUTS";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeModel } from "../../internal/test/staging/placeModel";
import { placePerson } from "../../internal/test/staging/placePerson";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { tilted } from "../../internal/whole-body/tilted";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../IAutoMovieMotionBody";
import { AutoMovieMotionMount } from "./AutoMovieMotionMount";

useStageCompiler();

const SEAT: IAutoMovieFrameReference = onPart("horse", "seat");
const STEP: IAutoMovieMotionJoin = { a: onPart("horse", "leftStirrup"), b: onPart("a", "leftToePads") };
const RESTS: IAutoMovieMotionJoin = { a: onPart("horse", "rightStirrup"), b: onPart("a", "rightToePads") };
const HOLDS: readonly IAutoMovieMotionJoin[] = [{ a: onPart("horse", "mane"), b: onPart("a", "leftPalm") }];

const seatHoldOf = (body: IAutoMovieMotionBody): IAutoMovieDirections => {
  const play = bounded(limbsOf(body).leg(0.054));
  return { ...tilted(50), x: play, y: ZERO, z: play, turnY: bounded(20) };
};
const footHoldOf = (body: IAutoMovieMotionBody): IAutoMovieDirections => {
  const play = bounded(limbsOf(body).leg(0.054));
  return { ...tilted(15), x: play, y: ZERO, z: play, turnY: bounded(30) };
};
const STEP_MOUNT_TIMES: AutoMovieMotionMount.IMountTimes = { holds: 0.8, steps: 0.8, rises: 0.8, behind: 0.416, over: 0.32, planted: 0.416, seated: 0.448 };
const PLAIN_MOUNT_TIMES: AutoMovieMotionMount.IMountTimes = { holds: 1.092, behind: 0.44408, over: 0.3416, planted: 0.44408, seated: 0.47824 };
const DISMOUNT_TIMES: AutoMovieMotionMount.IDismountTimes = { rises: 1, over: 0.6, behind: 0.48, down: 0.72, lands: 0.6, stands: 0.6 };
const LANDING: AutoMovieMotionMount.ILanding = { out: 0.42, otherAhead: -0.12, sideAhead: 0.12, hipsAhead: 0 };

/** Finds a nested statement by id along a chain of groups. */
function findStatement(group: IAutoMovieStagingGroup, ...path: readonly string[]): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path) {
    assert.ok(current.type === "group", `expected group before ${id}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((statement) => statement.id === id);
    assert.ok(next !== undefined, `missing statement ${id}`);
    current = next;
  }
  return current;
}

describe("Mounting and dismounting astride", (): void => {
  test("rises over a step with open height and a straight standing knee", (): void => {
    const mounted = AutoMovieMotionMount.mount({
      id: "mounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
      clears: 0.1,
      mount: "horse",
      seatHold: seatHoldOf("a"),
      times: STEP_MOUNT_TIMES,
    });
    const mountRoot = findStatement(mounted, "way", "goes", "way", "rootAt2");
    assert.ok(mountRoot.type === "goal" && mountRoot.aim.type === "frame");
    assert.deepEqual(mountRoot.aim.in, { type: "aligned", place: STEP.a, attitude: SEAT });
    assert.deepEqual(mountRoot.aim.hold?.x, { type: "held", value: 0 });
    assert.deepEqual(mountRoot.aim.hold?.y, { type: "open" });
    assert.deepEqual(mountRoot.aim.hold?.z, { type: "held", value: 0 });

    const mountKnee = findStatement(mounted, "way", "goes", "way", "bend0At2");
    assert.ok(mountKnee.type === "goal" && mountKnee.aim.type === "measure");
    assert.deepEqual(mountKnee.aim.measure, { type: "coordinate", coordinate: { body: "a", of: "leftLowerLeg", axis: "flexion" } });
    assert.deepEqual(mountKnee.aim.within, { least: 0, most: 0 });

    const dismounted = AutoMovieMotionMount.dismount({
      id: "dismounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
      clears: 0.1,
      mount: "horse",
      seatHold: seatHoldOf("a"),
      footHold: footHoldOf("a"),
      onto: ["ground"],
      times: DISMOUNT_TIMES,
      landing: LANDING,
    });
    const dismountRoot = findStatement(dismounted, "way", "goes", "way", "rootAt0");
    assert.ok(dismountRoot.type === "goal" && dismountRoot.aim.type === "frame");
    assert.deepEqual(dismountRoot.aim.in, { type: "aligned", place: STEP.a, attitude: SEAT });
    assert.deepEqual(dismountRoot.aim.hold?.y, { type: "open" });

    const dismountKnee = findStatement(dismounted, "way", "goes", "way", "bend0At0");
    assert.ok(dismountKnee.type === "goal" && dismountKnee.aim.type === "measure");
    assert.deepEqual(dismountKnee.aim.measure, { type: "coordinate", coordinate: { body: "a", of: "leftLowerLeg", axis: "flexion" } });
    assert.deepEqual(dismountKnee.aim.within, { least: 0, most: 0 });
  });

  test("scales seated and landing foot bounds by leg length", (): void => {
    const legBound = {
      type: "bounded",
      least: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: -0.054 },
      most: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.054 },
    } as const;

    const mounted = AutoMovieMotionMount.mount({
      id: "mounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
      clears: 0.1,
      mount: "horse",
      seatHold: seatHoldOf("a"),
      times: STEP_MOUNT_TIMES,
    });
    const mountWay = findStatement(mounted, "way", "goes", "way");
    assert.ok(mountWay.type === "group");
    const seatedContact = mountWay.statements.find((statement) =>
      statement.type === "relation" && statement.a.type === "body" && statement.a.body === "horse" && statement.a.frame === "seat");
    assert.ok(seatedContact?.type === "relation");
    assert.deepEqual(seatedContact.hold?.x, legBound);
    assert.deepEqual(seatedContact.hold?.z, legBound);

    const dismounted = AutoMovieMotionMount.dismount({
      id: "dismounts",
      from: STAGE_START,
      body: "a",
      on: SEAT,
      side: "left",
      holds: HOLDS,
      step: STEP,
      rests: RESTS,
      clears: 0.1,
      mount: "horse",
      seatHold: seatHoldOf("a"),
      footHold: footHoldOf("a"),
      onto: ["ground"],
      times: DISMOUNT_TIMES,
      landing: LANDING,
    });
    const dismountWay = findStatement(dismounted, "way", "goes", "way");
    assert.ok(dismountWay.type === "group");
    const landingContact = dismountWay.statements.find((statement) => statement.type === "relation" && statement.a.type === "projected");
    assert.ok(landingContact?.type === "relation");
    assert.deepEqual(landingContact.hold?.x, legBound);
    assert.deepEqual(landingContact.hold?.z, legBound);
  });

  test("keeps the free leg clear of the mount by the stated margin and respects remapped parts", (): void => {
    const body = { id: "bot", names: { rightUpperLeg: "rThigh", rightLowerLeg: "rShin", rightFoot: "rFoot" } } as const;
    const mounted = AutoMovieMotionMount.mount({
      id: "mounts",
      from: STAGE_START,
      body,
      on: SEAT,
      side: "left",
      holds: [{ a: onPart("horse", "mane"), b: onPart(body, "leftPalm") }],
      step: null,
      rests: { a: onPart("horse", "rightStirrup"), b: onPart(body, "rightToePads") },
      clears: 0.14,
      mount: "horse",
      seatHold: seatHoldOf(body),
      times: PLAIN_MOUNT_TIMES,
    });
    const clear = findStatement(mounted, "way", "clears", "way", "clear");
    assert.ok(clear.type === "meeting");
    assert.deepEqual(clear.law, { type: "clear", margin: 0.14, yields: "a" });
    assert.deepEqual(clear.a, {
      bodies: ["bot"],
      only: [
        { body: "bot", part: "rThigh" },
        { body: "bot", part: "rShin" },
        { body: "bot", part: "rFoot" },
      ],
    });
    assert.deepEqual(clear.b, { bodies: ["horse"] });
  });

  test("mount plays through the SDK with step order, clearance, and seated end", (): void => {
    const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const horse = placeModel({
      declaration: AutoMovieArchetypeHorse.create({
        ...HORSE_INPUTS.horse, id: "horse",
        tack: {
          mane: { grip: 0.03, run: 0.2 },
          saddle: { seatSize: 0.4318, saddleMass: 5.4, stirrupWidth: 0.12, stirrupDrop: 0.675, swing: 35, segments: 6, letOut: 0.1, takeUp: 0.1 },
        },
      }, 1),
      at: ORIGIN, fixed: true,
    });
    const rider = placePerson({ id: "a", person: "m-average", at: ORIGIN });
    const besideRider = { ...rider.body, start: { ...rider.body.start!, in: { type: "projected" as const, from: shifted(SEAT, { x: 0.65, z: 0.05 }), onto: ["ground"] } } };
    const saddleHolds: readonly IAutoMovieMotionJoin[] = ([["left", "mane"], ["right", "pommel"]] as const).map(([side, on]) => {
      const { a, b, ...join } = grip.bar({ body: "a", side, on: onPart("horse", on), radius: 0.015 });
      return { ...join, a, b: facing(b) };
    });
    const played = playActs({
      seconds: 4.6,
      bodies: [ground, horse.body, besideRider],
      declarations: [horse.declaration, rider.declaration],
      statements: [AutoMovieMotionMount.mount({
        id: "mounts", from: STAGE_START, body: "a", on: SEAT, side: "left",
        holds: saddleHolds,
        step: { ...STEP, hold: tilted(35) }, rests: { ...RESTS, hold: tilted(35) },
        clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"), times: STEP_MOUNT_TIMES,
      })],
    });
    const order = ["holds", "steps", "rises", "behind", "over", "planted", "seated"] as const;
    for (let i = 1; i < order.length; i++) {
      assert.ok(played.second(`mounts/${order[i]}`) > played.second(`mounts/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
    }
    const seated: number = played.second("mounts/seated");
    assertNear(distanceOf(played.frame("a", "seat", seated).position, played.frame("horse", "seat", seated).position), 0, "seated on horse seat", 0.08);
  });

  test("dismount plays through the SDK from seated start to standing on ground", (): void => {
    const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const horse = placeModel({
      declaration: AutoMovieArchetypeHorse.create({
        ...HORSE_INPUTS.horse, id: "horse",
        tack: {
          mane: { grip: 0.03, run: 0.2 },
          saddle: { seatSize: 0.4318, saddleMass: 5.4, stirrupWidth: 0.12, stirrupDrop: 0.675, swing: 35, segments: 6, letOut: 0.1, takeUp: 0.1 },
        },
      }, 1),
      at: ORIGIN, fixed: true,
    });
    const { placed: rider, rig } = placePerson.withRig({ id: "a", person: "m-average", at: ORIGIN });
    const seatOn = rig.sites?.find((site) => site.id === "seat")?.on;
    assert.ok(seatOn?.type === "link");
    const under = seatOn.frame.position;
    const seatedRider = {
      ...rider.body,
      start: {
        in: SEAT,
        place: { position: { x: -under.x, y: -under.y, z: -under.z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        values: [
          { of: "leftUpperLeg", axis: "flexion", value: 45 }, { of: "rightUpperLeg", axis: "flexion", value: 45 },
          { of: "leftUpperLeg", axis: "abduction", value: 20 }, { of: "rightUpperLeg", axis: "abduction", value: 20 },
          { of: "leftLowerLeg", axis: "flexion", value: 45 }, { of: "rightLowerLeg", axis: "flexion", value: 45 },
        ],
      },
    };
    const saddleHolds: readonly IAutoMovieMotionJoin[] = ([["left", "mane"], ["right", "pommel"]] as const).map(([side, on]) => {
      const { a, b, ...join } = grip.bar({ body: "a", side, on: onPart("horse", on), radius: 0.015 });
      return { ...join, a, b: facing(b) };
    });
    const saddleStep: IAutoMovieMotionJoin = { ...STEP, hold: tilted(35) };
    const saddleRests: IAutoMovieMotionJoin = { ...RESTS, hold: tilted(35) };
    const played = playActs({
      seconds: 5,
      bodies: [ground, horse.body, seatedRider],
      declarations: [horse.declaration, rider.declaration],
      statements: [
        AutoMovieMotionContact.bear({ id: "sits", from: STAGE_START, lasts: { type: "instant", id: "holds/end" }, balanced: [], pose: UNSTATED, ends: [{ a: SEAT, b: onPart("a", "seat"), hold: seatHoldOf("a") }] }),
        AutoMovieMotionPassage.ride({
          id: "holds", from: STAGE_START, arrives: 0.5, lasts: 0.1, balanced: [], pose: UNSTATED, carrier: null,
          seats: [saddleStep, saddleRests, ...saddleHolds],
        }),
        AutoMovieMotionMount.dismount({
          id: "dismounts", from: { type: "instant", id: "holds/end" }, body: "a", on: SEAT, side: "left",
          holds: saddleHolds,
          step: saddleStep, rests: saddleRests, clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"), footHold: footHoldOf("a"),
          onto: ["ground"], times: DISMOUNT_TIMES, landing: LANDING,
        }),
      ],
    });
    const order = ["rises", "over", "behind", "down", "lands", "stands"] as const;
    for (let i = 1; i < order.length; i++) {
      assert.ok(played.second(`dismounts/${order[i]}`) > played.second(`dismounts/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
    }
    const stands: number = played.second("dismounts/stands");
    assertNear(played.frame("a", "leftSole", stands).position.y, 0, "left foot landed on ground", 0.03);
    assertNear(played.frame("a", "rightSole", stands).position.y, 0, "right foot landed on ground", 0.03);
  });
});
