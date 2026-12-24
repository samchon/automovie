import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingBends, actingDuring, actingEvent, actingMeets, actingOrder,
} from "../../../../executable/cases/feature/actingCase";
import { AutoMovieMotionHumanSecondarySway as SecondarySway } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanSecondarySway", () => {
  test("a turn stops short, rocks to a rest on its angles and gives way to the next", () => {
    for (const body of BODIES) {
      const { clock, operations } = SecondarySway.turns({
        turns: [
          {
            name: "round", approach: 0.3, hold: 1.2, angles: { head: [0, 0, 30] },
            settling: { angles: { head: [0, 0, 4] }, count: 2, keep: 0.4 },
          },
          { name: "back", approach: 0.3, hold: 0.6, angles: { head: [0, 0, -20] } },
        ],
        retract: 0.6,
      });
      assert.deepEqual(playHumanOperand({
        name: `sway-turns-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => operations,
        promises: [
          actingOrder("round", "roundLeave", "back", "backLeave"),
          // The first of two rocks is over the turn a quarter into itself.
          {
            type: "bend", bone: "head", axis: "twist", since: actingEvent("round"), minimum: 2,
            during: { type: "at", instants: [{ type: "share", from: actingEvent("round"), to: actingEvent("roundLeave"), share: 0.125 }] },
          },
          actingBends("head", "twist", "round", 30), actingBends("head", "twist", "roundLeave", 30),
          actingBends("head", "twist", "back", -20), actingBends("head", "twist", "end", 0),
        ],
      }, session), [], body);
    }
  });

  test("a gust from the left bends the body to the left while a hand keeps the hat down", () => {
    for (const body of BODIES) {
      const { clock, operations } = SecondarySway.gusts({
        length: 4, settle: 0.4, release: 0.4,
        gusts: [{
          name: "gust", after: 0.4, rise: 0.4, hold: 1, fall: 0.6,
          lean: { degrees: 6, azimuth: 90 }, hands: SecondarySway.SHELTER.crown,
        }],
      });
      assert.deepEqual(playHumanOperand({
        name: `sway-gust-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => operations,
        promises: [
          actingOrder("gust", "gustHeld", "gustLeave", "gustEnd"),
          actingMeets("palmRight", "crown", actingDuring("gustHeld", "gustLeave")),
          {
            type: "travel", point: { type: "region", region: "neckLeft" }, along: { x: 1, y: 0, z: 0 },
            from: actingEvent("gust"), to: actingEvent("gustHeld"), minimum: 0.03,
          },
          {
            type: "travel", point: { type: "region", region: "neckLeft" },
            from: actingEvent("start"), to: actingEvent("end"), maximum: 0.005,
          },
        ],
      }, session), [], body);
    }
  });

  test("a gust from ahead and one from behind bend the body into them and let it come back", () => {
    for (const body of BODIES)
      for (const [name, azimuth, along] of [["ahead", 0, 1], ["behind", 180, -1]] as const) {
        const { clock, operations } = SecondarySway.gusts({
          length: 4, settle: 0.4, release: 0.4,
          gusts: [{ name: "gust", after: 0.4, rise: 0.4, hold: 1, fall: 0.6, lean: { degrees: 6, azimuth } }],
        });
        assert.deepEqual(playHumanOperand({
          name: `sway-gust-${name}-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
          declare: () => operations,
          promises: [
            actingOrder("gust", "gustHeld", "gustLeave", "gustEnd"),
            {
              type: "travel", point: { type: "region", region: "neckLeft" }, along: { x: 0, y: 0, z: along },
              from: actingEvent("gust"), to: actingEvent("gustHeld"), minimum: 0.03,
            },
            {
              type: "travel", point: { type: "region", region: "neckLeft" },
              from: actingEvent("start"), to: actingEvent("end"), maximum: 0.005,
            },
          ],
        }, session), [], `${body} ${name}`);
      }
  });

  test("a hand sent past the arm in a gust or in a turn is refused on its arm", () => {
    const hands: SecondarySway.IGust["hands"] = [{
      side: "right", at: { ahead: 6, fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 } },
    }];
    const played: Record<string, SecondarySway.IStaged> = {
      "sway-gust-past-the-arm": SecondarySway.gusts({
        length: 4, settle: 0.4, release: 0.4,
        gusts: [{ name: "gust", after: 0.4, rise: 0.4, hold: 1, fall: 0.6, lean: { degrees: 6, azimuth: 0 }, hands }],
      }),
      "sway-turn-past-the-arm": SecondarySway.turns({
        turns: [{ name: "round", approach: 0.4, hold: 1, angles: { head: [0, 0, 20] }, hands }], retract: 0.4,
      }),
    };
    for (const [name, { clock, operations }] of Object.entries(played))
      assert.deepEqual(playHumanOperand({
        name, location, phases: clock, declare: () => operations,
        promises: [{ type: "refuse", axis: "right" }],
      }, session), [], name);
  });
});
