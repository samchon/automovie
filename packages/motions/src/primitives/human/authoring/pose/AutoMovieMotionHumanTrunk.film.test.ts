import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingAt,
  actingDuring,
  actingEvent,
  actingMoves,
} from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanTrunk as Trunk } from "./AutoMovieMotionHumanTrunk";

const session = motionSession.file();
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
const BODIES = ["m-average", "f-small"] as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;

const SPAN = {
  start: "lean",
  end: "rest",
  rise: { start: "lean", end: "held" },
  fall: { start: "release", end: "rest" },
} as const;

/** The operation over a standing body whose soles stay and which comes back. */
function played(
  name: string,
  body: string,
  operation: IAutoMovieMotionHumanOperand<string>,
  promises: readonly IMotionFeaturePromise[],
): string[] {
  return playHumanOperand({
    name: `trunk-${name}-${body}`,
    performers: [{ subject: "a", body }],
    phases: [
      { name: "settle", length: 0.4 },
      { name: "lean", length: 0.8, event: true },
      { name: "held", length: 0.6, event: true },
      { name: "release", length: 0.8, event: true },
      { name: "rest", length: 0.4, event: true },
    ],
    declare: () => [operation],
    promises: [
      actingMoves("soleLeft", "start", "held", { maximum: SITE }),
      actingMoves("soleRight", "start", "held", { maximum: SITE }),
      { type: "travel", point: { type: "joint", bone: "head" }, from: actingEvent("start"), to: actingEvent("rest"), maximum: SITE },
      ...promises,
    ],
  }, session);
}

/** A bone faces some degrees to the left and up at the peak and through the hold. */
function faces(bone: AutoMovieHumanoidBone, left: number, up: number): IMotionFeaturePromise {
  const yaw: number = left * Math.PI / 180;
  const pitch: number = up * Math.PI / 180;
  // So far away that the bone's own place turns the line by under a tenth of a degree.
  const far = 1000;
  return {
    type: "aim", bone, during: actingAt("held", "release"), maximum: ANGLE,
    at: {
      type: "world",
      point: { x: far * Math.sin(yaw) * Math.cos(pitch), y: far * Math.sin(pitch), z: far * Math.cos(yaw) * Math.cos(pitch) },
    },
  };
}

/** The hip joints go these metres along a direction by the peak. */
function hipsGo(along: IAutoMovieVector3, metres: number): IMotionFeaturePromise[] {
  return (["leftUpperLeg", "rightUpperLeg"] as const).map((bone): IMotionFeaturePromise => ({
    type: "travel", point: { type: "joint", bone }, along, from: actingEvent("start"), to: actingEvent("held"),
    minimum: metres - SITE, maximum: metres + SITE,
  }));
}

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

describe("the trunk over planted feet in the film", () => {
  test("a lean tilts the chest by its angle ahead or back, and the pelvis with it only from the hips", () => {
    for (const body of BODIES)
      for (const [name, azimuth, angle, share, hips] of [
        ["ahead", 0, 15, "hips", -15], ["far-ahead", 0, 20, "hips", -20],
        ["back", 180, 8, "hips", 8], ["spine", 0, 15, "spine", 0],
      ] as const)
        assert.deepEqual(played(`lean-${name}`, body, Trunk.lean<string>({
          ...SPAN, angle, share, toward: { type: "heading", azimuth },
        }), [
          faces("chest", 0, azimuth === 0 ? -angle : angle),
          faces("hips", 0, hips),
        ]), [], `${name} ${body}`);
  });

  test("a lean asked by a goal brings the mouth to a place ahead and below it", () => {
    for (const [body, y] of [["m-average", 1.45], ["f-small", 1.22]] as const)
      for (const [name, z] of [["near", 0.25], ["far", 0.32]] as const) {
        const target = world(0, y, z);
        assert.deepEqual(played(`lean-within-${name}`, body, Trunk.lean<string>({
          ...SPAN, share: "hips",
          within: [{ effector: { type: "head", point: "mouth" }, target, align: "contact" }],
        }), [{
          type: "apart", a: { type: "region", region: "mouth" }, b: { type: "world", point: { x: 0, y, z } },
          during: actingDuring("held", "release"), maximum: 2 * SITE,
        }]), [], `${name} ${body}`);
      }
  });

  test("a bow pitches the trunk by its angle with the hips as far back as they are sent", () => {
    for (const body of BODIES)
      for (const [name, angle, back] of [["plain", 20, undefined], ["back", 25, 0.05]] as const)
        assert.deepEqual(played(`bow-${name}`, body, Trunk.bow<string>({
          ...SPAN, angle, ...(back === undefined ? {} : { back }),
        }), [
          faces("chest", 0, -angle), faces("hips", 0, -angle), ...(back === undefined ? [] : hipsGo(AHEAD, -back)),
        ]), [], `${name} ${body}`);
  });

  test("a turn faces the chest along its yaw or at its target, and the head stays only when it is righted", () => {
    for (const body of BODIES) {
      for (const [name, degrees, righting] of [["left", 30, true], ["right", -20, false]] as const)
        assert.deepEqual(played(`turn-${name}`, body, Trunk.turn<string>({
          ...SPAN, by: { type: "yaw", degrees }, righting,
        }), [
          faces("chest", degrees, 0), faces("hips", 0, 0), faces("head", righting ? 0 : degrees, 0),
        ]), [], `${name} ${body}`);
      assert.deepEqual(played("turn-target", body, Trunk.turn<string>({
        ...SPAN, by: { type: "target", target: world(50 * Math.sin(Math.PI / 9), 0, 50 * Math.cos(Math.PI / 9)) },
      }), [faces("chest", 20, 0)]), [], body);
      assert.deepEqual(played("turn-hips", body, Trunk.turn<string>({
        ...SPAN, by: { type: "yaw", degrees: 15 }, share: "hips",
      }), [faces("hips", 15, 0), faces("chest", 15, 0)]), [], body);
    }
  });

  test("a crouch folds the knees by its angle or lowers the hips by its metres under an inclined trunk", () => {
    for (const body of BODIES) {
      for (const degrees of [50, 70])
        assert.deepEqual(played(`crouch-knee-${degrees}`, body, Trunk.crouch<string>({
          ...SPAN, depth: { type: "knee", degrees }, pitch: 20,
        }), [
          ...(["leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise => ({
            type: "bend", bone, axis: "flexion", during: actingAt("held", "release"), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
          })),
          faces("chest", 0, -20),
        ]), [], `${degrees} ${body}`);
      assert.deepEqual(played("crouch-metres", body, Trunk.crouch<string>({ ...SPAN, depth: 0.12, pitch: 10 }), [
        ...hipsGo({ x: 0, y: -1, z: 0 }, 0.12), faces("chest", 0, -10),
      ]), [], body);
    }
  });

  test("a turn past the spine, a lean past the hips and a crouch below the floor are refused", () => {
    for (const [name, operation] of [
      ["turn", Trunk.turn<string>({ ...SPAN, by: { type: "yaw", degrees: 100 } })],
      ["lean", Trunk.lean<string>({ ...SPAN, angle: 150, share: "hips", toward: { type: "heading", azimuth: 180 } })],
      ["bow", Trunk.bow<string>({ ...SPAN, angle: 179 })],
      ["crouch", Trunk.crouch<string>({ ...SPAN, depth: 3, pitch: 0 })],
    ] as const)
      assert.notDeepEqual(played(`past-${name}`, "m-average", operation, []), [], name);
  });

  test("a lean goes aside, turns about the ankles or comes from a hand's goal as well", () => {
    for (const body of BODIES) {
      assert.deepEqual(played("lean-aside", body, Trunk.lean<string>({
        ...SPAN, angle: 10, share: "hips", toward: { type: "heading", azimuth: 90 },
      }), [
        faces("chest", 0, 0),
        {
          type: "travel", as: "angle", point: { type: "joint", bone: "head" }, along: { x: 1, y: 0, z: 0 },
          from: actingEvent("start"), to: actingEvent("held"), maximum: 10,
        },
      ]), [], body);
      assert.deepEqual(played("lean-ankles", body, Trunk.lean<string>({
        ...SPAN, angle: 4, share: "ankles", toward: { type: "heading", azimuth: 0 },
      }), [faces("hips", 0, -4), faces("chest", 0, -4)]), [], body);
      assert.deepEqual(played("lean-hand", body, Trunk.lean<string>({
        ...SPAN, share: "hips",
        within: [{ effector: { type: "hand", side: "right", surface: "palm" }, target: world(-0.2, 0.9, 0.75), align: "contact" }],
      }), [{
        type: "apart", a: { type: "joint", bone: "rightUpperArm" }, b: { type: "world", point: { x: -0.2, y: 0.9, z: 0.75 } },
        during: actingDuring("held", "release"), maximum: 1, per: { measures: ["upperArm", "forearm", "hand"] },
      }]), [], body);
    }
  });

  test("a crouch moves the hips as far back as it is told", () => {
    for (const body of BODIES)
      assert.deepEqual(played("crouch-back", body, Trunk.crouch<string>({ ...SPAN, depth: 0.12, pitch: 20, back: 0.06 }), [
        ...hipsGo(AHEAD, -0.06), ...hipsGo({ x: 0, y: -1, z: 0 }, 0.12),
      ]), [], body);
  });

  test("the head brings the mouth to a place and holds it there over soles that stay", () => {
    for (const [body, y] of [["m-average", 1.5], ["f-small", 1.3]] as const)
      assert.deepEqual(played("head", body, Trunk.head<string>({
        start: "lean", time: "held", holdEnd: "release", end: "rest",
        goal: { effector: { type: "head", point: "mouth" }, target: world(0, y, 0.25), align: "contact" },
      }), [{
        type: "apart", a: { type: "region", region: "mouth" }, b: { type: "world", point: { x: 0, y, z: 0.25 } },
        during: actingDuring("held", "release"), maximum: 2 * SITE,
      }]), [], body);
  });
});
