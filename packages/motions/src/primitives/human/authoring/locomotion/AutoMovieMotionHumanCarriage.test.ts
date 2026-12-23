import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingAt, actingBends, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingRests, actingShows,
} from "../../../../executable/cases/feature/actingCase";
import { AutoMovieMotionHumanCarriage as Carriage } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();
const BODIES = ["m-average", "f-small"] as const;
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

describe("AutoMovieMotionHumanCarriage", () => {
  test("a carriage is there between its ways in and out, passes a moment and leaves the body as it was", () => {
    for (const body of BODIES) {
      const { clock, operations } = Carriage.over({
        length: 4, settle: 0.5, release: 0.5, hands: Carriage.HANDS.hips, angles: { chest: [10, 0, 0] },
        moments: [{ name: "nod", after: 1, rise: 0.3, hold: 0.4, fall: 0.3, angles: { head: [12, 0, 0] } }],
      });
      assert.deepEqual(playHumanOperand({
        name: `carriage-over-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => operations,
        promises: [
          actingOrder("carried", "nod", "nodHeld", "nodLeave", "nodEnd", "carriedEnd"),
          { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 4 - 1e-6, maximum: 4 + 1e-6 },
          actingMeets("palmLeft", "hipLeft", actingDuring("carried", "carriedEnd")),
          actingMeets("palmRight", "hipRight", actingDuring("carried", "carriedEnd")),
          actingBends("chest", "flexion", "carried", 10), actingBends("chest", "flexion", "carriedEnd", 10),
          actingBends("chest", "flexion", "end", 0),
          actingBends("head", "flexion", "nodHeld", 12), actingBends("head", "flexion", "nodEnd", 0),
          actingMoves("palmLeft", "start", "end", { maximum: SITE }),
        ],
      }, session), [], body);
    }
  });

  test("a walk in a carriage arrives where it was sent, the bearing kept on the way", () => {
    for (const body of BODIES) {
      const { clock, operation, operations } = Carriage.prepareWalk({
        to: { x: 0, y: 0, z: 3 }, carriage: { settle: 0.5, release: 0.5, angles: { chest: [10, 0, 0] } },
      });
      assert.deepEqual(playHumanOperand({
        name: `carriage-walk-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => [operation, ...operations],
        promises: [
          actingOrder("carried", "carriedEnd"),
          // The walk moves the chest too, so half of the stated bend tells the carriage from it.
          { type: "bend", bone: "chest", axis: "flexion", since: actingEvent("start"), during: actingAt("carried", "carriedEnd"), minimum: 5 },
          { type: "meet", a: { type: "joint", bone: "hips" }, b: { type: "world", point: { x: 0, y: 0, z: 3 } }, during: actingAt("end"), on: "floor", within: 0.02 },
          { type: "end", base: "standing" },
        ],
      }, session), [], body);
    }
  });

  test("hands folded before the body lie one on the other, under a face taken from the public ones", () => {
    for (const body of BODIES) {
      const { clock, operations } = Carriage.over({
        length: 3, settle: 0.7, release: 0.7, hands: Carriage.HANDS.claspedFront, face: Carriage.FACES.content,
      });
      assert.deepEqual(playHumanOperand({
        name: `carriage-clasped-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => operations,
        promises: [
          actingMeets("palmRight", "handBackLeft", actingDuring("carried", "carriedEnd")),
          actingShows("mouthSmileLeft", "carried", Carriage.FACES.content.channels.mouthSmileLeft),
          actingRests("mouthSmileLeft", "end"),
          actingMoves("palmRight", "start", "end", { maximum: SITE }),
        ],
      }, session), [], body);
    }
  });

  test("a hand sent past the arm is refused on its arm", () => {
    const { clock, operations } = Carriage.over({
      length: 3, settle: 0.5, release: 0.5,
      hands: [{ side: "right", at: { ahead: 6, fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 } } }],
    });
    assert.deepEqual(playHumanOperand({
      name: "carriage-past-the-arm", location, phases: clock, declare: () => operations,
      promises: [{ type: "refuse", axis: "right" }],
    }, session), []);
  });
});
