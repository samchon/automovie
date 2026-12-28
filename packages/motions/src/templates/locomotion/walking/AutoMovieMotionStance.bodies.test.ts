import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionStance } from "./AutoMovieMotionStance";

useStageCompiler();

describe("Standing, stepping into stance, single step, and foot tap of a person", (): void => {
  test("feet stay through a stand that ends at a stated instant and one that goes on from there", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      seconds: 2, bodies: [body],
      statements: [
        AutoMovieMotionStance.still({ id: "first", from: STAGE_START, body: "a", lasts: { ...STAGE_START, offset: 0.8 }, balanced: false }),
        AutoMovieMotionStance.still({ id: "rest", from: { type: "instant", id: "first/end" }, stood: { type: "instant", id: "first/end" }, body: "a", lasts: null }),
      ],
    }, ({ frame, second, motion }) => JSON.stringify({
      holds: motion.relations.map(({ statement, interval }) => [statement.path, interval]),
      feet: ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((site) => ({
        site, start: frame("a", site, 0).position,
        incoming: frame("a", site, second("first/end"), "left").position,
        outgoing: frame("a", site, second("first/end"), "right").position,
      })),
    }));
    assertNear(played.second("first/end"), 0.8, "instant lasts ends first still");
    for (const second of [0.4, 0.8, 1.6, 2]) for (const foot of ["leftSole", "rightSole"]) for (const side of ["left", "right"] as const) {
      assertNear(distanceOf(played.frame("a", foot, second, side).position, played.frame("a", foot, 0).position), 0, `${foot} stays at ${second} from the ${side}`);
    }
    assertJoined(played, "a", [null], ["first/end"]);
  });

  test("a stance is taken foot by foot, with the hips lowered over it", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const startsAt = { ...STAGE_START, offset: 0.1 } as const;
    const played = playActs({
      bodies: [body],
      statements: [
        AutoMovieMotionStance.still({ id: "before", from: STAGE_START, body: "a", lasts: startsAt }),
        AutoMovieMotionStance.into({
          id: "stance", from: startsAt, stood: startsAt, body: "a", still: 0.3,
          first: "left", left: { x: 0.1, z: 0.2 }, right: { x: -0.1, z: -0.15 },
          hips: { y: -0.05 }, chest: { z: 0.05 },
        }),
      ],
    });
    const order = ["still", "loads", "lift0", "set0", "loads1", "lift1", "set1", "stance", "end"] as const;
    for (let i = 1; i < order.length; i++) {
      assert.ok(played.second(`stance/${order[i]}`) >= played.second(`stance/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
    }
    const end: number = played.second("stance/stance");
    assert.ok(played.frame("a", "leftSole", end).position.z > played.frame("a", "leftSole", 0).position.z + 0.12, "left foot moved ahead");
    assert.ok(played.frame("a", "rightSole", end).position.z < played.frame("a", "rightSole", 0).position.z - 0.08, "right foot moved back");
    assert.ok(played.frame("a", null, end).position.y < played.frame("a", null, 0).position.y - 0.02, "hips lowered");
    const join: number = played.second("stance/set0");
    assertNear(distanceOf(played.frame("a", null, join, "left").position, played.frame("a", null, join).position), 0, "continuity at set0", 0.005);
  });

  test("a step lifts the foot over the ground and sinks onto it", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionStance.step({
        id: "steps", from: STAGE_START, body: "a", side: "left", to: { z: 0.35 },
        still: 0.2, loads: 0.3, swings: 0.4, bears: 0.3, sinks: 0.08, share: 0.8,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["loads", 0.5], ["passes", 0.7], ["plants", 0.9], ["over", 1.2], ["end", 1.2]] as const) {
      assertNear(played.second(`steps/${name}`), second, name);
    }
    assert.ok(played.frame("a", "leftSole", 0.7).position.y > 0.03, "swinging foot lifts at passes");
    assert.ok(played.frame("a", null, 1.2).position.y < played.frame("a", null, 0).position.y - 0.04, "sinks lowers hips");
    assertNear(distanceOf(played.frame("a", null, 0.9, "left").position, played.frame("a", null, 0.9).position), 0, "continuity at plants", 0.005);
  });

  test("toes tap over a heel that stays down, and a whole foot leaves the ground", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const toes = playActs({
      bodies: [body],
      statements: [AutoMovieMotionStance.tap({
        id: "toes", from: STAGE_START, body: "a", side: "right", with: "toes", count: 2, cycle: 0.4, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.045,
      })],
    });
    const sole = playActs({
      bodies: [body],
      statements: [AutoMovieMotionStance.tap({
        id: "sole", from: STAGE_START, body: "a", side: "right", with: "sole", count: 2, cycle: 0.4, rests: 0.15, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.15,
      })],
    });
    assert.ok(toes.second("toes/up0") < toes.second("toes/tap0") && toes.second("toes/tap0") < toes.second("toes/up1") && toes.second("toes/up1") < toes.second("toes/tap1"), "toes tap order");
    assert.ok(sole.second("sole/up0") < sole.second("sole/tap0") && sole.second("sole/tap0") < sole.second("sole/rested0") && sole.second("sole/rested0") < sole.second("sole/up1"), "sole tap order with rests");
    assertNear(toes.frame("a", "rightHeel", toes.second("toes/up0")).position.y, toes.frame("a", "rightHeel", 0).position.y, "toes keeps heel down", 0.01);
    assert.ok(sole.frame("a", "rightSole", sole.second("sole/up0")).position.y > 0.06, "sole lifts whole foot");
    for (const [id, played, by] of [["toes", toes, "Toe"], ["sole", sole, "whole foot"]] as const) {
      const [rest, side] = [played.frame("a", "rightToePads", 0).position, played.frame("a", "leftSole", 0).position];
      for (const beat of [0, 1]) {
        const [up, tap] = [played.second(`${id}/up${beat}`), played.second(`${id}/tap${beat}`)];
        assert.ok(played.frame("a", "rightToePads", up).position.y > rest.y + 0.02, `${by}: the pads are up at beat ${beat}`);
        assertNear(played.frame("a", "rightToePads", tap).position.y, rest.y, `${by}: the pads are down at beat ${beat}`, 0.01);
        for (const second of [up, tap]) assertNear(distanceOf(played.frame("a", "leftSole", second).position, side), 0, `${by}: the other foot stays at ${second}`);
      }
      assertJoined(played, "a", [null, "rightToePads"], ["still", "over", "up0", "tap0", "up1", "tap1", "home"].map((name) => `${id}/${name}`));
      assertNear(distanceOf(played.frame("a", "rightToePads", played.second(`${id}/end`)).position, rest), 0, `${by}: the foot is home`);
    }
  });
});
