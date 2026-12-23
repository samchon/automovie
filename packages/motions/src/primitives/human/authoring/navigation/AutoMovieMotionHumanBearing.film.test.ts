import type { IAutoMovieBodyMeasure, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingDuring, actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { here } from "../../../../internal/test/here";
import { heldPose, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { unlikeHumans } from "../../../../internal/test/motions/unlikeHumans";
import { AutoMovieMotionHumanChain as Chain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanBearing as Bearing } from "./AutoMovieMotionHumanBearing";

const session = motionSession.file();
const location = here();
/** A quarter turn that brings a surface's +Y toward somebody who faces +Z. */
const UPRIGHT = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);

describe("bearings in the film", () => {
  test("a hand bears on an upright surface before the body for the stated window", () => {
    const leaned = (body: string, share: number): string[] => playHumanOperand.feature({
      name: `bearing-hand-${body}-${share * 100}`, location, performers: [{ subject: "a", body }],
      fitted: (measure: IAutoMovieBodyMeasure) => ({
        composition: playHumanOperand.compose({
          location, phases: [{ name: "reach", length: 0.8 }, { name: "borne", length: 1, event: true }, { name: "free", length: 0.6, event: true }],
          declare: () => [Bearing.bear<string>({
            effector: { type: "hand", side: "right" }, start: "borne", end: "free", shape: "flat",
            target: { type: "world", transform: {
              position: { x: -measure.shoulderHalfWidth, y: measure.shoulderHeight - 0.1, z: share * (measure.upperArm + measure.forearm) },
              rotation: UPRIGHT,
            } },
          })],
        }),
      }),
      promises: [
        { type: "contact", part: "rightHand", open: false, during: actingAt("start") },
        { type: "contact", part: "rightHand", open: true, during: actingDuring("borne", "free") },
        { type: "travel", point: { type: "region", region: "palmRight" }, from: actingEvent("start"), to: actingEvent("borne"), along: { x: 0, y: 0, z: 1 }, minimum: 0.2 },
        { type: "travel", point: { type: "region", region: "palmRight" }, from: actingEvent("borne"), to: actingEvent("free"), maximum: 0.005 },
        { type: "end", base: "standing" },
      ],
    }, session);
    for (const body of ["m-average", "f-small"]) {
      assert.deepEqual(leaned(body, 0.85), [], body);
      assert.notDeepEqual(leaned(body, 5), [], body);
    }
  });

  test("a chest gives way as far as it is pressed and no further than stated", () => {
    for (const [person, body] of unlikeHumans.BODIES) {
      /** The breastbone pressed by something so far inside its skin. */
      const pressed = (inside: number, depth: number) => {
        const compress = Bearing.compress<string>({
          site: { type: "site", site: "sternum" }, depth, start: "press", end: "recoil",
          by: { type: "offset", of: { type: "site", site: "sternum" }, transform: { position: { x: 0, y: -inside, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() } },
        });
        const play: IAutoMovieMotionHumanPlay = {
          name: "compress",
          law: {
            type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "bearingCompress", name: "chest", over: ["base"] }], policy: {},
          },
          binding: {
            timing: { phases: ["wait", "press", "recoil"].map((name) => ({ name, length: 1, fixed: true })) },
            operands: { chest: compress },
          },
        };
        const performance: IAutoMovieMotionPerformance = {
          type: "performance", id: "chest", location, performers: [unlikeHumans.performer(body)(location, "a", [play])],
        };
        return session().motion.author.prepare(performance);
      };
      for (const [inside, given] of [[0.03, 0.02], [0.01, 0.01], [-0.05, 0]] as const) {
        const prepared = pressed(inside, 0.02);
        if (!prepared.success) assert.fail(`${person}: ${JSON.stringify(prepared.errors)}`);
        const depth = (second: number): number => readPerformance(prepared.value, second).performers[0]!.motion?.pose.compression ?? 0;
        // The breastbone's normal and its front lie within some degrees of each other.
        assert.ok(Math.abs(depth(1.5) - given) < 0.002, `${person}: ${depth(1.5)} m of ${given}`);
        assert.equal(depth(0.5), 0, person);
        assert.equal(depth(2.5), 0, person);
      }
      assert.ok(!pressed(0.2, 0.15).success, person);
      assert.ok(!pressed(0.02, 0).success, person);
    }
  });

  test("one person rests on another's back while both take their part of the hold", () => {
    const partners = { bearer: "bearer", borne: "borne" } as const;
    const part = (role: "bearer" | "borne", missing = false): IAutoMovieMotionHumanPlay => ({
      name: role,
      law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "bearPerson", name: "weight", over: ["base"] }],
        policy: role === "bearer" ? { overlay: true } : { yields: ["head"] },
      },
      binding: {
        timing: { phases: [{ name: "lift", length: 1, fixed: true }, { name: "held", length: 1, fixed: true }, { name: "down", length: 1, fixed: true }] },
        operands: { weight: Bearing.couple<string>({
          role, partners: missing ? { ...partners, bearer: "nobody" } : partners, start: "held", end: "down", reach: "start", back: "end",
          key: {
            rests: "abdomen", on: "upperBack", turn: 0, pitch: 20, legs: [70, 90, 20], straddles: true, clings: ["shoulderLeft", "shoulderRight"],
            holds: [{ grips: { type: "borne", region: "thighFrontLeft" } }, { grips: { type: "borne", region: "thighFrontRight" } }],
          },
        }) },
      },
    });
    const own = (event: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "borne", action: "act", event });
    const carried = (bearer: string, borne: string, missing = false): string[] => {
      const held = { type: "between", from: own("held"), to: own("down") } as const;
      return playHumanOperand.feature({
        name: `bearing-couple-${bearer}-${borne}`, location,
        performers: [{ subject: "bearer", body: bearer }, { subject: "borne", body: borne, at: { x: 0, y: 0, z: -0.45 } }],
        composition: [
          Chain.subject("bearer").play({ id: "stand", location, ...heldPose("stand", 3) }).over({ id: "act", location, ...part("bearer", missing) }),
          Chain.subject("borne").play({ id: "act", location, ...part("borne", missing) }),
        ],
        promises: [
          { type: "meet", during: held, a: { type: "region", subject: "borne", region: "abdomen" }, b: { type: "region", subject: "bearer", region: "upperBack" } },
          { type: "contact", subject: "borne", part: "leftFoot", open: false, during: held },
          { type: "contact", subject: "bearer", part: "leftHand", with: "borne", open: true, during: held },
          { type: "end", subject: "borne", base: "standing" },
        ],
      }, session);
    };
    assert.deepEqual(carried("m-average", "f-small"), []);
    assert.deepEqual(carried("m-large", "m-average"), []);
    assert.notDeepEqual(carried("m-average", "f-small", true), []);
  });
});
