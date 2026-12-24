import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { walkerHips } from "../../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.45 };
const tip = (id: string) => onPart(id, "tip");
/** Two arms that face each other over `x`, each in reach of the middle between them. */
const pair = (one: string, two: string, x = 0) => [
  placeReacher({ id: one, length: 0.5, at: { x, y: 0, z: 0 } }), placeReacher({ id: two, length: 0.5, at: { x, y: 0, z: 1.2 }, facing: 180 }),
];
/** The second end follows the first one. */
const clasp = (one: string, two: string) => ({ a: tip(one), b: tip(two), hold: OPEN, lead: 1 });
const place = (id: string, target: IAutoMovieVector3, arrives: number) => ({ end: tip(id), target: worldAt(target), arrives, stance: UNSTATED });
const box = (id: string, at: IAutoMovieVector3) => placeBox({ id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at });
/** A joint that shows a sign or opens. */
const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } });
const bend = (value: number) => [{ coordinate: { body: "member", of: "bend" }, value }] as const;

function assertSeconds(played: IPlayedActs, act: string, seconds: Readonly<Record<string, number>>): void {
  for (const [name, second] of Object.entries(seconds)) assertNear(played.second(`${act}/${name}`), second, name);
}

function assertTogether(played: IPlayedActs, one: string, two: string, seconds: readonly number[]): void {
  for (const second of seconds) assertNear(distanceOf(played.frame(one, "tip", second, "left").position, played.frame(two, "tip", second, "left").position), 0, `${one} and ${two} at ${second}`);
}

function assertAt(played: IPlayedActs, id: string, target: IAutoMovieVector3, seconds: readonly number[]): void {
  for (const second of seconds) assertNear(distanceOf(played.frame(id, "tip", second, "left").position, target), 0, `${id} at ${second}`);
}

/** Degrees by which the axis of a tip misses the middle of a box. */
function missOf(played: IPlayedActs, id: string, target: string, second: number): number {
  const { position, rotation: { x, y, z, w } } = played.frame(id, "tip", second);
  const { position: aim } = played.frame(target, "middle", second);
  const way = [aim.x - position.x, aim.y - position.y, aim.z - position.z] as const;
  return (Math.acos((2 * (x * y - z * w) * way[0] + (1 - 2 * (x * x + z * z)) * way[1] + 2 * (y * z + x * w) * way[2]) / Math.hypot(...way)) * 180) / Math.PI;
}

const attends = (id: string, target: string) => ({ frame: tip(id), axis: { x: 0, y: 1, z: 0 }, toward: onPart(target, "middle"), within: 2 });

describe("What bodies do with each other in company", (): void => {
  test("an offered end is taken, lifted, touched and let go", (): void => {
    const high: IAutoMovieVector3 = { x: 0, y: 1, z: 0.6 };
    const played = playActs({
      seconds: 3.2, bodies: [...pair("guest", "host"), placeReacher({ id: "mouth", length: 0.5, at: { x: 0.6, y: 0, z: 0.6 }, facing: -90 })],
      statements: [AutoMovieMotionSocial.handKiss({
        id: "greets", location, from: STAGE_START, arrives: 1, loads: 0.1, stance: UNSTATED, hold: { grip: clasp("guest", "host"), closes: null },
        offers: { end: tip("guest"), target: worldAt(MEETS), stance: UNSTATED }, lifts: place("guest", high, 0.6),
        touch: { a: tip("guest"), b: tip("mouth"), hold: OPEN, lead: 1 }, kisses: 0.8, dwell: 0.3, bows: UNSTATED, releases: 0.2, returns: [place("host", { x: 0, y: 0.8, z: 0.8 }, 0.5)],
      })],
    });
    assertSeconds(played, "greets", { contact: 1, closed: 1.1, kissed: 1.9, parts: 2.2, leaves: 2.4, end: 2.9 });
    assertTogether(played, "guest", "host", [1, 1.5, 1.9, 2.4]);
    assertTogether(played, "guest", "mouth", [1.9, 2, 2.2]);
    assertAt(played, "guest", MEETS, [1]);
    assertAt(played, "guest", high, [1.7, 1.9, 2.2]);
    assertAt(played, "host", { x: 0, y: 0.8, z: 0.8 }, [2.9]);
  });

  test("two ends stay hooked until the stamp upon them is over", (): void => {
    const played = playActs({
      seconds: 2.6, bodies: [...pair("one", "two"), ...pair("thumb", "other", 1)],
      statements: [AutoMovieMotionSocial.pinkyPromise({
        id: "promises", location, from: STAGE_START, arrives: 1, receives: UNSTATED, bearings: [], balanced: [], offers: place("one", MEETS, 1),
        hook: { clasp: clasp("one", "two"), closes: [], loads: 0.1, shake: null }, stamp: { a: tip("thumb"), b: tip("other"), hold: OPEN }, stamps: 0.4, presses: 0.3, returns: [place("one", BACK, 0.5)],
      })],
    });
    assertSeconds(played, "promises", { contact: 1, stamped: 1.5, leaves: 1.8, end: 2.3 });
    assertTogether(played, "one", "two", [1, 1.4, 1.8]);
    assertTogether(played, "thumb", "other", [1.5, 1.6, 1.8]);
    assertAt(played, "one", BACK, [2.3]);
  });

  test.each([[2, 2.2], [4, 2.9]])("a body is held while another end pats %d times", (count, end): void => {
    const low: IAutoMovieVector3 = { x: 0.6, y: 0.7, z: 0.6 };
    const at = (target: IAutoMovieVector3, share: number) => ({ end: tip("pats"), target: worldAt(target), share, sets: null });
    const played = playActs({
      seconds: 3.2, bodies: [...pair("one", "two"), placeReacher({ id: "pats", length: 0.5, at: { x: 0.6, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSocial.hug({
        id: "hugs", location, from: STAGE_START, holds: [{ grip: clasp("one", "two"), closes: null }], arrives: 1, loads: 0.2, lasts: 1, stance: UNSTATED, returns: [], sways: null,
        pats: [{ begins: 0.1, period: { least: 0.4, most: 0.4 }, count, touches: [], places: [at(low, 0.5), at({ ...low, y: 0.8 }, 1)] }],
      })],
    });
    assertSeconds(played, "hugs", { contact: 1, closed: 1.2, leaves: 2.2, end });
    assertTogether(played, "one", "two", [1, 1.2, 1.7, 2.2]);
    for (let pat = 0; pat < count; pat++) assertAt(played, "pats", low, [1.5 + 0.4 * pat]);
  });

  test.each([2, 3])("after %d beats all signs open at one moment", (count): void => {
    const low: IAutoMovieVector3 = { x: 0.4, y: 0.7, z: 0.6 };
    const high: IAutoMovieVector3 = { ...low, y: 0.9 };
    const at = (id: string, target: IAutoMovieVector3, share: number) => ({ end: tip(id), target: worldAt(target), share, sets: null });
    const left = (target: IAutoMovieVector3): IAutoMovieVector3 => ({ ...target, x: -target.x });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "one", length: 0.5, at: { x: 0.4, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: -0.4, y: 0, z: 0 } }), member],
      statements: [AutoMovieMotionSocial.rockPaperScissors({
        id: "plays", location, from: STAGE_START, stance: { bearings: [], balanced: [] }, signs: bend(-30), opens: 0.3, stays: 0.5, returns: [],
        pumps: { period: { least: 0.5, most: 0.5 }, count, touches: [], places: [at("one", high, 0.5), at("two", left(high), 0.5), at("one", low, 1), at("two", left(low), 1)] },
        places: [{ end: tip("one"), target: worldAt(low), stance: UNSTATED }, { end: tip("two"), target: worldAt(left(low)), stance: UNSTATED }],
      })],
    });
    const thrown: number = 0.5 * count;
    assertSeconds(played, "plays", { thrown, shown: thrown + 0.3, leaves: thrown + 0.8, end: thrown + 0.8 });
    for (let beat = 1; beat <= count; beat++) {
      assertAt(played, "one", low, [0.5 * beat]);
      assertAt(played, "two", left(low), [0.5 * beat]);
      assertAt(played, "two", left(high), [0.5 * beat - 0.25]);
    }
    assertNear(played.value("member", "bend", thrown), -80, "the sign is closed at the last beat", 0.51);
    for (const later of [0.3, 0.5, 0.8]) assertNear(played.value("member", "bend", thrown + later), -30, `the sign at ${later}`, 0.51);
  });

  test.each([0, 2])("a clasp goes to and fro over %d places and is pinned", (count): void => {
    const table = placeBox({ id: "table", half: { x: 0.15, y: 0.35, z: 0.1 }, mass: null, at: { x: 0.3, y: 0.35, z: 0.6 } });
    const sides: readonly IAutoMovieVector3[] = [{ ...MEETS, x: 0.1 }, { ...MEETS, x: -0.15 }].slice(0, count);
    const played = playActs({
      seconds: 3, bodies: [...pair("one", "two"), table],
      statements: [AutoMovieMotionSocial.armWrestle({
        id: "fights", location, from: STAGE_START, holds: [{ grip: clasp("one", "two"), closes: null }], arrives: 1, loads: 0.1, stance: UNSTATED, returns: [],
        swings: sides.map((side) => place("one", side, 0.4)), pin: { a: onPart("table", "top"), b: tip("one"), hold: OPEN }, pins: 0.5, stays: 0.3,
      })],
    });
    const pinned: number = 1.6 + 0.4 * count;
    assertSeconds(played, "fights", { contact: 1, closed: 1.1, pinned, leaves: pinned + 0.3, end: pinned + 0.3 });
    sides.forEach((side, index): void => assertAt(played, "one", side, [1.5 + 0.4 * index]));
    assertAt(played, "one", { x: 0.3, y: 0.7, z: 0.6 }, [pinned, pinned + 0.2]);
    assertTogether(played, "one", "two", [1, 1.4, pinned, pinned + 0.3]);
  });

  test("each beat has its own ends, and the next ones wait for it", (): void => {
    const beat = (one: string, two: string, arrives: number, stays: number, draws: readonly ReturnType<typeof place>[]) =>
      ({ meets: [{ grip: clasp(one, two), closes: null }] as const, arrives, loads: 0.1, stays, draws, pose: UNSTATED });
    const played = playActs({
      seconds: 2.6, bodies: [...pair("palm", "palms"), ...pair("fist", "fists", 1)],
      statements: [AutoMovieMotionSocial.secretHandshake({
        id: "greets", location, from: STAGE_START, stance: { bearings: [], balanced: [] },
        beats: [beat("palm", "palms", 0.8, 0.4, [place("palm", MEETS, 0.3)]), beat("fist", "fists", 0.5, 0.3, [])], returns: [place("fist", { ...BACK, x: 1 }, 0.4)],
      })],
    });
    assertSeconds(played, "greets", { contact0: 0.8, leaves0: 1.2, contact1: 1.7, leaves1: 2, end: 2.4 });
    assertTogether(played, "palm", "palms", [0.8, 1, 1.2]);
    assertAt(played, "palm", MEETS, [1.1, 1.2]);
    assertAt(played, "fist", played.frame("fist", "tip", 0).position, [0.6, 1.2]);
    assertTogether(played, "fist", "fists", [1.7, 1.8, 2]);
  });

  test("two bodies that stand apart jump at one moment, touch in the air and land where they stood", (): void => {
    // Their flanks are 0.1 m from the middle, so 0.1 m lies between them.
    const [height, apart] = [0.52, 0.3];
    const still = turnedBy("y", 0);
    const jump = (id: string, x: number): AutoMovieMotionSocial.IChestBump.IJump => {
      const feet = walkerHips(4).map((hip, leg) => ({ a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: x + hip.x, y: 0, z: hip.z }, rotation: still } }, b: onPart(id, `foot${leg}`) }));
      return { leaves: feet, lands: feet, turns: null, air: UNSTATED, low: { ...UNSTATED, root: { frame: onPart(id), in: { type: "world" }, place: { x, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } } };
    };
    const played = playActs({
      seconds: 1.8,
      bodies: [
        placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }),
        placeWalker({ id: "one", legs: 4, height, speed: 0 }), placeWalker({ id: "two", legs: 4, height, speed: 0, x: apart }),
      ],
      statements: [AutoMovieMotionSocial.chestBump({
        id: "bumps", location, from: STAGE_START, jumps: [jump("one", 0), jump("two", apart)], crouches: 0.4, pushes: 0.25, flies: 0.4, share: 0.5, dwell: 0.05, lasts: 0.5,
        meets: [{ a: onPart("one", "flank0"), b: onPart("two", "flank1"), hold: OPEN }],
      })],
    });
    assertSeconds(played, "bumps", { low: 0.4, leave: 0.65, contact: 0.85, parts: 0.9, land: 1.05, end: 1.55 });
    for (const second of [0.85, 0.9]) {
      assertNear(distanceOf(played.frame("one", "flank0", second, "left").position, played.frame("two", "flank1", second, "left").position), 0, `flank at flank at ${second}`);
      assert.ok(played.frame("one", null, second).position.y > height + 0.1, `they are in the air at ${second}`);
    }
    for (const [id, x] of [["one", 0], ["two", apart]] as const) walkerHips(4).forEach((hip, leg): void => {
      for (const second of [1.05, 1.5]) assertNear(distanceOf(played.frame(id, `foot${leg}`, second).position, { x: x + hip.x, y: 0, z: hip.z }), 0, `foot ${leg} of ${id} at ${second}`);
    });
  });

  test("a body walks through while a joint makes it narrow and an end moves something aside", (): void => {
    const { steps, seconds: last } = walkerSteps({ legs: 4, height: 0.52, stride: 0.24, passes: 2 });
    const played = playActs({
      seconds: last,
      bodies: [
        placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }), placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0.24 }), member,
        placeReacher({ id: "arm", length: 0.5, at: { x: 1.5, y: 0, z: 0 } }), box("crowd", { x: 1.5, y: 0.7, z: 0.6 }),
      ],
      statements: [AutoMovieMotionSocial.crowdNavigate({
        id: "goes", location, from: STAGE_START, steps, gaps: [{ a: { bodies: ["walker"] }, b: { bodies: ["crowd"] }, margin: 0.1 }],
        shows: [{ begins: 0.2, bends: bend(-30), arrives: 0.4, lasts: 0.3 }], parts: [{ begins: 0.5, a: onPart("crowd", "top"), b: tip("arm"), hold: OPEN, arrives: 0.6, lasts: 0.3 }],
      })],
    });
    assertNear(played.second("goes/end"), last, "it ends with the steps");
    for (const second of [0, 0.8, 1.6]) assertNear(played.frame("walker", null, second).position.z, 0.24 * second, `trunk at ${second}`, 0.003);
    assertNear(played.value("member", "bend", 0.2), -80, "it is wide before", 0.01);
    for (const second of [0.6, 0.9]) assertNear(played.value("member", "bend", second), -30, `it is narrow at ${second}`, 0.51);
    assertAt(played, "arm", { x: 1.5, y: 0.75, z: 0.6 }, [1.1, 1.25, 1.4]);
  });

  test("each part turns at its own time, and all follow to the end", (): void => {
    const played = playActs({
      seconds: 2.2, bodies: [placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "head", length: 0.4, at: { x: 1, y: 0, z: 0 } }), box("speaker", { x: 0.5, y: 1, z: 2 })],
      statements: [AutoMovieMotionSocial.turnToSpeaker({
        id: "turns", location, from: STAGE_START, pivot: null, lasts: 0.6,
        looks: [{ ...attends("eyes", "speaker"), begins: 0, arrives: 0.4 }, { ...attends("head", "speaker"), begins: 0.5, arrives: 0.7 }],
      })],
    });
    assertSeconds(played, "turns", { faced: 1.2, end: 1.8 });
    for (const second of [0.4, 1.2, 1.8]) assert.ok(missOf(played, "eyes", "speaker", second) <= 2.5, `eyes at ${second}`);
    for (const second of [1.2, 1.8]) assert.ok(missOf(played, "head", "speaker", second) <= 2.5, `head at ${second}`);
    assertAt(played, "head", played.frame("head", "tip", 0).position, [0.3, 0.5]);
  });

  test("a look goes away and comes back, and something shows with it", (): void => {
    const take = (target: string, arrives: number, stays: number, shows: AutoMovieMotionSocial.IDoubleTake.ITake["shows"]) => ({ looks: [attends("eyes", target)] as const, arrives, stays, shows });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "eyes", length: 0.4, at: { x: 0, y: 0, z: 0 } }), member, box("sight", { x: 0.6, y: 1, z: 2 }), box("away", { x: -0.6, y: 1, z: 2 })],
      statements: [AutoMovieMotionSocial.doubleTake({ id: "looks", location, from: STAGE_START, takes: [take("sight", 0.5, 0.3, null), take("away", 0.5, 0.4, null), take("sight", 0.3, 0.6, { bends: bend(-30), arrives: 0.2 })] })],
    });
    assertSeconds(played, "looks", { arrival0: 0.5, leaves0: 0.8, arrival1: 1.3, leaves1: 1.7, arrival2: 2, leaves2: 2.6, end: 2.6 });
    for (const [target, seconds] of [["sight", [0.5, 0.7]], ["away", [1.3, 1.6]], ["sight", [2, 2.5]]] as const)
      for (const second of seconds) assert.ok(missOf(played, "eyes", target, second) <= 2.5, `${target} at ${second}`);
    assertNear(played.value("member", "bend", 1.7), -80, "nothing shows before", 0.01);
    for (const second of [1.9, 2.5]) assertNear(played.value("member", "bend", second), -30, `it shows at ${second}`, 0.51);
  });

  test("a frame comes out, stays while something looks and rests, and goes back", (): void => {
    const played = playActs({
      seconds: 2.5,
      bodies: [
        placeReacher({ id: "face", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "eyes", length: 0.4, at: { x: 1, y: 0, z: 0 } }), placeReacher({ id: "hand", length: 0.5, at: { x: -1, y: 0, z: 0 } }),
        box("sight", { x: 1.3, y: 1, z: 2 }), box("edge", { x: -1, y: 0.7, z: 0.6 }),
      ],
      statements: [AutoMovieMotionSocial.peek({
        id: "peeks", location, from: STAGE_START, leans: place("face", MEETS, 0.8), looks: [attends("eyes", "sight")], rests: [{ a: onPart("edge", "top"), b: tip("hand"), hold: OPEN }],
        stays: 0.7, returns: [place("face", BACK, 0.4)], stance: { bearings: [], balanced: [] },
      })],
    });
    assertSeconds(played, "peeks", { out: 0.8, leaves: 1.5, end: 1.9 });
    assertAt(played, "face", MEETS, [0.8, 1.2, 1.5]);
    assertAt(played, "hand", { x: -1, y: 0.75, z: 0.6 }, [0.8, 1.5]);
    for (const second of [0.8, 1.5]) assert.ok(missOf(played, "eyes", "sight", second) <= 2.5, `eyes at ${second}`);
    assertAt(played, "face", BACK, [1.9]);
  });
});
