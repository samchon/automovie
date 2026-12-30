import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertGaze } from "../../../internal/test/staging/assertGaze";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { gazeMiss } from "../../../internal/test/staging/gazeMiss";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";

useStageCompiler();

const PAIR = ["named", "beside"] as const;

const MASS: IAutoMovieRigLink["mass"] = { mass: 0.2, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN };

function gimbal(id: string, parent: string, child: string, position: IAutoMovieVector3, limit: number): IAutoMovieRigJoint {
  return {
    id, parent, child, frame: { position, rotation: LEVEL },
    motion: {
      type: "axes",
      axes: [
        { id: "twist", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -limit, most: limit }, rest: 0 },
        { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -limit, most: limit }, rest: 0 },
      ],
    },
  };
}

/** Minimal rig with neck, head and two eyes whose +Z axes point forward. */
function gazerRig(id: string): IAutoMovieRig {
  return {
    type: "rig", id,
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "neck", mass: MASS, solids: [] },
      { id: "head", mass: MASS, solids: [] },
      { id: "leftEye", mass: MASS, solids: [] },
      { id: "rightEye", mass: MASS, solids: [] },
    ],
    joints: [
      gimbal("neck", "base", "neck", { x: 0, y: 1.4, z: 0 }, 30),
      gimbal("head", "neck", "head", { x: 0, y: 0.1, z: 0 }, 60),
      gimbal("leftEye", "head", "leftEye", { x: -0.03, y: 0.05, z: 0.08 }, 45),
      gimbal("rightEye", "head", "rightEye", { x: 0.03, y: 0.05, z: 0.08 }, 45),
    ],
    sites: [],
  };
}

function gazer(who: checkVaried.Who): IAutoMovieStagingBody {
  return checkVaried.aside(who, {
    id: who, rig: gazerRig(`gazer-${who}`), fixed: true,
    start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
  });
}

test.each([0, 0.25])("a release cue %s seconds after sighting preserves each eye and head goal", (hold) => {
  const target = { x: 1, y: 1.7, z: 2 };
  const aim = { from: STAGE_START, toward: onPart("target", "middle"), arrives: at("sight"), lasts: at("release") };
  const stage = {
    seconds: 1, gravity: 0,
    bodies: [
      gazer("named"), gazer("beside"),
      placeBox({ id: "target", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: target }),
      placeBox({ id: "other", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { ...target, x: 4.5 } }),
    ],
    statements: [
      after("sight", STAGE_START, 0.5), after("release", at("sight"), hold),
      AutoMovieMotionAttention.attend({ ...aim, id: "turn", body: "named", follows: at("sight") }),
      AutoMovieMotionAttention.eyes({ ...aim, id: "glance", body: "beside", toward: onPart("other", "middle") }),
    ],
  };
  const played = playActs(stage);
  const arrival = played.second("sight"), end = played.second("release");
  assert.equal(arrival, 0.5);
  assert.equal(end, arrival + hold);
  assert.equal(played.second("turn/turned"), arrival);
  for (const [id, who, mark] of [["turn", "named", "target"], ["glance", "beside", "other"]] as const) {
    const parts = id === "turn" ? ["leftEye", "rightEye", "head"] : ["leftEye", "rightEye"];
    assert.equal(played.second(id + "/arrival"), arrival);
    assert.equal(played.second(id + "/end"), end);
    assertActJoins(played, who, parts, [id + "/arrival", id + "/end"]);
    for (const part of parts) {
      const path = id + "/way/" + part + "/way/points";
      const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
      assert.ok(row && row.answers.length > 0, path);
      assert.equal(row.answers[0]!.interval.start, arrival, path);
      assert.equal(row.answers.at(-1)!.interval.end, end, path);
      assert.ok(row.answers.every(({ outcome }) => outcome.type === "met"), path);
    }
    for (const second of hold === 0 ? [arrival] : [arrival, (arrival + end) / 2, end]) {
      const point = played.frame(mark, "middle", second).position;
      assertGaze(played, who, point, second);
      if (id === "turn") assert.ok(gazeMiss(played, who, "head", point, second) <= 15.5);
      else assert.equal(played.value(who, "head", second, "twist"), 0);
    }
  }
  withStageCompiler.fresh(() => assertJoined.replay(played, playActs(stage)));
});

describe("Attention under a manner", (): void => {
  test("eyes varies its arrival and hold times under a manner while keeping both eyes on target", (): void => {
    checkVaried({
      seconds: 1.8, gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `target-${who}`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: checkVaried.placed(who, { x: 0.5, y: 1.7, z: 2 }) })),
      body: gazer,
      cut: ["begin", "arrival", "leftEye"],
      act: (who, { arrives, lasts }, stop) => [AutoMovieMotionAttention.eyes({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, body: who, toward: onPart(`target-${who}`, "middle"), arrives, lasts,
      })],
      numbers: {
        arrives: checkVaried.span(0.4, "begin", "arrival"),
        lasts: checkVaried.span(0.6, "arrival", "end"),
      },
      holds: (played, who) => {
        const arrival: number = checkVaried.secondOf(played, who, "arrival");
        const end: number = checkVaried.secondOf(played, who, "end");
        const id = checkVaried.actOf(who);
        assertActJoins(played, who, ["leftEye", "rightEye"], [`${id}/arrival`, `${id}/end`]);
        for (const second of [arrival, (arrival + end) / 2, end])
          assertGaze(played, who, played.frame(`target-${who}`, "middle", second).position, second);
      },
    });
  });

  test("both eyes stay on target as the head follows on a separately varied clock", (): void => {
    checkVaried({
      seconds: 1.8, gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `target-${who}`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: checkVaried.placed(who, { x: 1, y: 1.7, z: 2 }) })),
      body: gazer,
      cut: ["arrival", "turned", "head"],
      act: (who, { arrives, follows, lasts }, stop) => [AutoMovieMotionAttention.attend({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, body: who, toward: onPart(`target-${who}`, "middle"), arrives, follows, lasts,
      })],
      numbers: {
        arrives: checkVaried.span(0.4, "begin", "arrival"),
        follows: checkVaried.span(0.3, "arrival", "turned"),
        lasts: checkVaried.span(0.6, "turned", "end"),
      },
      holds: (played, who) => {
        const id = checkVaried.actOf(who);
        const names = [`${id}/arrival`, `${id}/turned`, `${id}/end`];
        assertActJoins(played, who, ["leftEye", "rightEye", "head"], names);
        const arrival = played.second(`${id}/arrival`);
        const turned = played.second(`${id}/turned`);
        const end = played.second(`${id}/end`);
        assert.ok(arrival < turned && turned < end);
        // The mark is about 27 degrees left. Even a head at the 15 degree limit must turn.
        assert.ok(played.value(who, "neck", turned, "twist") + played.value(who, "head", turned, "twist") > 10);
        for (const second of [arrival, (arrival + turned) / 2, turned, (turned + end) / 2, end]) {
          const mark = played.frame(`target-${who}`, "middle", second).position;
          assertGaze(played, who, mark, second);
          if (second >= turned) {
            const angle = gazeMiss(played, who, "head", mark, second);
            // The head's cone is fifteen degrees. Staging allows half a degree outside it.
            assert.ok(angle <= 15.5, `${who} head misses the mark by ${angle} degrees at ${second} s`);
          }
        }
      },
    });
  });
});
