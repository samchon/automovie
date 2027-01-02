import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { keptFrom } from "../../internal/statement/keptFrom";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { assertActJoins } from "../../internal/test/staging/assertActJoins";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../internal/test/staging/assertRootBearing";
import { assertTipAim } from "../../internal/test/staging/assertTipAim";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { findStatement } from "../../internal/test/staging/findStatement";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { velocityAt } from "../../internal/test/staging/velocityAt";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionShooting } from "./AutoMovieMotionShooting";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;
const tip = onPart("arm", "tip");

/** A rail that never moves, with a string that slides along Z and a lever of 0.1 m that turns about X. */
const WEAPON: IAutoMovieRig = {
  type: "rig", id: "weapon",
  links: [{ id: "rail", mass: null, solids: [] }, ...["string", "lever"].map((id) => ({ id, solids: [], mass: { mass: 0.05, centre: ORIGIN, moments: { x: 0.0001, y: 0.0001, z: 0.0001 }, products: ORIGIN } }))],
  joints: [
    {
      id: "drawn", parent: "rail", child: "string", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -0.5, most: 0.4 }, rest: 0 }] },
    },
    {
      id: "trigger", parent: "rail", child: "lever", frame: { position: { x: 0.1, y: 0, z: 0 }, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 40 }, rest: 0 }] },
    },
  ],
  sites: [
    { id: "nock", surface: { type: "point" }, on: { type: "link", id: "string", frame: { position: ORIGIN, rotation: LEVEL } } },
    { id: "pad", surface: { type: "point" }, on: { type: "link", id: "lever", frame: { position: { x: 0, y: 0, z: 0.1 }, rotation: LEVEL } } },
  ],
};
const weapon = (at: IAutoMovieVector3, drawn: number): IAutoMovieStagingBody => ({
  id: "weapon", rig: WEAPON, fixed: true,
  start: { in: { type: "world" }, place: { position: at, rotation: LEVEL }, values: [{ of: "drawn", value: drawn }, { of: "trigger", value: 0 }] },
});
const cord = { body: "weapon", of: "drawn" };
const bolt = (at: IAutoMovieVector3) => placeBox({ id: "bolt", half: { x: 0.01, y: 0.01, z: 0.01 }, mass: 0.05, at });
const alone = { keeps: [], trigger: null, drives: [], shots: [], kicks: [], springs: [], recovers: [], stance: UNSTATED };
/** The string is taken, comes to its full draw and is let go at rest. */
const assertStringRests = (played: Required<IPlayedActs>): void => {
  for (const name of ["contact", "drawn", "end"]) for (const side of ["left", "right"] as const)
    assertNear(distanceOf(velocityAt(played, "weapon", "nock", played.second(`draws/${name}`), side), ORIGIN), 0, `the string rests at ${name} from the ${side}`);
};

describe("Things that are shot", (): void => {
  test.each([8, 16])("each of %i drives is a posture of its own from the break to the launch, in the stated order", (count) => {
    const drive = (i: number) => ({ coordinate: { body: "weapon", of: `lever${i}` }, value: i });
    const drives = Array.from({ length: count }, (_, i) => drive(i));
    const drawn = { type: "drawn", per: "occurrence", law: "even", mean: 3, deviation: 1 } as const;
    const groups = (bends: AutoMovieMotionShooting.IShoot["drives"]) => {
      const act = AutoMovieMotionShooting.shoot({ ...alone, id: "shot", from: STAGE_START, breaks: 0.6, lock: 0.05, drives: bends });
      const way = act.statements.find((one) => one.type === "group");
      assert.ok(way);
      return way.statements.filter((one) => one.type === "group" && one.id.startsWith("drives")).map((one) => {
        assert.ok(one.type === "group");
        const inside = one.statements.find((statement) => statement.type === "group");
        assert.ok(inside);
        const values = inside.statements.map((goal) => {
          assert.ok(goal.type === "goal" && goal.aim.type === "measure" && goal.aim.measure.type === "coordinate");
          assert.deepEqual(goal.approach, { from: at("@Posture/begin") });
          return [goal.aim.measure.coordinate, goal.aim.within.least, goal.aim.within.most, goal.aim.tolerance];
        });
        assert.deepEqual(findStatement(one, "begin", "instant").bounds, [{ after: at("@Shooting/break"), least: 0, most: 0 }]);
        assert.deepEqual(findStatement(one, "arrival", "instant").bounds?.at(-1), { after: at("@Shooting/launch"), least: 0, most: 0 });
        return { id: one.id, values };
      });
    };
    const plain = drives.map(({ coordinate, value }, i) => ({ id: `drives${i}`, values: [[coordinate, value, value, undefined]] }));
    assert.deepEqual(groups([]), []);
    assert.deepEqual(groups(drives), plain);
    // A drawn value or spread changes the posture that states it and no other one.
    const varied = groups([drives[0]!, drives[1]!, { ...drive(2), value: drawn }, { ...drive(3), spread: drawn }, ...drives.slice(4)]);
    assert.deepEqual(varied, plain.map((one, i) =>
      i === 2 ? { ...one, values: [[drives[2]!.coordinate, drawn, drawn, undefined]] }
        : i === 3 ? { ...one, values: [[drives[3]!.coordinate, 3, 3, drawn]] } : one));
    assert.deepEqual(groups(drives), plain);
  });

  test("a hand that takes the string and the hold that follows read one drawn grip", () => {
    const depth = { type: "drawn", per: "occurrence", law: "even", mean: 0.01, deviation: 0.002 } as const;
    const nock = { type: "offset", from: onPart("weapon", "nock"), by: { position: ORIGIN, rotation: LEVEL }, shift: { z: depth } } as const;
    const draws = AutoMovieMotionShooting.drawBow({
      id: "draws", from: STAGE_START, draws: [{ a: tip, b: nock, hold: OPEN, lead: 1 }], meets: 0.6, pulls: 0.8, lasts: 0.5, holds: null,
      anchors: [{ type: "placed", end: tip, target: worldAt({ x: 0, y: 0.9, z: 0.45 }) }], raises: [], aims: [], stance: UNSTATED,
    });
    const { a, b } = findStatement(draws, "draws0/way/holds", "relation");
    const { aim } = findStatement(draws, "way/meets0/way/arrives", "goal");
    assert.ok(aim.type === "frame");
    assert.deepEqual([aim.frame, aim.in], [a, b]);
    // One name for the frame gives both statements the same draw.
    assert.ok(b.type === "offset" && b.shared !== undefined);
    assert.deepEqual(b.shift, nock.shift);
    assert.deepEqual(findStatement(draws, "draws0/begin", "instant").bounds, findStatement(draws, "way/meets0/arrival", "instant").bounds?.slice(1));
  });

  test.each([1, 0] as const)("an end takes the string, draws it to its anchor and lets it go, lead %i", (lead): void => {
    const anchor: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.45 };
    const raised: IAutoMovieVector3 = { x: 0.4, y: 1, z: 0.5 };
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "other", length: 0.5, at: { x: 0.4, y: 0, z: 0 } }), weapon({ x: 0, y: 0.9, z: 0.7 }, 0)],
      statements: [
        // At lead zero the hand follows the string. Drive the weapon's slide from
        // contact to the anchor, and check the hand against that motion below.
        ...(lead === 0 ? [AutoMovieMotionPosture.play({
          id: "winds", from: at("draws/contact"), body: "weapon", pace: { type: "eased" },
          keys: [{ when: 0, values: [{ of: "drawn", value: 0 }] }, { when: 0.8, values: [{ of: "drawn", value: -0.25 }] }],
        })] : []),
        AutoMovieMotionShooting.drawBow({
          id: "draws", from: STAGE_START, draws: [{ a: tip, b: onPart("weapon", "nock"), hold: OPEN, drawn: { ...keptFrom(at("draws/contact")), ...OPEN }, lead }], meets: 0.6,
          anchors: [{ type: "placed", end: tip, target: worldAt(anchor) }], pulls: 0.8,
          raises: [{ end: onPart("other", "tip"), target: worldAt(raised), arrives: 0.7, stance: UNSTATED }], aims: [], lasts: 0.5,
          holds: { type: "instant", id: "draws/end" }, stance: UNSTATED,
        }),
      ],
    });
    for (const [name, second] of [["contact", 0.6], ["drawn", 1.4], ["end", 1.9]] as const) assertNear(played.second(`draws/${name}`), second, name);
    for (const second of [0.6, 0.9, 1.2, 1.4, 1.7, 1.9]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("weapon", "nock", second, "left").position), 0, `it has the string at ${second}`);
    for (const second of [0.1, 0.3, 0.5, 0.6]) assertNear(played.value("weapon", "drawn", second, undefined, "left"), 0, `the string rests at ${second}`);
    if (lead === 0) assertNear(played.frame("arm", "tip", 1).position.z, 0.575, "the hand follows the half-drawn string");
    for (const second of [1.4, 1.65, 1.9]) assertNear(played.value("weapon", "drawn", second), -0.25, `the string is drawn at ${second}`);
    for (const second of [0.7, 1.3, 1.9]) assertNear(distanceOf(played.frame("other", "tip", second).position, raised), 0, `the other end stays raised at ${second}`);
    assertStringRests(played);
    for (const body of ["arm", "other"]) assertActJoins(played, body, [null, "tip"], ["draws/contact", "draws/drawn", "draws/end"]);
    assertActJoins(played, "weapon", ["nock"], ["draws/contact", "draws/drawn", "draws/end"]);
  });

  test("two ends draw one string by the hold they took it with, and both let it go", (): void => {
    const anchor: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.45 };
    const played = playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "second", length: 0.5, at: { x: 0.3, y: 0, z: 0 } }), weapon({ x: 0, y: 0.9, z: 0.7 }, 0)],
      statements: [AutoMovieMotionPosture.play({
        id: "waits", from: STAGE_START, body: "weapon", pace: { type: "keyed" },
        keys: [{ when: 0, values: [{ of: "drawn", value: 0 }] }, { when: at("draws/contact"), values: [{ of: "drawn", value: 0 }] }],
      }), AutoMovieMotionShooting.drawBow({
        // The first end leads the string, and the second goes along with it.
        id: "draws", from: STAGE_START, draws: [
          { a: tip, b: onPart("weapon", "nock"), hold: OPEN, lead: 1 }, { a: onPart("second", "tip"), b: onPart("weapon", "nock"), hold: OPEN, lead: 0 },
        ],
        meets: 0.6, anchors: [{ type: "placed", end: tip, target: worldAt(anchor) }], pulls: 0.8, raises: [], aims: [], lasts: 0.5,
        holds: { type: "instant", id: "draws/end" }, stance: UNSTATED,
      })],
    });
    for (const second of [0.6, 0.8, 1, 1.4, 1.9]) for (const id of ["arm", "second"])
      assertNear(distanceOf(played.frame(id, "tip", second, "left").position, played.frame("weapon", "nock", second, "left").position), 0, `${id} has the string at ${second}`);
    for (const second of [0.1, 0.3, 0.5, 0.6]) assertNear(played.value("weapon", "drawn", second, undefined, "left"), 0, `the string rests at ${second}`);
    for (const second of [1.4, 1.9]) assertNear(played.value("weapon", "drawn", second), -0.25, `the string is drawn at ${second}`);
    assertStringRests(played);
    for (const body of ["arm", "second"]) assertActJoins(played, body, [null, "tip"], ["draws/contact", "draws/drawn", "draws/end"]);
    assertActJoins(played, "weapon", ["nock"], ["draws/contact", "draws/drawn", "draws/end"]);
  });

  test("drives that are sent together play as separate ones, and only a varied one leaves its value", (): void => {
    const play = (lever: Omit<IAutoMovieMotionBend, "coordinate">) => {
      const played = playActs({
        seconds: 1.4, gravity: 0, bodies: [weapon({ x: 0, y: 1, z: 0 }, -0.4)],
        statements: [AutoMovieMotionShooting.shoot({
          ...alone, id: "shoots", from: STAGE_START, breaks: 0.6, lock: 0.4,
          drives: [{ coordinate: cord, value: 0 }, { coordinate: { body: "weapon", of: "trigger" }, ...lever }],
        })],
      });
      const read = (of: string) => [0.3, 0.6, 0.7, 0.8, 0.9, 1].map((second) => played.value("weapon", of, second, undefined, "left"));
      return { string: read("drawn"), lever: read("trigger") };
    };
    const drawn = (deviation: number, seed: number) => ({ value: { type: "drawn", per: "occurrence", law: "even", mean: 20, deviation, seed } as const });
    const together = play({ value: 20 });
    assert.deepEqual([together.string[1], together.lever[1]], [-0.4, 0]);
    assertNear(together.string.at(-1)!, 0, "the string is home at the launch");
    assertNear(together.lever.at(-1)!, 20, "the lever is there at the launch", 0.5);
    // A draw without deviation has the same value and a posture of its own.
    const apart = play(drawn(0, 7));
    for (const [i, value] of together.lever.entries()) assertNear(apart.lever[i]!, value, `lever in its own posture, reading ${i}`, 1e-6);
    const draws = [play(drawn(5, 7)), play(drawn(5, 3)), play({ value: 20, spread: 5 })];
    for (const { string } of [apart, ...draws]) for (const [i, value] of together.string.entries()) assertNear(string[i]!, value, `the string keeps its way, reading ${i}`, 1e-6);
    const [first, second, loose] = draws.map(({ lever }) => lever.at(-1)!) as [number, number, number];
    assert.ok(Math.abs(first - second) > 1, `both seeds send the lever to ${first} and ${second}`);
    for (const value of [first, second, loose]) assertNear(value, 20, "the lever stays in its range", 5.5);
  });

  test.each([null])("a string sends its shot off with the stated speed %s", (stated): void => {
    const rest: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const played = playActs({
      seconds: 1.5, gravity: 0, bodies: [weapon(rest, -0.4), bolt({ x: 0, y: 1, z: -0.4 })],
      // From rest over 0.4 m in 0.05 s an even push gives 2 x 0.4 / 0.05 = 16 m/s.
      statements: [AutoMovieMotionShooting.shoot({
        ...alone, id: "shoots", from: STAGE_START, breaks: 0.6, lock: 0.05, drives: [{ coordinate: cord, value: 0 }],
        shots: [{
          grip: { a: onPart("weapon", "nock"), b: onPart("bolt", "middle"), lead: 1 }, thing: onPart("bolt", "middle"),
          leaves: stated === null ? null : { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: stated } }, speedTolerance: 0.1 },
        }],
        springs: [{ bends: [{ coordinate: cord, value: 0 }], arrives: 0.1 }],
      })],
    });
    for (const [name, second] of [["break", 0.6], ["launch", 0.65], ["end", 0.65]] as const) assertNear(played.second(`shoots/${name}`), second, name);
    assertNear(played.value("weapon", "drawn", 0.6), -0.4, "it is drawn until it breaks");
    assertNear(distanceOf(played.frame("bolt", "middle", 0.65).position, rest), 0, "it leaves where the string is home");
    assertNear(played.value("weapon", "drawn", 0.75), 0, "the string comes to rest");
    const speed = (body: string, part: string, side: "left" | "right"): IAutoMovieVector3 => velocityAt(played, body, part, played.second("shoots/launch"), side);
    // Nothing pushes the shot at the launch, so the string has to bring it that speed. It comes to rest at home where none is stated.
    const leaves: IAutoMovieVector3 = { x: 0, y: 0, z: stated ?? 0 };
    for (const [body, part] of [["weapon", "nock"], ["bolt", "middle"]] as const) for (const side of ["left", "right"] as const)
      assertNear(distanceOf(speed(body, part, side), leaves), 0, `${body} at the launch from the ${side}`, 0.101);
    assertNear(played.frame("bolt", "middle", 1.15).position.z, leaves.z * 0.5, "it flies on evenly", 0.055);
    for (const side of ["left", "right"] as const) assertNear(distanceOf(velocityAt(played, "bolt", "middle", 0.6, side), ORIGIN), 0, `the shot rests at the break from the ${side}`);
    assertActJoins(played, "bolt", [null], ["shoots/break", "shoots/launch"]);
    assertActJoins(played, "weapon", ["nock"], ["shoots/break", "shoots/launch"]);
  });

  test("a shot leaves the breech along an authored curve while an authored kick recoils the weapon", (): void => {
    const breech: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const gun = placeBox({ id: "gun", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, at: breech });
    const target: IAutoMovieVector3 = { x: 0, y: 11.11, z: 0 };
    const played = playActs({
      seconds: 1.5, gravity: 0, bodies: [gun, bolt({ x: 0, y: 1.11, z: 0 })],
      statements: [AutoMovieMotionShooting.shoot({
        ...alone, id: "shoots", from: STAGE_START, breaks: 0.4, lock: 0.1,
        shots: [{
          grip: { a: onPart("gun", "top"), b: { type: "offset", from: onPart("bolt", "middle"), by: { position: { x: 0, y: -0.01, z: 0 }, rotation: LEVEL } } },
          thing: onPart("bolt", "middle"),
          leaves: { type: "place", target: worldAt(target), arrives: 0.5 },
        }],
        kicks: [{
          on: [{ type: "frame", frame: onPart("gun"), in: { type: "world" }, move: { x: 0, y: -0.25, z: 0 } }],
          rises: 0.1, holds: 0.4, returns: 0.2,
        }],
      })],
    });
    assertNear(played.second("shoots/launch"), 0.5, "launch");
    assertNear(played.frame("bolt", null, 0.45).position.y, 1.11, "it stays in the weapon before");
    assertNear(played.frame("bolt", null, 1).position.y, target.y, "the shot reaches its authored target", 0.01);
    assertNear(played.frame("gun", null, 0.8).position.y, 0.75, "the weapon recoils by the authored kick", 0.01);
    assertNear(played.frame("gun", null, 1.3).position.y, 1, "the weapon recovers after the kick", 0.01);
  });

  test("what holds the weapon gives way at the launch by the stated size and comes back", (): void => {
    const played = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionShooting.shoot({
        ...alone, id: "shoots", from: STAGE_START, breaks: 0.4, lock: 0.1,
        kicks: [{ on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 8 }], rises: 0.1, holds: null, returns: 0.3 }],
      })],
    });
    for (const [second, value] of [[0.3, 0], [0.5, 0], [0.6, 8], [0.9, 0], [1.3, 0]] as const) assertNear(played.value("arm", "turn", second), value, `at ${second}`, 0.05);
  });

  test("a member pulls until it gives, nothing leaves, and an end comes back", (): void => {
    const back: IAutoMovieVector3 = { x: 0.5, y: 1, z: 0.5 };
    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "other", length: 0.5, at: { x: 0.5, y: 0, z: 0 } }), weapon({ x: 0, y: 0.8, z: 0.5 }, 0)],
      statements: [AutoMovieMotionShooting.shoot({
        ...alone, id: "shoots", from: STAGE_START, breaks: 0.9, lock: 0.2,
        trigger: {
          by: { a: tip, b: onPart("weapon", "pad"), hold: OPEN, lead: 0 }, meets: 0.6, coordinate: { body: "weapon", of: "trigger" },
          pulled: 30, released: 0, releases: 0.3, pace: { type: "eased" },
        },
        recovers: [{ end: onPart("other", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["break", 0.9], ["launch", 1.1], ["end", 1.6]] as const) assertNear(played.second(`shoots/${name}`), second, name);
    for (const [second, value] of [[0.6, 0], [0.9, 30], [1.2, 0]] as const) assertNear(played.value("weapon", "trigger", second), value, `trigger at ${second}`, 0.5);
    for (const second of [0.6, 0.75, 0.9, 1.05, 1.2]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("weapon", "pad", second, "left").position), 0, `the member is there at ${second}`);
    assertNear(distanceOf(played.frame("other", "tip", 1.6).position, back), 0, "it comes back");
    for (const body of ["arm", "other"]) assertActJoins(played, body, [null, "tip"], ["shoots/break", "shoots/launch", "shoots/end"]);
  });

  // Reserve compileActs' half-degree allowance inside the measured two-degree cone.
  test.each([1.5, 1])("drawBow covers aims, laid anchor, holds: null, and stated stance, within %s degrees", (within): void => {
    const anchorSpot = placeBox({ id: "cheek", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: null, at: { x: 0, y: 0.88, z: 0.45 } });
    const mark = placeBox({ id: "mark", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { x: 1.5, y: 0.9, z: 2 } });
    const played = playActs({
      seconds: 2.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeReacher({ id: "eye", length: 0.4, at: { x: 1.5, y: 0, z: 0 } }),
        weapon({ x: 0, y: 0.9, z: 0.7 }, 0),
        anchorSpot, mark,
      ],
      statements: [AutoMovieMotionShooting.drawBow({
        id: "draws", from: STAGE_START, draws: [{ a: tip, b: onPart("weapon", "nock"), hold: OPEN, drawn: { ...keptFrom(at("draws/contact")), ...OPEN }, lead: 1 }], meets: 0.5,
        anchors: [{ type: "laid", touch: { a: onPart("cheek", "top"), b: tip, hold: OPEN } }],
        pulls: 0.6, raises: [],
        aims: [{ frame: onPart("eye", "tip"), axis: { x: 0, y: 0, z: 1 }, toward: onPart("mark", "middle"), arrives: 0.8, within }],
        lasts: 0.5, holds: null,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
      })],
    });
    assertRootBearing(played, "draws", "arm", 0);
    assertTipAim(played, "eye", "mark", [0.8, 1.1, 1.6], "draws/way/aims0/way/points", within);
    assertNear(played.second("draws/drawn"), 1.1, "drawn");
    assertNear(played.value("weapon", "drawn", 1.4), -0.25, "laid anchor draws string to cheek", 0.01);
    assertNear(distanceOf(played.frame("arm", "tip", 2.2).position, played.frame("weapon", "nock", 2.2).position), 0, "holds: null keeps string to staging end");
  });

  test("shoot covers keeps, place leaves, grip: null, and stated stance", (): void => {
    const rest: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const landAt: IAutoMovieVector3 = { x: 0, y: 1, z: 2.5 };
    const keepAt: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.6 };
    const played = playActs({
      seconds: 1.5, gravity: 0,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), weapon(rest, -0.4), bolt({ x: 0, y: 1, z: -0.4 })],
      statements: [
        AutoMovieMotionContact.hold({
          id: "nocked", from: STAGE_START, a: onPart("weapon", "nock"), b: onPart("bolt", "middle"),
          lead: 1, lasts: { type: "instant", id: "shoots/launch" }, stance: UNSTATED,
        }),
        AutoMovieMotionShooting.shoot({
          ...alone, id: "shoots", from: STAGE_START, breaks: 0.5, lock: 0.05,
          drives: [{ coordinate: cord, value: 0 }],
          keeps: [{ end: tip, target: worldAt(keepAt), arrives: 0.3, stance: UNSTATED }],
          shots: [{
            grip: null,
            thing: onPart("bolt", "middle"),
            leaves: { type: "place", target: worldAt(landAt), arrives: 0.4 },
          }],
          stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
        }),
      ],
    });
    assertRootBearing(played, "shoots", "arm", 0);
    assertNear(played.second("shoots/launch"), 0.55, "launch");
    assertNear(distanceOf(played.frame("arm", "tip", 0.5).position, keepAt), 0, "keeps frame held until launch");
    assertNear(distanceOf(played.frame("bolt", "middle", 0.95).position, landAt), 0, "place leaves reaches target", 0.03);
  });
});
