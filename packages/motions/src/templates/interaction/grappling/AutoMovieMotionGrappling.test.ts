import type { IAutoMovieDirections, IAutoMovieInstantNamed, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionHandling } from "../handling/AutoMovieMotionHandling";
import { AutoMovieMotionGrappling } from "./AutoMovieMotionGrappling";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

type IPlayed = ReturnType<typeof playActs>;

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.4 };
const tip = (id: string) => onPart(id, "tip");
const bodies = [
  placeReacher({ id: "holder", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
  placeReacher({ id: "partner", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180, values: { turn: 20 } }),
];

/** The holder comes to where the partner is, and back. */
const takes = (lasts: number | IAutoMovieInstantNamed | null) => AutoMovieMotionGrappling.hold({
  id: "takes", from: STAGE_START, holds: [{ grip: { a: tip("holder"), b: tip("partner"), hold: OPEN, lead: 0 }, closes: null }], arrives: 1, loads: 0.2, lasts, stance: UNSTATED,
  returns: [{ end: tip("holder"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
});

function assertSeconds(played: IPlayed, seconds: Readonly<Record<string, number>>): void {
  for (const [name, second] of Object.entries(seconds)) assertNear(played.second(name), second, name);
}

function assertHeld(played: IPlayed, one: string, other: string, seconds: readonly number[]): void {
  for (const second of seconds) assertNear(distanceOf(played.frame(one, "tip", second, "left").position, played.frame(other, "tip", second, "left").position), 0, `${one} and ${other} at ${second}`);
}

describe("Ends that hold each other or a thing", (): void => {
  test("an open-ended hold cannot start its return at another act's leaves", () => {
    const hold = takes(null);
    const way = hold.statements.find(({ id }) => id === "way");
    assert.ok(way?.type === "group");
    assert.ok(way.statements.every(({ id }) => id !== "returns0"));
    const played = playActs({
      seconds: 2.5, bodies,
      statements: [hold, { type: "instant", id: "leaves", at: { type: "second", second: 1.5 } }],
    });
    assertHeld(played, "holder", "partner", [1, 1.2, 1.5, 2, 2.5]);
    assert.ok(played.motion.instants.every(({ statement }) =>
      !["takes/end", "takes/leaves"].includes(statement.path.join("/"))));
  });

  test("a hold leaves the partner where it is and lets go", (): void => {
    const played = playActs({ seconds: 2.5, bodies, statements: [takes(0.6)] });
    assertSeconds(played, { "takes/contact": 1, "takes/closed": 1.2, "takes/leaves": 1.8, "takes/end": 2.3 });
    assertHeld(played, "holder", "partner", [1, 1.2, 1.5, 1.8]);
    const start: IAutoMovieVector3 = played.frame("partner", "tip", 0).position;
    for (const second of [1, 1.5, 1.8]) assertNear(distanceOf(played.frame("partner", "tip", second).position, start), 0, `the partner stays at ${second}`);
    assertNear(distanceOf(played.frame("holder", "tip", 2.3).position, BACK), 0, "the holder comes back");
  });

  test("a hold lasts until the partner has been drawn to a place and kept there", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.6 };
    const played = playActs({
      seconds: 3, bodies,
      statements: [
        takes(at("draws/end")),
        AutoMovieMotionReach.bring({ id: "draws", from: at("takes/closed"), end: tip("partner"), target: worldAt(place), arrives: 0.8, stays: 0.3, stance: UNSTATED }),
      ],
    });
    assertSeconds(played, { "takes/closed": 1.2, "draws/arrival": 2, "takes/leaves": 2.3, "takes/end": 2.8 });
    assertHeld(played, "holder", "partner", [1, 1.2, 1.6, 2, 2.3]);
    const start: IAutoMovieVector3 = played.frame("partner", "tip", 0).position;
    assertNear(distanceOf(played.frame("partner", "tip", 1.2).position, start), 0, "nobody moves before the members have closed");
    for (const second of [2, 2.15, 2.3]) assertNear(distanceOf(played.frame("partner", "tip", second, "left").position, place), 0, `the partner is there at ${second}`);
  });

  test("a hold goes along with the steps of the one who is held", (): void => {
    // In 3.5 s the walker comes on by 0.49 m, which leaves it within the 0.9 m that the holder reaches.
    const [height, speed, legs] = [0.52, 0.14, 4];
    const { steps, seconds: last } = walkerSteps({ legs, height, speed, passes: 1 });
    const start: IAutoMovieVector3 = reacherTip(0.45, { turn: 0, lift: 40, bend: -80 });
    // The post stands 0.9 m beside the way and faces it, so its end is on the trunk from the begin on.
    const side: IAutoMovieVector3 = { x: 0.9 - start.z, y: start.y - height, z: 0 };
    const played = playActs({
      seconds: last,
      bodies: [
        placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "walker", legs, height, speed }), placeReacher({ id: "holder", length: 0.45, at: { x: 0.9, y: 0, z: 0 }, facing: -90 }),
      ],
      statements: [
        AutoMovieMotionGrappling.hold({
          id: "leads", from: STAGE_START, arrives: 0, loads: 0, lasts: at("walks/end"), stance: UNSTATED, returns: [],
          holds: [{ grip: { a: tip("holder"), b: { type: "offset", from: onPart("walker"), by: { position: side, rotation: turnedBy("y", 0) } }, hold: OPEN, lead: 0 }, closes: null }],
        }),
        AutoMovieMotionPassage.steps({ ...steps, id: "walks", from: at("leads/closed") }),
      ],
    });
    assertNear(played.second("leads/leaves"), last, "it ends with the steps");
    for (const second of [0, 0.6, 1.2, 1.9]) {
      const { x, y, z } = played.frame("walker", null, second).position;
      assertNear(z, speed * second, `trunk at ${second}`, 0.003);
      assertNear(distanceOf(played.frame("holder", "tip", second).position, { x: x + side.x, y: y + side.y, z: z + side.z }), 0, `hold at ${second}`);
    }
  });

  /** Two posts and a bar without weight between them, which is drawn to and fro and never let go. */
  const pulls = (kind: "unheld" | "first" | "both" | "locked") => {
    const middle = { x: 0, y: 0.95, z: 0.6 };
    const heave = (z: number) => ({ end: onPart("bar", "middle"), target: worldAt({ ...middle, z }), arrives: 0.5, stance: UNSTATED });
    // An arm ends in half a ball of 0.02 m. Its middle is held, 0.001 m further off than its radius, so the arm may lean as it likes and never enters the bar.
    const grasp = (id: string, side: -1 | 1) => ({
      grip: {
        a: { type: "offset" as const, from: tip(id), by: { position: { x: 0, y: -0.02, z: 0 }, rotation: turnedBy("y", 0) } },
        b: { type: "offset" as const, from: onPart("bar", "middle"), by: { position: { x: 0, y: 0, z: 0.041 * side }, rotation: turnedBy("x", 90 * side) } },
        ...(kind === "locked" ? {} : { hold: OPEN }), lead: 0,
      },
      closes: null,
    });
    const { played, errors } = drawActs({
      seconds: 2.5, gravity: 0,
      bodies: [
        placeReacher({ id: "front", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
        placeReacher({ id: "back", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }),
        placeBox({ id: "bar", half: { x: 0.1, y: 0.02, z: 0.02 }, mass: 0.5, at: middle }),
      ],
      statements: [
        ...(kind === "unheld" ? [] : [AutoMovieMotionGrappling.hold({
          id: "grasps", from: STAGE_START, arrives: 1, loads: 0.1, lasts: null, stance: UNSTATED, returns: [],
          holds: kind === "first" ? [grasp("front", -1)] : [grasp("front", -1), grasp("back", 1)],
        })]),
        AutoMovieMotionReach.through({
          id: "moves", from: kind === "unheld" ? { ...STAGE_START, offset: 1.1 } : at("grasps/closed"),
          targets: [heave(0.5), heave(0.7)],
        }),
      ],
    });
    const [first, last] = [played.second("moves/arrival0"), played.second("moves/arrival1")];
    const bars = [first, last].map((second) => played.frame("bar", "middle", second).position);
    return { middle, played, first, last, bars, told: errors.map(({ kind: found, path, reason }) => `${found} at ${path}: ${reason}`) };
  };

  test.each(["first", "both"] as const)("a pull without release reaches its two targets with %s ends", (kind): void => {
    const { middle, played, first, last, bars, told } = pulls(kind);
    const gaps = (kind === "first" ? ["front"] : ["front", "back"]).map((id) => readClosingGap(played, id, ["far"], "bar")(first, last, 30));
    const evidence = () => JSON.stringify({ kind, bars, gaps, told });
    if (told.length) assert.deepEqual(told, [], evidence());
    for (const [index, z] of [0.5, 0.7].entries()) assertNear(distanceOf(bars[index]!, { ...middle, z }), 0, evidence);
    for (const { first: begins, last: ends, shown } of gaps) {
      for (const { least } of [begins, ends]) assertNear(least, 0.001, evidence);
      if (shown.shown.least >= 0) continue;
      assert.fail(evidence());
    }
  });

  test("a thing that nobody holds stays where it is, and the pull that misses is told", (): void => {
    const { middle, bars, told, played } = pulls("unheld");
    for (const bar of bars) assertNear(distanceOf(bar, middle), 0, "nothing moves it");
    // A place is a wish unless the author requires it, so its answer tells the 0.1 m that are missing and no error does.
    const missing = played.report.statements.flatMap(({ statement, answers }) => answers.flatMap(({ outcome }) =>
      outcome.type === "met" ? [] : [[statement.path.join("/"), outcome.type === "nearest" ? outcome.remains.value.toFixed(3) : outcome.type]]));
    assert.deepEqual([told, missing], [[], [["moves/way/arrives0", "0.100"], ["moves/way/arrives1", "0.100"]]]);
  });

  test("two ends that lock a thing between them tell what their joints cannot do", (): void => {
    // In the plane of both posts the bar has a place and a turn. Each arm has two joints there and holds all three, and each pull states the place.
    const { played, told } = pulls("locked");
    const unmet = played.report.statements.flatMap(({ statement, answers }) => {
      const path = statement.path.join("/");
      if (!["grasps/way/grips0/way/holds", "grasps/way/grips1/way/holds"].includes(path)) return [];
      return answers.flatMap(({ outcome }) => outcome.type === "nearest" && outcome.remains.value > 0
        ? [{ path, remains: outcome.remains }] : []);
    });
    assert.ok(told.some((one) => one.startsWith("missed at")), "a miss is told");
    assert.ok(unmet.length > 0, JSON.stringify({ told, unmet }));
  });

  test("a thing that two hold goes to and fro and ends where the author says", (): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
    const places: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ ...middle, z: 0.5 }, { ...middle, z: 0.7 }];
    const heave = (place: IAutoMovieVector3) => ({ end: onPart("rope", "middle"), target: worldAt(place), arrives: 0.5, stance: UNSTATED });
    // Each holds the side that points to it, 0.02 m from the middle.
    const holds = (id: string, z: number) => ({
      grip: { a: tip(id), b: { type: "offset" as const, from: onPart("rope", "middle"), by: { position: { x: 0, y: 0, z }, rotation: turnedBy("x", z < 0 ? -90 : 90) } }, hold: OPEN, lead: 0 }, closes: null,
    });
    const { played, errors } = drawActs({
      seconds: 2.5, gravity: 0,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }),
        placeBox({ id: "rope", half: { x: 0.1, y: 0.02, z: 0.02 }, mass: 0.5, at: middle }),
      ],
      statements: [
        AutoMovieMotionGrappling.hold({ id: "pulls", from: STAGE_START, holds: [holds("one", -0.02), holds("two", 0.02)], arrives: 1, loads: 0.1, lasts: at("heaves/end"), stance: UNSTATED, returns: [] }),
        AutoMovieMotionReach.through({ id: "heaves", from: at("pulls/closed"), targets: [heave(places[0]), heave(places[1])] }),
      ],
    });
    const atRelease = (["left", "right"] as const).map((side) => {
      const middle = played.frame("rope", "middle", 2.1, side);
      const tips = ["one", "two"].map((id) => played.frame(id, "tip", 2.1, side).position);
      return { side, middle, tips, distances: tips.map((tip) => distanceOf(tip, middle.position)) };
    });
    assert.deepEqual(errors, [], JSON.stringify({ errors, atRelease }));
    assertSeconds(played, { "pulls/contact": 1, "pulls/closed": 1.1, "pulls/leaves": 2.1, "pulls/end": 2.1 });
    for (const { side, distances } of atRelease)
      for (const gap of distances) assertNear(gap, 0.02, `the grip on the ${side} side of release`);
    places.forEach((place, index): void => assertNear(distanceOf(played.frame("rope", "middle", 1.6 + 0.5 * index, "left").position, place), 0, `heave ${index}`));
    for (const id of ["one", "two"]) for (const second of [1, 1.4, 1.6, 2.1]) assertNear(distanceOf(played.frame(id, "tip", second, "left").position, played.frame("rope", "middle", second, "left").position), 0.02, `${id} at ${second}`);
  });

  test("one end lets go of the arm, takes the thing, and the other one holds until then", (): void => {
    const pose = { turn: 20, lift: 40, bend: -80 } as const;
    const ahead: IAutoMovieVector3 = reacherTip(0.45, pose);
    // The one who is held stands 1.2 m ahead and faces back.
    const held: IAutoMovieVector3 = { x: -ahead.x, y: ahead.y, z: 1.2 - ahead.z };
    const back: IAutoMovieVector3 = { x: -0.5, y: 0.8, z: 0.6 };
    const grips = (id: string) => [{ grip: { a: tip(id), b: tip("partner"), hold: OPEN, lead: 0 }, closes: null }] as const;
    const played = playActs({
      seconds: 3.2,
      bodies: [
        placeReacher({ id: "partner", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180, values: pose }), placeReacher({ id: "taker", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
        placeReacher({ id: "helper", length: 0.5, at: { x: -0.95, y: 0, z: 0.55 }, facing: 90 }), placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { ...held, y: held.y - 0.04 } }),
      ],
      statements: [
        AutoMovieMotionContact.hold({ id: "keeps", from: STAGE_START, a: tip("partner"), b: onPart("cube", "top"), hold: OPEN, lead: 1, lasts: at("changes/lifts"), stance: UNSTATED }),
        AutoMovieMotionGrappling.hold({ id: "struggles", from: STAGE_START, holds: grips("taker"), arrives: 1, loads: 0.1, lasts: 0.5, stance: UNSTATED, returns: [] }),
        AutoMovieMotionGrappling.hold({
          id: "stays", from: STAGE_START, holds: grips("helper"), arrives: 1, loads: 0.1, lasts: at("changes/lifts"), stance: UNSTATED, returns: [{ end: tip("helper"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
        }),
        AutoMovieMotionHandling.takeFromCarrier({ id: "changes", from: at("struggles/leaves"), grip: { a: tip("taker"), b: onPart("cube", "bottom"), hold: OPEN }, closes: null, arrives: 0.4, loads: 0.2, holds: null, stance: UNSTATED }),
      ],
    });
    assertSeconds(played, { "struggles/leaves": 1.6, "changes/contact": 2, "stays/leaves": 2.2, "stays/end": 2.7 });
    assertHeld(played, "taker", "partner", [1, 1.3, 1.6]);
    assertHeld(played, "helper", "partner", [1, 1.6, 2.2]);
    for (const second of [0, 1, 2, 2.2]) assertNear(distanceOf(played.frame("cube", "top", second, "left").position, played.frame("partner", "tip", second, "left").position), 0, `the thing is with the first holder at ${second}`);
    for (const second of [2, 2.2, 2.7, 3.2]) assertNear(distanceOf(played.frame("cube", "bottom", second).position, played.frame("taker", "tip", second).position), 0, `the thing is with the new holder at ${second}`);
  });

  for (const [name, bearing, separate] of [
    ["a thing comes to a holder that leads, whose jaw closes on it and keeps it to the end", false, false],
    ["the holder keeps its bearing as its jaw takes the cube", true, false],
    ["hold covers lasts: null, non-null closes, stance bearings, and lead: 1", true, true],
  ] as const) test(name, (): void => {
    const origin = { x: 0, y: 0, z: 0 };
    const holder = { id: "holder", length: 0.5, at: origin };
    // The holder's own jaw takes the cube from below. A separate arm starts beside it.
    const cube = placeBox({
      id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2,
      at: separate ? { x: 0, y: 0.85, z: 0.6 } : { x: 0, y: 0.35, z: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }).z },
    });
    const jaw = separate ? { body: "finger", of: "bend" } : { body: "holder", of: "jaw" };
    const grips = AutoMovieMotionGrappling.hold({
      id: "grips", from: STAGE_START, arrives: 0.6, loads: 0.2, lasts: null, returns: [],
      stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("holder"), on: worldAt(origin) }] } : UNSTATED,
      holds: [{
        grip: { a: tip("holder"), b: onPart("cube", "top"), hold: OPEN, lead: 1 },
        closes: {
          on: { bodies: ["cube"] }, depth: 0, opens: [{ coordinate: jaw, value: separate ? -50 : 0.1 }], parts: null,
          members: [{ solid: { body: jaw.body, part: separate ? "far" : "jaw" }, by: [jaw], later: 0, spread: separate ? 0.5 : 0.001 }],
        },
      }],
    });
    // The post is fixed even without a bearing. Its position alone cannot tell if the hold stated one.
    const stay = grips.statements.filter(({ id }) => id === "bearing0");
    assert.equal(stay.length, bearing ? 1 : 0);
    assert.ok(grips.statements.every(({ id }) => id !== "leaves" && id !== "end"));
    if (bearing) {
      const relation = stay[0]!;
      assert.ok(relation.type === "relation");
      assert.deepEqual(relation.during, { type: "interval", from: at("@Grappling/begin"), to: null });
      assert.deepEqual(relation.a, worldAt(origin));
      assert.ok(relation.b.type === "offset");
      assert.deepEqual(relation.b.from, onPart("holder"));
      const kept = { type: "kept", at: at("@Grappling/begin") };
      assert.deepEqual(relation.hold, { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept });
    }
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: separate ? [
        placeReacher(holder), cube,
        placeReacher({ id: "finger", length: 0.4, at: { x: 0.65, y: 0.25, z: 0.6 }, facing: -90, values: { lift: 40, bend: -50 } }),
      ] : [placeJawedReacher(holder), cube],
      statements: [
        grips,
        AutoMovieMotionReach.bring({ id: "moves", from: at("grips/closed"), end: tip("holder"), target: worldAt({ x: 0.15, y: 0.9, z: 0.55 }), arrives: 0.6, stance: UNSTATED }),
      ],
    });
    assertSeconds(played, { "grips/contact": 0.6, "grips/closed": 0.8 });
    assert.equal(played.report.statements.some(({ statement }) => statement.path.join("/") === "grips/bearing0"), bearing);
    const gap = readClosingGap(played, jaw.body, [separate ? "far" : "jaw"], "cube");
    // The separate arm asks to be within 0.5 m. The attached jaw asks for a millimetre.
    const spread = separate ? 0.5 : 0.001;
    for (const [begin, end] of [[0.8, 1.1], [1.1, 1.4], [1.4, 2]] as const) {
      const interval = gap(begin, end, 18);
      assert.ok(interval.shown.shown.least >= 0, JSON.stringify(interval.shown));
      for (const { least } of [interval.first, interval.last]) assertNear(least, 0, "member to cube", spread);
    }
    for (const second of [0.8, 1.1, 1.4, 2]) {
      assertNear(distanceOf(played.frame("holder", null, second).position, origin), 0, `the holder stays at ${second}`);
      assertNear(distanceOf(played.frame("holder", "tip", second).position, played.frame("cube", "top", second).position), 0, `held at ${second}`);
      if (!separate) {
        // Half the cube is 0.04 m, and 0.057 m across its corners.
        const value: number = played.value("holder", "jaw", second);
        assert.ok(value >= 0.039 && value <= 0.058, `the jaw stands ${value} m from the middle at ${second}`);
      }
    }
    assertNear(distanceOf(played.frame("cube", "top", 1.4).position, { x: 0.15, y: 0.9, z: 0.55 }), 0, "it goes with its holder");
  });
});
