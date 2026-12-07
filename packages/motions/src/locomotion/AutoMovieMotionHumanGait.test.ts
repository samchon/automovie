import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "../index";
import { prepareReadPreparedVector } from "../internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

/**
 * Displayed ankles remain reachable during a curved approach and turn.
 *
 * Scenarios:
 *
 * 1. A 90° arrival after passing a via point keeps ankle errors below 2 mm
 *    immediately before toe-offs and heel strikes.
 * 2. The pelvis finishes over the requested floor destination with its rig
 *    offset turned to face +X.
 */
function arrivalTurn(body: IAutoMovieMotionHumanBody): void {
  const to: IAutoMovieVector3 = { x: 1.5, y: 0, z: 4 };
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk",
      performers: [
        {
          subject: "w0",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("w0").play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: {
          to,
          via: [{ x: 1.5, y: 0, z: 1.5 }],
          face: 90,
          stride: 0.9,
          armSwing: 1.5,
          elbows: 10,
        },
      }).node,
    });
  const segment: IAutoMovieMotionHumanSegment = performance.segments("w0")[0]!;
  const readBones: ReturnType<typeof performance.bones> = performance.bones(
    "w0",
  );
  const ankles: Record<"left" | "right", (t: number) => IAutoMovieVector3> = {
    left: ankle("leftLeg"),
    right: ankle("rightLeg"),
  };
  function ankle(
    limb: IAutoMovieMotionHumanPreparedLimb["limb"],
  ): (t: number) => IAutoMovieVector3 {
    const track: IAutoMovieMotionHumanPreparedLimb | undefined =
      segment.motion.tracks.find(
        (track: IAutoMovieMotionHumanPreparedTrack): track is IAutoMovieMotionHumanPreparedLimb =>
          track.type === "limb" && track.limb === limb,
      );
    assert.ok(track !== undefined, `the walk publishes the ${limb} ankle target`);
    return prepareReadPreparedVector(track!.position);
  }
  for (const kind of ["ToeOff", "HeelStrike"] as const)
    assert.ok(segment.motion.events.some((event: IAutoMovieMotionEvent): boolean =>
        event.name.includes(kind),
      ), `the walk publishes ${kind} boundaries`);
  for (const e of segment.motion.events) {
    if (!/HeelStrike|ToeOff/.test(e.name)) continue;
    const local: number = e.time - 0.002;
    const seconds: number = segment.offset + local;
    if (seconds < segment.entryTime) continue;
    const bones = readBones(seconds);
    for (const side of ["left", "right"] as const) {
      const goal: IAutoMovieVector3 = ankles[side](local);
      const shown: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition;
      const miss: number = AutoMovieEngineVector3.distance(goal, shown);
      const hip = bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
      const knee = bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition;
      const length: number =
        AutoMovieEngineVector3.distance(hip, knee) +
        AutoMovieEngineVector3.distance(knee, shown);
      const joint = miss > 0.002
        ? performance.pose("w0")(seconds).joints.find(
            ({ bone }) => bone === `${side}UpperLeg`,
          )
        : undefined;
      assert.ok(miss <= 0.002, `${e.name} keeps the ${side} ankle within 2 mm (miss ${miss} m at local ${local} s, target ${JSON.stringify(goal)}, shown ${JSON.stringify(shown)}, hip reach ${AutoMovieEngineVector3.distance(hip, goal)} of ${length} m, upper leg ${JSON.stringify(joint)})`);
    }
  }
  const hips: IAutoMovieResolvedBone = readBones(performance.end)[
    AutoMovieEngineBoneIndex.hips
  ]!;
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hips.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  // The destination places the rig origin. At the requested +90° yaw, a
  // pelvis rest offset of (x, y, z) becomes (z, y, -x).
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const miss: number = Math.hypot(
    hips.worldPosition.x - (to.x + rest.z),
    hips.worldPosition.z - (to.z - rest.x),
  );
  const angle: number = Math.atan2(Math.abs(forward.z), forward.x);
  assert.ok(miss <= 0.02 && angle <= Math.PI / 60, `the pelvis stands within 2 cm of its goal and faces +X within 3° (miss ${miss} m, heading error ${(angle * 180) / Math.PI}°)`);
}

/**
 * A short walk cut in from standing holds the material point of each rocker.
 *
 * Scenarios:
 *
 * 1. During the opening push, the displayed toe stays on its floor point
 *    as the heel lifts.
 * 2. During loading, the newly landed heel stays on its strike point.
 */
function shortWalkRockers(body: IAutoMovieMotionHumanBody): void {
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk-contact",
      performers: [
        {
          subject: "walker",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("walker")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 1 },
        })
        .until({ type: "share", ratio: 0.5 })
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to: { x: 0, y: 0, z: 0.5 } },
        }).node,
    });
  const walk: IAutoMovieMotionHumanSegment = take.segments("walker")[1]!;
  const bones: ReturnType<typeof take.bones> = take.bones("walker");
  const contacts: readonly IAutoMovieMotionHumanPreparedContact[] =
    walk.motion.contacts;
  const toe: IAutoMovieMotionHumanPreparedContact | undefined = contacts.find(
    (c: IAutoMovieMotionHumanPreparedContact): boolean => c.socket === "toe",
  );
  const strike: IAutoMovieMotionEvent = walk.motion.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name.endsWith("HeelStrike1"),
  )!;
  const heel: IAutoMovieMotionHumanPreparedContact | undefined = contacts.find(
    (c: IAutoMovieMotionHumanPreparedContact): boolean =>
      c.socket === "heel" &&
      nclose(c.start * walk.motion.end, strike.time, 1e-9),
  );
  assert.ok(toe !== undefined && heel !== undefined, "both rockers declare their actual sole socket");
  if (toe === undefined || heel === undefined) return;
  function socket(
    contact: IAutoMovieMotionHumanPreparedContact,
    kind: "toe" | "heel",
    u: number,
  ): IAutoMovieVector3 {
    const side: "Left" | "Right" = contact.part === "leftFoot"
      ? "Left"
      : "Right";
    const frame: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["toeLeft"] =
      body.surfaces.sockets[`${kind}${side}`];
    const time: number = walk.offset +
      walk.motion.end * (contact.start + u * (contact.end - contact.start));
    const bone: IAutoMovieResolvedBone =
      bones(time)[AutoMovieEngineBoneIndex[frame.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, frame.point),
    );
  }
  for (const [kind, contact] of [
    ["toe", toe],
    ["heel", heel],
  ] as const) {
    const anchor: IAutoMovieVector3 = socket(contact, kind, 0);
    for (const u of [0.25, 0.5, 0.75, 0.99]) {
      const point: IAutoMovieVector3 = socket(contact, kind, u);
      assert.ok(Math.abs(point.y) <= AutoMovieEngineFilmTolerance.SLIP &&
          vclose(point, anchor, AutoMovieEngineFilmTolerance.SLIP), `the displayed ${kind} keeps its floor point at stance share ${u}`);
    }
  }
  assert.ok(socket(toe, "heel", 0.75).y - socket(toe, "heel", 0).y >
      AutoMovieEngineFilmTolerance.SITE, "rocking from the planted toe visibly lifts the heel");
}

/**
 * `AutoMovieMotionHumanGait.walk` displays its feet where its plan puts them.
 *
 * Scenarios:
 *
 * 1. A 90° arrival after passing a via point keeps ankle errors below 2 mm
 *    immediately before toe-offs and heel strikes, and the pelvis finishes
 *    over the requested floor destination with its rig offset turned to face
 *    +X.
 * 2. A short walk cut in from standing holds the material point of each rocker:
 *    the toe on its floor point as the heel lifts in the opening push, and the
 *    newly landed heel on its strike point during loading.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The displayed arrival turn and the rockers of a short walk follow their prepared controls.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates the stock walk through an arrival turn and a short walk cut in from standing.
 * @evidence contracts/development/testing.md#independent-expectations The displayed arrival compares the pelvis with the destination plus the rig's rest offset at the requested yaw, within 2 cm and 3 degrees. Each rocker must hold its displayed world-space socket at the floor, and the forefoot rocker must lift the heel.
 */
describe("AutoMovieMotionHumanGait walk", () => {
  test("displays the walk's feet and pelvis where its arrival and rockers place them", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    arrivalTurn(body);
    shortWalkRockers(body);
  });
});
