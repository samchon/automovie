import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAerial,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";

/** Play a standing take-off template, then the landing, on one performer. */
function perform<P extends AutoMovieMotionHumanAerial.IJump>(
  body: IAutoMovieMotionHumanBody,
  name: string,
  template: IAutoMovieMotionHumanTemplate<P>,
  params: P,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: name,
    performers: [
      {
        subject: "j",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("j")
      .play({ name, params, template })
      .play({
        name: "land",
        params: { recover: 0.6 },
        template: AutoMovieMotionHumanAerial.land,
      }).node,
  });
}

describe("AutoMovieMotionHumanAerial jump, salto and land", () => {
  test("a landing that rises beyond the apex leaves only the admitted push", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: AutoMovieMotionHumanAerial.ISalto = {
      apex: 0.7, push: 0.5, depth: 90, shape: "tuck", somersaults: 1,
      to: { type: "root", entity: "lift" },
    };
    function rise(second: number): IAutoMovieRigidTransform {
      return {
        position: { x: 0, y: 10 * second, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    }
    const result: ReturnType<typeof AutoMovieMotionHumanAerial.salto> =
      AutoMovieMotionHumanAerial.salto(motionActionContext(body, params, {
        props: [{ subject: "lift", frame: rise(0), points: {}, motion: rise }],
      }));
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors[0]!.axis, "land");
    const { contacts, end, events, tracks }: typeof result.value = result.value;
    assert.equal(events.length, 1);
    assert.equal(events[0]!.name, "takeoff");
    assert.ok(nclose(end, events[0]!.time));
    assert.ok(tracks.every((track: IAutoMovieMotionHumanPreparedTrack): boolean => track.end <= end));
    const pivots: readonly IAutoMovieMotionHumanPreparedContact[] = contacts.filter(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean => contact.kind === "pivot",
    );
    assert.equal(pivots.length, 2);
    assert.ok(pivots.every((contact: IAutoMovieMotionHumanPreparedContact): boolean => nclose(contact.end, 1)));
    assert.equal(result.value.decisive, undefined);
  });

  /**
   * Jump, somersault and land from standing.
   *
   * Scenarios:
   *
   * 1. A 0.4 m jump leaves at `takeoff` and flies `sqrt(8 apex / g)` seconds
   *    to the end; the hips rise 0.4 m above their take-off height and come
   *    back to it. The landing touches down at its start and stands by
   *    `stood`, the hips back within 2 cm of their standing height. The feet
   *    touch down on their balls, the heels still raised as the push left
   *    them, and stand with the heels down.
   * 2. A standing back tuck of 0.7 m from a 90 degree crouch turns the body
   *    upside down at the middle of its flight and lands with the head above
   *    the hips again.
   * 3. A front tuck to a spot 1.2 m ahead flies from the push's displayed
   *    release: its centre of mass rises at `sqrt(2 g apex)` from there and
   *    follows the ballistic path to the touchdown, where the landing takes
   *    the soles on the floor. It turns upside down at the middle and stands
   *    with the hips 1.2 m ahead of where they stood.
   * 4. An apex of no height refuses before any motion is planned.
   */
  test("jumps, somersaults and lands from standing", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const g: number = AutoMovieCoreGravity.STANDARD;
    const hips = (take: AutoMovieMotionHumanPerformance) => {
      const bones = take.bones("j");
      return (t: number): number =>
        bones(t)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    };
    const event = (segment: IAutoMovieMotionHumanSegment, name: string): number =>
      segment.offset + segment.motion.events.find((e) => e.name === name)!.time;

    const apex: number = 0.4;
    const jump = perform(body, "jump", AutoMovieMotionHumanAerial.jump, {
      apex,
      push: 0.5,
    });
    const [up, down] = jump.segments("j");
    const takeoff: number = event(up!, "takeoff");
    assert.ok(nclose(up!.offset + up!.motion.end - takeoff, Math.sqrt((8 * apex) / g), 1e-6));
    const y = hips(jump);
    const standing: number = y(0);
    const left: number = y(takeoff);
    assert.ok(
      nclose(y(takeoff + Math.sqrt((2 * apex) / g)) - left, apex, 0.01),
      `rise ${y(takeoff + Math.sqrt((2 * apex) / g)) - left} m`,
    );
    assert.ok(nclose(event(down!, "touchdown"), down!.offset, 1e-9));
    assert.ok(event(down!, "stood") > event(down!, "touchdown"));
    assert.ok(
      nclose(y(down!.offset + down!.motion.end), standing, 0.02),
      `stands at ${y(down!.offset + down!.motion.end)} m against ${standing} m`,
    );
    const feet = jump.bones("j");
    const level = (t: number): number =>
      Math.min(
        ...(["leftFoot", "rightFoot"] as const).map(
          (bone) =>
            AutoMovieCoreQuaternion.rotateVector(
              feet(t)[AutoMovieCoreBoneIndex[bone]]!.worldRotation,
              { x: 0, y: 1, z: 0 },
            ).y,
        ),
      );
    assert.ok(level(down!.offset) < Math.cos((10 * Math.PI) / 180), `touches down on the balls, heels raised: ${level(down!.offset)}`);
    assert.ok(level(down!.offset + down!.motion.end) > Math.cos(Math.PI / 180), `stands with the heels down: ${level(down!.offset + down!.motion.end)}`);

    const tuck = perform(body, "salto", AutoMovieMotionHumanAerial.salto, {
      apex: 0.7,
      push: 0.5,
      depth: 90,
      somersaults: -1,
      shape: "tuck",
    });
    const [turn, landed] = tuck.segments("j");
    const bones = tuck.bones("j");
    const upright = (t: number): number =>
      bones(t)[AutoMovieCoreBoneIndex.head]!.worldPosition.y -
      bones(t)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    const flightStart: number = event(turn!, "takeoff");
    const flightEnd: number = turn!.offset + turn!.motion.end;
    assert.ok(upright((flightStart + flightEnd) / 2) < 0, "upside down mid-flight");
    assert.ok(upright(landed!.offset + landed!.motion.end) > 0, "upright after landing");

    // The world target locates the posture root. The rig can offset the
    // displayed hip joint from that origin, even in a quiet stance.
    const origin: IAutoMovieVector3 = motionActionContext(body, {}).entry.posture.root;
    const ahead: number = 1.2;
    const travel = perform(body, "salto", AutoMovieMotionHumanAerial.salto, {
      apex: 0.7,
      push: 0.5,
      depth: 90,
      somersaults: 1,
      shape: "tuck",
      to: {
        type: "world",
        transform: {
          position: { x: origin.x, y: 0, z: origin.z + ahead },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    });
    const [front, stood] = travel.segments("j");
    assert.deepEqual(travel.errors, [], "the authored front tuck and landing both admit their displayed support");
    const across = travel.bones("j");
    function floor(t: number): IAutoMovieVector3 {
      return across(t)[AutoMovieCoreBoneIndex.hips]!.worldPosition;
    }
    const leaves: number = event(front!, "takeoff");
    const lands: number = front!.offset + front!.motion.end;
    assert.ok(floor(leaves).z > floor(0).z, "the planted push contributes forward travel before release");
    assert.ok(nclose(travel.posture("j")(0).root.z, origin.z, 0.005), "the jump starts at the standing root");
    const advance: number = floor(lands).z - floor(0).z;
    assert.ok(
      nclose(advance, ahead, 0.005),
      `the hips travelled ${advance} m to the ${ahead} m mark, from ${floor(0).z} m through ${floor(leaves).z} m at release to ${floor(lands).z} m at touchdown`,
    );
    const flipped = (t: number): number =>
      across(t)[AutoMovieCoreBoneIndex.head]!.worldPosition.y -
      floor(t).y;
    const centre = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    );
    const rise: number = Math.sqrt(2 * g * 0.7);
    const released: number = centre(across(leaves)).y;
    for (const t of [(leaves + lands) / 2, lands]) {
      const flown: number = t - leaves;
      const height: number = centre(across(t)).y;
      assert.ok(
        nclose(height, released + rise * flown - (g / 2) * flown ** 2, 0.002),
        `the centre of mass ${height} m at ${flown} s follows its ballistic rise from the release`,
      );
    }
    assert.ok(flipped((leaves + lands) / 2) < 0, "upside down mid-flight");
    const end: number = stood!.offset + stood!.motion.end;
    assert.ok(
      nclose(floor(end).z - floor(0).z, ahead, 0.05) &&
        nclose(floor(end).x - floor(0).x, 0, 0.05),
      `stands ${floor(end).z - floor(0).z} m ahead, ${floor(end).x - floor(0).x} m aside`,
    );

    const finding: IAutoMovieMotionError = readMotionFinding(AutoMovieMotionHumanAerial.jump(
      motionActionContext(body, { apex: 0, push: 0.5 }),
    ));
    assert.deepEqual([finding.kind, finding.path], ["parameter", "apex"]);
    const timing: IAutoMovieMotionError = readMotionFinding(
      AutoMovieMotionHumanAerial.jump(motionActionContext(body, { apex, push: -1 })),
    );
    assert.deepEqual([timing.kind, timing.path], ["parameter", "phases[0].length"]);
  });

  /**
   * Admit the flight and its clock before the push reads the entry.
   *
   * Scenarios:
   *
   * 1. A still entry takes off, decisive at its `takeoff` event.
   * 2. An entry moving 1 m/s refuses the two-foot push on its linear
   *    velocity and leaves no motion.
   * 3. The same moving entry with a negative push refuses only on the push's
   *    length, and with no apex as well only on the apex: the flight is
   *    solved, then the clock laid out, before the push is prepared.
   */
  test("a jump entered on the move refuses its take-off after admitting the flight and its clock", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: AutoMovieMotionHumanAerial.IJump = { apex: 0.4, push: 0.5 };
    const still: ReturnType<typeof AutoMovieMotionHumanAerial.jump> =
      AutoMovieMotionHumanAerial.jump(motionActionContext(body, params));
    assert.ok(still.success, "a still entry takes off");
    assert.equal(still.value.decisive, "takeoff", "the jump is decisive as the feet leave");
    assert.ok(
      still.value.events.some(({ name }: IAutoMovieMotionHumanPrepared["events"][number]): boolean => name === "takeoff"),
      "the decisive takeoff is one of the jump's events",
    );
    const entry: motionActionContext.IOptions = { velocity: { x: 0, y: 0, z: 1 } };
    const moving: ReturnType<typeof AutoMovieMotionHumanAerial.jump> =
      AutoMovieMotionHumanAerial.jump(motionActionContext(body, params, entry));
    assert.ok(!moving.success);
    assert.equal(moving.value, null, "a refused push leaves no motion to play");
    const finding: IAutoMovieMotionError = readMotionFinding(moving);
    assert.deepEqual([finding.kind, finding.path], ["base", "entry.velocity.linear"]);
    for (const [faults, path] of [
      [{ apex: 0.4, push: -1 }, "phases[0].length"],
      [{ apex: 0, push: -1 }, "apex"],
    ] as const) {
      const refused: ReturnType<typeof AutoMovieMotionHumanAerial.jump> =
        AutoMovieMotionHumanAerial.jump(motionActionContext<AutoMovieMotionHumanAerial.IJump>(body, faults, entry));
      assert.deepEqual(
        refused.success ? [] : refused.errors.map(({ path }: IAutoMovieMotionError): string => path),
        [path],
        `the moving entry refuses only on ${path}`,
      );
      assert.equal(refused.value, null);
    }
  });

  test("a tucked back salto with deep push-off lands on its authored backward target", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const targetZ: number = -0.7;
    const travel: AutoMovieMotionHumanPerformance = perform(
      body,
      "backSalto",
      AutoMovieMotionHumanAerial.salto,
      {
        somersaults: -1,
        apex: 0.7,
        push: 0.5,
        depth: 90,
        shape: "tuck",
        to: {
          type: "world",
          transform: {
            position: { x: 0, y: 0, z: targetZ },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      },
    );
    assert.deepEqual(travel.errors, []);
    const [salto, stood] = travel.segments("j");
    assert.ok(salto !== undefined && stood !== undefined);
    const across: ReturnType<AutoMovieMotionHumanPerformance["bones"]> = travel.bones("j");
    const floor = (t: number): IAutoMovieVector3 =>
      across(t)[AutoMovieCoreBoneIndex.hips]!.worldPosition;
    const lands: number = salto.offset + salto.motion.end;
    const landedRootZ: number = travel.posture("j")(lands).root.z;
    assert.ok(
      nclose(landedRootZ, targetZ, 0.005),
      `root landed at ${landedRootZ} m instead of ${targetZ} m`,
    );
    const end: number = stood.offset + stood.motion.end;
    assert.ok(
      nclose(floor(end).z - floor(0).z, targetZ, 0.05) &&
        nclose(floor(end).x - floor(0).x, 0, 0.05),
      `stands at (${floor(end).x - floor(0).x}, ${floor(end).z - floor(0).z}) m`,
    );
  });

  test("relaxes takeoff toe dorsiflexion back to neutral on flat standing landing", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-tall");
    const landed: AutoMovieMotionHumanPerformance = perform(
      body,
      "jump",
      AutoMovieMotionHumanAerial.jump,
      { apex: 0.4, push: 0.4 },
    );
    assert.deepEqual(landed.errors, []);
    const [, stood] = landed.segments("j");
    assert.ok(stood !== undefined);
    const terminal = landed.posture("j")(stood.offset + stood.motion.end);
    for (const bone of ["leftToes", "rightToes"] as const) {
      const angles = terminal.joints[bone] ?? [0, 0, 0];
      assert.ok(
        Math.abs(angles[0]) < 1e-6 && Math.abs(angles[1]) < 1e-6 && Math.abs(angles[2]) < 1e-6,
        `${bone} should return to neutral on landing recovery, got [${angles.join(", ")}]`,
      );
    }
  });
});
