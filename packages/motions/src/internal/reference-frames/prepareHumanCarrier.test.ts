import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { readHumanPostureRootFrame } from "./readHumanPostureRootFrame";
import { prepareHumanCarrier } from "./prepareHumanCarrier";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { preparedMotion } from "../test/motions/preparedMotion";

/**
 * An overlay's prepared carrier supplies the carrying action's posture, root
 * frame and first material support on the overlay's clock.
 *
 * Scenarios:
 *
 * 1. The walk carries an overlay that begins 1.5 s into it and plants on a box.
 * 2. Overlay seconds 0.5, -5 and 5 read carrier seconds 2, 0 and 3.
 * 3. Repeated reads of the same overlay second read the same prepared posture.
 * 4. A carrier planted only on the ground publishes no material support.
 * 5. A whole-body turn about a pivot moves the root the carrier frame supplies.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the action's identity, clock bounds, material support and turning root frame.
 * @evidence contracts/development/testing.md#behavioral-verification Binds a prepared carrier on a typed placed segment with a recording posture track, then observes its posture and root frame.
 * @evidence contracts/development/testing.md#independent-expectations The overlay starts at 3.5 s on a carrier whose zero is 2 s, so the local second is 1.5 plus the overlay second, bounded by 0 and 3 s. The named box is the first nonground support.
 */
describe("prepareHumanCarrier", () => {
  test("supplies the carrier's posture, root frame and material support on the overlay clock", async () => {
    const { state, context } = await standingPerformanceState();
    const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
    const previous: IAutoMovieMotionHumanSegment = {
      ...person.segments[0]!,
      name: "walk",
      offset: 2,
      entryTime: 2,
      end: 5,
      motion: {
        ...preparedMotion.of([]),
        end: 3,
        contacts: [
          {
            part: "leftFoot",
            kind: "plant",
            start: 0,
            end: 1,
            support: { kind: "ground" },
          },
          {
            part: "rightFoot",
            kind: "plant",
            start: 0,
            end: 1,
            support: { kind: "prop", subject: "box" },
          },
        ],
      },
    };
    function beneath(
      read: (t: number) => IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanActionContext {
      return {
        ...context,
        offset: 3.5,
        beneath: [
          preparedMotion.part({
            tracks: [
              {
                type: "posture",
                name: "carrier",
                slot: 0,
                over: false,
                start: -1.5,
                end: 1.5,
                channels: ["root"],
                driven: ["root"],
                read,
              },
            ],
          }),
        ],
      };
    }
    const calls: number[] = [];
    const overlay = beneath((t) => {
      const local: number = t + 1.5;
      calls.push(local);
      return { ...person.initial, root: { x: local, y: 0.9, z: 0 } };
    });
    const carrier = prepareHumanCarrier(overlay, previous);
    assert.deepStrictEqual([carrier.name, carrier.support], ["walk", { kind: "prop", subject: "box" }], "the carrying action and its support");
    assert.deepStrictEqual([0.5, -5, 5].map((t: number): number => carrier.posture(t).root.x), [2, 0, 3], "the overlay's second on the carrier's bounded clock");

    calls.length = 0;
    carrier.posture(0.5);
    carrier.posture(0.5);
    assert.deepStrictEqual(calls, [2, 2], "each read uses the prepared carrier");

    assert.ok(prepareHumanCarrier(overlay, {
        ...previous,
        motion: { ...previous.motion, contacts: [previous.motion.contacts[0]!] },
      }).support === undefined, "no material support on the ground alone");

    const tumbling: IAutoMovieMotionHumanPosture = {
      ...person.initial,
      root: { x: 0.2, y: 0.9, z: -0.1 },
      yaw: 25,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
      rotation: {
        about: { x: 0, y: 1.6, z: 0.3 },
        turn: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(40),
      },
    };
    const turned = prepareHumanCarrier(beneath(() => tumbling), previous)
      .frame(0.5).transform;
    const expected = readHumanPostureRootFrame(tumbling);
    assert.ok(vclose(turned.position, expected.position, 1e-12) &&
        qclose(turned.rotation, expected.rotation) &&
        !vclose(turned.position, tumbling.root, 1e-3), "the carrier frame follows the root around the pivot");
  });
});
