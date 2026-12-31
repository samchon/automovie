import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { playInterrupted } from "../../../internal/test/staging/playInterrupted";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionStance } from "./AutoMovieMotionStance";

useStageCompiler();

/** The rig's rest span is independent of the bend in the knees at the start. */
function legSpan(body: ReturnType<typeof placeAthlete>): number {
  assert.ok(body.start);
  const rest = initialFrames({ ...body, start: { ...body.start, values: [] } });
  return distanceOf(rest(null).position, rest("leftSole").position);
}

describe("Standing, stepping into stance, single step, and foot tap of a person", (): void => {
  test.each(["f-small", "m-tall"] as const)("the feet change support during an independent arm action, %s", (size) => {
    const cut = { type: "instant", id: "cut" } as const;
    const played = playActs({
      seconds: 1.2, bodies: [placeAthlete("a", size, "feet")],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 0.5 } },
        AutoMovieMotionStance.still({ id: "first", from: STAGE_START, body: "a", lasts: 1, balanced: true, until: cut }),
        AutoMovieMotionStance.still({ id: "next", from: cut, stood: STAGE_START, body: "a", lasts: null, balanced: true }),
        AutoMovieMotionPosture.play({
          id: "lift", from: STAGE_START, body: "a", pace: { type: "eased" },
          keys: [{ when: 0, values: [{ of: "leftLowerArm", value: 0 }] }, { when: 1, values: [{ of: "leftLowerArm", value: 60 }] }],
        }),
      ],
    });
    assertMovingCut(played, "a", "leftPalm", 0.5);
    assertNear(played.value("a", "leftLowerArm", 0.5), 30, "the independent arm is halfway up", 0.5);
    assertNear(played.value("a", "leftLowerArm", 1), 60, "the arm finishes", 0.5);
    assertNear(played.second("first/end"), 1, "the planned end remains");
    for (const [side, owner] of [["left", "first"], ["right", "next"]] as const) {
      const sample = played.reader.read({ second: 0.5, side });
      const owners = Array.from(sample.relations, (index) => played.motion.relations[index]!.statement.path[0]);
      assert.deepEqual(owners, [owner, owner, owner, owner]);
      for (const site of ["leftHeel", "leftToePads", "rightHeel", "rightToePads"])
        assertNear(distanceOf(played.pose("a", sample)(site).position, played.frame("a", site, 0).position), 0, site);
    }
  });

  test("feet stay through a stand that ends at a stated instant and one that goes on from there", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      seconds: 2, bodies: [body],
      statements: [
        AutoMovieMotionStance.still({ id: "first", from: STAGE_START, body: "a", lasts: { ...STAGE_START, offset: 0.8 }, balanced: false }),
        AutoMovieMotionStance.still({ id: "rest", from: { type: "instant", id: "first/end" }, stood: { type: "instant", id: "first/end" }, body: "a", balanced: true, lasts: null }),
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
    assertJoined(played, "a", [null, "leftSole", "rightSole"], ["first/begin", "first/end", "rest/begin"]);
  });

  test("a stance is taken foot by foot, with the hips lowered over it", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const startsAt = { ...STAGE_START, offset: 0.1 } as const;
    const played = playActs({
      bodies: [body],
      statements: [
        AutoMovieMotionStance.still({ id: "before", from: STAGE_START, body: "a", balanced: true, lasts: startsAt }),
        AutoMovieMotionStance.into({
          id: "stance", from: startsAt, stood: startsAt, body: "a", still: 0.3,
          first: "left", left: { x: 0.1, z: 0.2 }, right: { x: -0.1, z: -0.15 },
          lift: 0.054, seconds: { loads: 0.35, crosses: 0.7, lifts: 0.3, lands: 0.3, settles: 0.35 },
          hips: { y: -0.05 }, chest: { z: 0.05 },
        }),
      ],
    });
    const order = ["still", "loads", "lift0", "set0", "loads1", "lift1", "set1", "stance", "end"] as const;
    for (let i = 1; i < order.length; i++) {
      assert.ok(played.second(`stance/${order[i]}`) >= played.second(`stance/${order[i - 1]}`), `${order[i]} follows ${order[i - 1]}`);
    }
    assertCourseJoins(played, "a", [null, "leftSole", "rightSole"], order.map((name) => `stance/${name}`));
    const span = legSpan(body);
    for (const [i, part] of ["leftSole", "rightSole"].entries()) {
      const lift = played.second("stance/lift" + i);
      const initial = played.frame("a", part, 0.1).position.y;
      assertNear(played.frame("a", part, lift).position.y - initial, 0.054 * span, part + " lift", 0.032 * span);
      const goal = played.report.statements.find(({ statement }) =>
        statement.path.join("/") === (i === 0 ? "stance/way/named2At2" : "stance/way/named2At5"));
      assert.equal(goal?.answers.find(({ part }) => part === "y")?.outcome.type, "met", JSON.stringify(goal));
    }
    assertSupportRate(played, "a", "leftToePads", "stance/loads", "leaves");
    assertSupportRate(played, "a", "leftSole", "stance/set0", "lands");
    assertSupportRate(played, "a", "rightToePads", "stance/loads1", "leaves");
    assertSupportRate(played, "a", "rightSole", "stance/set1", "lands");
    const end: number = played.second("stance/stance");
    assert.ok(played.frame("a", "leftSole", end).position.z > played.frame("a", "leftSole", 0).position.z + 0.12, "left foot moved ahead");
    assert.ok(played.frame("a", "rightSole", end).position.z < played.frame("a", "rightSole", 0).position.z - 0.08, "right foot moved back");
    assert.ok(played.frame("a", null, end).position.y < played.frame("a", null, 0).position.y - 0.02, "hips lowered");
    const join: number = played.second("stance/set0");
    assertNear(distanceOf(played.frame("a", null, join, "left").position, played.frame("a", null, join).position), 0, "continuity at set0", 0.005);
  });

  test.each(["into", "step", "tap"] as const)("calling off %s in the first swing releases the planted parts", (kind) => {
    const start = { id: "move", from: STAGE_START, until: { type: "instant", id: "cut" }, body: "a", still: 0.2 } as const;
    const body = placeAthlete("a", "f-average", "feet");
    const act = kind === "into"
      ? AutoMovieMotionStance.into({
          ...start, first: "left", left: { z: 0.2 }, right: { z: -0.15 }, lift: 0.054,
          seconds: { loads: 0.3, crosses: 0.7, lifts: 0.3, lands: 0.3, settles: 0.35 },
        })
      : kind === "step"
        ? AutoMovieMotionStance.step({
            ...start, side: "left", to: { z: 0.35 }, loads: 0.3, swings: 0.4, bears: 0.3,
            sinks: 0.08, share: 0.8, lift: 0.086, landingShare: 0.45,
          })
        : AutoMovieMotionStance.tap({
            ...start, side: "left", with: "toes", heelShare: 0.25, count: 2, cycle: 0.4,
            overlap: 0.2, loads: 0.3, settles: 0.5, lifts: 0.045,
          });
    const contacts = kind === "into" ? ["touch2", "touch3"] : kind === "step" ? ["touch3", "touch4"] :
      ["goes/way/touch0", "goes/way/touch1", "goes/way/touch2"];
    const played = playInterrupted(act, [body], "a", "leftToePads", 0.6, contacts);
    assertNear(played.second(kind === "tap" ? "move/over" : "move/loads"), 0.5, "weight leaves the toes");
    assertNear(played.second(kind === "tap" ? "move/up0" : kind === "step" ? "move/passes" : "move/lift0"),
      kind === "into" ? 0.8 : 0.7, "the swing keeps its original clock");
    assert.ok(played.frame("a", "leftToePads", 0.6, "left").position.y > 0.001);
    if (kind === "tap") {
      const events = played.motion.events.filter(({ kind, statement }) =>
        kind === "instant" && statement.passes.length === 1 && ["up", "tap"].includes(statement.path.at(-1)!));
      const aliases = events.map(({ statement }) => statement.path.at(-1)! + statement.passes[0]);
      assert.deepEqual(aliases, ["up0", "tap0", "up1", "tap1"]);
      for (const [i, event] of events.entries())
        assert.equal(event.second, played.second("move/" + aliases[i]!), "the alias keeps the time of its own pass");
    } else if (kind === "into") {
      assertNear(played.second("move/set0"), 1.1, "first placement");
      assertNear(played.second("move/loads1"), 1.8, "transfer to the first placement");
      assertNear(played.second("move/set1"), 2.4, "second placement");
    } else {
      assertNear(played.second("move/plants"), 0.9, "planned plant");
      assertNear(played.second("move/over"), 1.2, "planned weight transfer");
    }
  });

  test("a step lifts the foot over the ground and sinks onto it", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionStance.step({
        id: "steps", from: STAGE_START, body: "a", side: "left", to: { z: 0.35 },
        still: 0.2, loads: 0.3, swings: 0.4, bears: 0.3, sinks: 0.08, share: 0.8, lift: 0.086, landingShare: 0.45,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["loads", 0.5], ["passes", 0.7], ["plants", 0.9], ["over", 1.2], ["end", 1.2]] as const) {
      assertNear(played.second(`steps/${name}`), second, name);
    }
    assertCourseJoins(played, "a", [null, "leftSole", "rightSole"], ["still", "loads", "passes", "plants", "over", "end"].map((name) => `steps/${name}`));
    assert.ok(played.frame("a", "leftSole", 0.7).position.y > 0.03, "swinging foot lifts at passes");
    const span = legSpan(body);
    const height = played.frame("a", "leftSole", 0.7).position.y - played.frame("a", "leftSole", 0).position.y;
    assertNear(height, 0.086 * span, "left sole at passes", 0.032 * span);
    const pass = played.report.statements.find(({ statement }) => statement.path.join("/") === "steps/way/named1At2");
    assert.equal(pass?.answers.find(({ part }) => part === "y")?.outcome.type, "met", JSON.stringify(pass));
    assertSupportRate(played, "a", "leftToePads", "steps/loads", "leaves");
    assertSupportRate(played, "a", "leftSole", "steps/plants", "lands");
    assert.ok(played.frame("a", null, 1.2).position.y < played.frame("a", null, 0).position.y - 0.04, "sinks lowers hips");
    assertNear(distanceOf(played.frame("a", null, 0.9, "left").position, played.frame("a", null, 0.9).position), 0, "continuity at plants", 0.005);
  });

  test("toes tap over a heel that stays down, and a whole foot leaves the ground", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const toes = playActs({
      bodies: [body],
      statements: [AutoMovieMotionStance.tap({
        id: "toes", from: STAGE_START, body: "a", side: "right", with: "toes", heelShare: 0.25, count: 2, cycle: 0.4, overlap: 0.2, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.045,
      })],
    });
    const sole = playActs({
      bodies: [body],
      statements: [AutoMovieMotionStance.tap({
        id: "sole", from: STAGE_START, body: "a", side: "right", with: "sole", count: 2, cycle: 0.4, overlap: 0.2, rests: 0.15, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.15,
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
      const beats = [0, 1].flatMap((i) => [`up${i}`, `tap${i}`, ...(id === "sole" ? [`rested${i}`] : [])]);
      assertCourseJoins(played, "a", [null, "leftSole", "rightHeel", "rightToePads"], ["still", "over", ...beats, "home", "end"].map((name) => `${id}/${name}`));
      assertNear(distanceOf(played.frame("a", "rightToePads", played.second(`${id}/end`)).position, rest), 0, `${by}: the foot is home`);
    }
  });

  test.each([0, 0.35])("toe taps with and without aliases share the same supports and lifts, overlap %s", (overlap) => {
    const run = (numbered: boolean) => playActs({
      bodies: [placeStrider("a")],
      statements: [AutoMovieMotionStance.tap({
        id: "toes", from: STAGE_START, body: "a", side: "right", with: "toes", numbered,
        heelShare: 0.4, count: 2, cycle: 0.4, overlap, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.038,
      })],
    });
    const plain = run(false), named = run(true);
    const start = plain.pose("a", 0);
    const beats = plain.motion.instants.filter(({ statement }) => statement.passes.length === 1 && ["up", "tap"].includes(statement.path.at(-1)!));
    assert.equal(beats.length, 4);
    assert.ok(!plain.motion.instants.some(({ statement }) => /^(up|tap)\d+$/.test(statement.path.at(-1)!)));
    const parts = ["leftSole", "rightHeel", "rightToePads"];
    assertJoined(plain, "a", [null, ...parts], beats);
    const events = plain.motion.events.filter(({ kind, statement }) => kind === "instant" && statement.passes.length === 1 && ["up", "tap"].includes(statement.path.at(-1)!));
    assert.deepEqual(events.map(({ statement }) => statement.path.at(-1)! + statement.passes[0]), ["up0", "tap0", "up1", "tap1"]);
    for (const { second, statement } of beats) {
      assert.ok(second !== null);
      const name = statement.path.at(-1)!;
      const alias = `toes/${name}${statement.passes[0]}`;
      assertNear(second, named.second(alias), alias, 1e-8);
      for (const side of ["left", "right"] as const) {
        const pose = plain.pose("a", second, side);
        const other = named.pose("a", second, side);
        for (const part of parts)
          assertNear(distanceOf(pose(part).position, other(part).position), 0, `${part} agrees at ${alias} from the ${side}`);
        for (const part of ["leftSole", "rightHeel"])
          assertNear(distanceOf(pose(part).position, start(part).position), 0, `${part} stays at ${alias}`);
        const lift = pose("rightToePads").position.y - start("rightToePads").position.y;
        if (name === "up") assert.ok(lift > 0.02, `${alias} lifts the pads by ${lift}`);
        else assertNear(lift, 0, `${alias} has the pads down`, 0.01);
      }
    }
  });

  test("a sole tap without numbered aliases keeps both rests and the next lift in their own passes", () => {
    const play = (numbered: boolean) => playActs({
      bodies: [placeStrider("a")],
      statements: [AutoMovieMotionStance.tap({
        id: "sole", from: STAGE_START, body: "a", side: "right", with: "sole", numbered,
        count: 2, cycle: 0.4, overlap: 0.2, rests: 0.15, still: 0.3, loads: 0.3, settles: 0.5, lifts: 0.15,
      })],
    });
    const played = play(false), numbered = play(true);
    const { instants } = played.motion;
    assert.ok(!instants.some(({ statement }) => /^(up|tap|rested)\d+$/.test(statement.path.at(-1)!)));
    const edges = ["over", "rested0", "rested1"].map((name) => numbered.second(`sole/${name}`));
    const start = played.pose("a", 0);
    for (const [name, offset] of [["up", 0.2], ["tap", 0.4], ["rested", 0.55]] as const) {
      const beats = instants.filter(({ statement }) => statement.path.at(-1) === name && statement.passes.length === 1);
      assert.deepEqual(beats.map(({ statement }) => statement.passes), [[0], [1]]);
      assertJoined(played, "a", [null, "leftSole", "rightSole"], beats);
      for (const [pass, { second }] of beats.entries()) {
        assert.ok(second !== null);
        // A preferred period may stretch. Both forms must agree at each share of that pass.
        assertNear(second, numbered.second(`sole/${name}${pass}`), `${name} in pass ${pass}`, 1e-8);
        const period = edges[pass + 1]! - edges[pass]!;
        assertNear(second - edges[pass]!, period * offset / 0.55, `${name} share in pass ${pass}`);
        const pose = played.pose("a", second);
        assertNear(distanceOf(pose("leftSole").position, start("leftSole").position), 0, "bearing foot");
        if (name === "up") assert.ok(pose("rightSole").position.y > 0.06);
        else assertNear(distanceOf(pose("rightSole").position, start("rightSole").position), 0, "tapping foot at rest");
      }
    }
  });
});
