import type { IAutoMovieStagingGroup, IAutoMovieStagingInstant, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

useStageCompiler();

const GROUND_TOP = onPart("ground", "top");

function moment(group: IAutoMovieStagingGroup, path: string): IAutoMovieStagingInstant {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path.split("/")) {
    assert.ok(current.type === "group", path);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((part) => part.id === id);
    assert.ok(next, path);
    current = next;
  }
  assert.ok(current.type === "instant", path);
  return current;
}

describe("Reactions: give, stagger, and fall", (): void => {
  const reach = {
    type: "reach", frame: worldAt(ORIGIN), to: worldAt({ x: 2, y: 0, z: 0 }),
    distance: 1, seconds: 0.35, power: 1,
  } as const;
  const recoveries = [
    ["seconds", "flinch", { recovers: 0.55 }, 0.55, 1.25],
    ["omitted duration", "flinch", {}, 0.4, 1.1],
    ["named cue", "flinch", { recovers: at("cue") }, null, 1.5],
    ["distance", "flinch", { recovers: reach }, reach, 1.4],
    ["no hand sign", "pulled", { recovers: at("cue") }, null, 1.5],
  ] as const;
  for (const [name, how, timing, duration, end] of recoveries) {
    const give = () => AutoMovieMotionReaction.give({
      id: "reacts", from: STAGE_START, body: "a", how, way: { x: 0, z: -1 },
      share: 0.8, chestAngle: 5, side: "right", notices: 0.2, rises: 0.3, holds: 0.2, ...timing,
    });

    test(`give keeps recovery on one clock with ${name}`, (): void => {
      const reaction = give();
      const stands = moment(reaction, "way/goes/stands");
      assert.deepEqual(stands.bounds, duration === null
        ? [{ after: at("leaves"), least: 0 }, { after: at("../../../cue"), least: 0, most: 0 }]
        : [{ after: at("leaves"), least: 0, prefers: duration }]);
      if (how === "pulled") {
        const way = reaction.statements.find(({ id }) => id === "way");
        assert.ok(way?.type === "group" && way.statements.every(({ id }) => id !== "hands"));
        return;
      }
      for (const [path, recovery] of [
        ["end", "../goes/stands"],
        ["way/strokes/way/returns0/arrival", "../../../../../goes/stands"],
        ["way/strokes/way/returns1/arrival", "../../../../../goes/stands"],
      ] as const) {
        const arrival = moment(reaction, `way/hands/${path}`);
        if (typeof duration === "number") assert.equal(arrival.bounds?.[0]?.prefers, duration, path);
        else assert.deepEqual(arrival.bounds?.at(-1), { after: at(recovery), least: 0, most: 0 }, path);
      }
    });

    test(`give plays the shared recovery through the SDK with ${name}`, (): void => {
      const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
      const played = playActs({
        bodies: [body], declarations: [declaration],
        statements: [
          { type: "instant", id: "cue", at: { type: "second", second: 1.5 } },
          give(),
        ],
      });
      assertNear(played.second("reacts/end"), end, "body recovery", 0.001);
      if (how === "pulled") {
        assert.ok(!played.motion.instants.some(({ statement }) => statement.path.includes("hands")));
        return;
      }
      assertNear(played.second("reacts/way/hands/end"), end, "sign recovery", 0.001);
      for (const hand of ["returns0", "returns1"]) {
        assertNear(played.second(`reacts/way/hands/way/strokes/way/${hand}/arrival`), end, hand, 0.001);
      }
    });
  }

  test("give plays through the SDK and recovers over staying feet", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionReaction.give({
        id: "flinches", from: STAGE_START, body: "a", how: "flinch", way: { x: 0, z: -1 },
        share: 0.8, chestAngle: 5, side: "right", notices: 0.2, rises: 0.3, holds: 0.2, recovers: 0.4,
      })],
    });
    for (const [name, second] of [["given", 0.5], ["leaves", 0.7], ["end", 1.1]] as const) {
      assertNear(played.second(`flinches/${name}`), second, name);
    }
    assert.ok(played.frame("a", null, 0.5).position.z < played.frame("a", null, 0).position.z - 0.01, "hips give back along way");
    assertNear(played.frame("a", null, 1.1).position.z, played.frame("a", null, 0).position.z, "hips recover at end", 0.03);
  });

  test("stagger tips, steps after weight, and settles standing", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionReaction.stagger({
        id: "staggers", from: STAGE_START, body: "a", notices: 0.2, way: { x: 0, z: -1 },
        steps: [{ side: "right", goes: 0.35 }, { side: "left", goes: 0.45 }],
        tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["tipped", 0.45], ["lifts0", 0.65], ["caught0", 0.85], ["lifts1", 1.05], ["caught1", 1.25], ["stands", 1.65], ["end", 1.65]] as const) {
      assertNear(played.second(`staggers/${name}`), second, name);
    }
    assert.ok(played.frame("a", "rightSole", 1.65).position.z < played.frame("a", "rightSole", 0).position.z - 0.2, "right foot stepped back");
    assert.ok(played.frame("a", "leftSole", 1.65).position.z < played.frame("a", "leftSole", 0).position.z - 0.25, "left foot stepped back");
  });

  test("fall onto back plays through the SDK", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const back = playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [AutoMovieMotionReaction.fall({
        id: "fallsBack", from: STAGE_START, body: "a", ground: GROUND_TOP, notices: 0.2, onto: "back",
        seated: 0.5, rolls: 0.4, supine: 0.4, rollLean: -45,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["seated", 0.7], ["rolls", 1.1], ["supine", 1.5], ["end", 1.5]] as const) {
      assertNear(back.second(`fallsBack/${name}`), second, name);
    }
    assert.ok(back.frame("a", "upperBack", 1.5).position.y < back.frame("a", "upperBack", 0).position.y - 0.8, "upper back reaches ground in back fall");
  });

  test("fall onto front plays through the SDK", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const front = playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [AutoMovieMotionReaction.fall({
        id: "fallsFront", from: STAGE_START, body: "a", ground: GROUND_TOP, notices: 0.2, onto: "front",
        kneels: 0.5, braced: 0.4, prone: 0.5, kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30,
        kneeAhead: 0.2, palmOut: 0.22, palmAhead: 0.55,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["kneels", 0.7], ["braced", 1.1], ["prone", 1.6], ["end", 1.6]] as const) {
      assertNear(front.second(`fallsFront/${name}`), second, name);
    }
    assert.ok(front.frame("a", "chest", 1.6).position.y < front.frame("a", "chest", 0).position.y - 0.8, "chest reaches ground in front fall");
  });
});
