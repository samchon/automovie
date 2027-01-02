import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { facing } from "../../internal/statement/facing";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { sum } from "../../internal/statement/sum";
import { turnedBy } from "../../internal/statement/turnedBy";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertRelationGap } from "../../internal/test/staging/assertRelationGap";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { drawnAbout } from "../../internal/test/staging/drawnAbout";
import { findStatement } from "../../internal/test/staging/findStatement";
import { listMissed } from "../../internal/test/staging/listMissed";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { sharedDraws } from "../../internal/test/staging/sharedDraws";
import { walkerHips } from "../../internal/test/staging/walkerHips";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionWay } from "../act/IAutoMovieMotionWay";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import { AutoMovieMotionForce } from "../outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const tip = onPart("arm", "tip");
/** The underside of a body whose root stands upright on its ground. It looks down, as a site that bears does. */
const underside = (body: string) => ({ type: "offset" as const, from: onPart(body), by: { position: ORIGIN, rotation: turnedBy("z", 180) } });
const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
const cube = (at: IAutoMovieVector3): IAutoMovieStagingBody => placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at });
/** 2 cm over the top of the cube, where the round end of a leaning arm does not press into it. */
const topClear = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: STILL } };
const LIES: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
const lies = (until: string) => AutoMovieMotionContact.hold({
  id: "lies", from: STAGE_START, a: onPart("cube", "bottom"),
  b: { type: "offset", from: onPart("table", "top"), by: { position: { x: LIES.x, y: 0, z: LIES.z - 0.65 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
  lead: 0, lasts: { type: "instant", id: until }, stance: UNSTATED,
});

/** A wheel of 10 cm radius whose tread rolls about its X axis. */
const WHEEL: IAutoMovieRig = {
  type: "rig", id: "wheel", materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
  links: [{
    id: "rim", mass: { mass: 2, centre: ORIGIN, moments: { x: 0.008, y: 0.008, z: 0.008 }, products: ORIGIN },
    solids: [{ kind: "sphere", id: "tread", material: "rubber", radius: 0.1, transform: { position: ORIGIN, rotation: STILL } }],
  }],
  sites: [{
    id: "roll", material: "rubber", rolls: { x: 1, y: 0, z: 0 }, surface: { type: "solid", solid: "tread" },
    on: { type: "link", id: "rim", frame: { position: ORIGIN, rotation: STILL } },
  }],
};

/** A door of 0.8 m on a post, with a handle 0.7 m from its hinge. */
const DOOR: IAutoMovieRig = {
  type: "rig", id: "door",
  links: [{ id: "frame", mass: null, solids: [] }, {
    id: "leaf", mass: { mass: 10, centre: { x: 0.4, y: 0, z: 0 }, moments: { x: 0.8, y: 1.4, z: 0.6 }, products: ORIGIN }, solids: [],
  }],
  joints: [{
    id: "hinge", parent: "frame", child: "leaf", frame: { position: ORIGIN, rotation: STILL },
    motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 120 }, rest: 0 }] },
  }],
  sites: [{ id: "handle", surface: { type: "point" }, on: { type: "link", id: "leaf", frame: { position: { x: 0.7, y: 0, z: 0 }, rotation: STILL } } }],
};

describe("Frames that meet and stay together", (): void => {
  test("a thing lies still, is taken and goes along", (): void => {
    const goal: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.5 };
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN }), table, cube(LIES)],
      statements: [
        lies("takes/contact"),
        AutoMovieMotionContact.hold({ id: "takes", from: STAGE_START, a: tip, b: onPart("cube", "top"), hold: OPEN, arrives: 1, lasts: null, stance: UNSTATED }),
        AutoMovieMotionReach.bring({ id: "lifts", from: { type: "instant", id: "takes/contact" }, end: onPart("cube", "top"), target: worldAt(goal), arrives: 1.2, stance: UNSTATED }),
      ],
    });
    assertNear(played.second("takes/contact"), 1, "contact");
    for (const second of [0, 0.5, 1]) assertNear(distanceOf(played.frame("cube", null, second).position, LIES), 0, `it lies at ${second}`);
    for (const second of [1, 1.4, 1.9, 2.2, 3]) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("cube", "top", second).position), 0, `grip at ${second}`);
    }
    assertNear(distanceOf(played.frame("cube", "top", 2.2).position, goal), 0, "goal");
  });

  function checkBase(kind: "hold" | "rest", turn: number): void {
    // The tip may touch anywhere across the table, 0.65 m ahead and as high as the post.
    const lift: number = (AutoMovieGeometryMath.acos(0.65 / AutoMovieGeometryMath.cos((turn * Math.PI) / 180)) * 180) / Math.PI;
    const played = playActs({
      seconds: 1.5, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionContact[kind]({
        id: "touches", from: STAGE_START, a: onPart("table", "top"), b: tip, hold: { ...OPEN, x: { type: "open" } }, arrives: 1, lasts: null,
        stance: { ...UNSTATED, joints: [{ body: "arm", ramp: 1, pace: { type: "eased" }, keys: [{ before: 0, values: [{ of: "turn", value: turn }, { of: "lift", value: lift }, { of: "bend", value: -2 * lift }] }] }] },
      })],
    });
    for (const second of [1, 1.5]) {
      assertNear(played.value("arm", "turn", second), turn, `turn at ${second}`, 0.1);
      const { y, z } = played.frame("arm", "tip", second).position;
      assertNear(AutoMovieGeometryMath.hypot(y - 0.6, z - 0.65), 0, `it touches at ${second}`);
    }
  }

  test.each([20, -15])("a base tells how the body stands where the contact leaves it open, at a turn of %d", (turn): void => {
    checkBase("rest", turn);
  });

  test.each([20, -15])("a hold keeps the named joint base at a turn of %d while the tip stays on the table", (turn): void => {
    checkBase("hold", turn);
  });

  test("one site rests on another one, face to face", (): void => {
    // Nothing but its weight moves the cube, so it falls for 0.4 s and arrives with the speed of the fall.
    const [falls, gravity] = [0.4, 9.81];
    const played = playActs({
      seconds: 1, gravity, bodies: [table, cube({ x: 0, y: 0.64 + (gravity * (falls * falls)) / 2, z: 0.65 })],
      statements: [AutoMovieMotionContact.rest({
        id: "lands", from: STAGE_START, a: onPart("table", "top"), b: onPart("cube", "bottom"), lead: 1, arrives: falls, lasts: null, stance: UNSTATED,
        begin: { over: 0, speed: gravity * falls, speedTolerance: 0.01 },
      })],
    });
    assertNear(played.frame("cube", null, 0.2).position.y, 0.64 + (gravity * ((falls * falls) - (0.2 * 0.2))) / 2, "it falls");
    for (const second of [falls, 1]) {
      const { position, rotation } = played.frame("cube", null, second);
      assertNear(distanceOf(position, { x: 0, y: 0.64, z: 0.65 }), 0, `place at ${second}`);
      assertNear(Math.abs(rotation.w), 1, `upright at ${second}`, 1e-4);
    }
  });

  test("a thing goes from one holder to the next without a gap", (): void => {
    const meets: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.6 };
    const played = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN }), placeReacher({ id: "other", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }), table, cube(LIES)],
      statements: [
        lies("takes/contact"),
        AutoMovieMotionContact.hold({
          id: "takes", from: STAGE_START, a: tip, b: onPart("cube", "top"), hold: OPEN, arrives: 0.8, lasts: { type: "instant", id: "gives/begin" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.handOver({
          // The first hold needs a time of its own before the act that takes it over begins.
          id: "gives", from: { type: "instant", id: "takes/contact", offset: 0.2 }, arrives: 0.8, overlap: 0.2, lasts: null, stance: UNSTATED,
          giver: { a: tip, b: onPart("cube", "top"), hold: OPEN }, receiver: { a: onPart("other", "tip"), b: onPart("cube", "bottom"), hold: OPEN },
          place: { frame: onPart("cube", "middle"), target: worldAt(meets) },
        }),
      ],
    });
    assertNear(played.second("gives/contact"), 1.8, "contact");
    assertNear(played.second("gives/parts"), 2, "parts");
    assertNear(distanceOf(played.frame("cube", "middle", 1.8).position, meets), 0, "place");
    for (const second of [0.8, 1.3, 1.8, 1.9, 2]) {
      assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("cube", "top", second, "left").position), 0, `giver at ${second}`);
    }
    for (const second of [1.8, 1.9, 2, 2.5, 3]) {
      assertNear(distanceOf(played.frame("other", "tip", second).position, played.frame("cube", "bottom", second).position), 0, `receiver at ${second}`);
    }
  });

  test("a touch wanders along a surface and stays on it", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionContact.slide({
        id: "wipes", from: STAGE_START, a: onPart("table", "top"), b: tip, arrives: 1, lasts: 1, stance: UNSTATED,
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        way: { points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0.2, y: 0, z: -0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    for (const [second, x, z] of [[1, -0.1, 0.65], [2, 0.2, 0.6]] as const) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, { x, y: 0.6, z }), 0, `point at ${second}`);
    }
    for (const second of [1.2, 1.5, 1.8]) assertNear(played.frame("arm", "tip", second).position.y, 0.6, `height at ${second}`);
  });

  test.each([
    { half: 0.1, unit: "share", from: -1, to: 1, begins: -0.1, ends: 0.1 },
    { half: 0.2, unit: "share", from: -1, to: 1, begins: -0.2, ends: 0.2 },
    { half: 0.2, unit: "share", from: 1, to: -1, begins: 0.2, ends: -0.2 },
    { half: 0.2, unit: "metre", from: -0.1, to: 0.1, begins: -0.1, ends: 0.1 },
  ] as const)("a touch traced from $from to $to in $unit goes over a top of half width $half", ({ half, unit, from, to, begins, ends }): void => {
    const top = placeBox({ id: "table", half: { x: half, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), top],
      statements: [AutoMovieMotionContact.trace({
        id: "wipes", from: STAGE_START, a: onPart("table", "top"), b: tip, arrives: 1, lasts: 1, stance: UNSTATED,
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        places: [{ place: { along: from, unit } }, { place: { along: to, unit } }], attitude: { type: "free" }, pace: { type: "eased" },
      })],
    });
    const across = Array.from({ length: 101 }, (_, index) => played.frame("arm", "tip", 1 + index / 100).position);
    // The top ends at its half width on both sides of its middle, which is at x = 0.
    const reaches = begins < 0 ? Math.min(...across.map(({ x }) => x)) : Math.max(...across.map(({ x }) => x));
    assertNear(reaches, begins, "the first place", 0.002);
    assertNear(distanceOf(played.frame("arm", "tip", 2).position, { x: ends, y: 0.6, z: 0.65 }), 0, "the last place", 0.002);
    for (const { y } of across) assertNear(y, 0.6, "it stays on the top", 0.002);
  });

  test("a round surface turns by its way over its radius", (): void => {
    const played = playActs({
      seconds: 1, bodies: [table, { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "rolls", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"), lasts: null,
        way: { points: [{ place: { x: 0, y: 0.1, z: -0.1 } }, { place: { x: 0, y: 0.1, z: 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    const { position, rotation } = played.frame("wheel", null, 1);
    assertNear(position.z, 0.7, "way");
    assertNear(position.y, 0.7, "height");
    const expected = rotatedBy("x", 0.15 / 0.1 / AutoMovieGeometryQuaternion.DEG2RAD);
    assertNear(AutoMovieGeometryQuaternion.angle(rotation, expected), 0, "turn in radians", 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
  });

  test("an unpushed wheel without a prescribed way rests on its table under gravity", (): void => {
    const initial = { x: 0, y: 0.7, z: 0.55 };
    const played = playActs({
      seconds: 1, bodies: [table, { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: initial, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "rests", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"), lasts: null, way: null,
      })],
    });
    for (const second of [0, 0.5, 1]) {
      const { position, rotation } = played.frame("wheel", null, second);
      assertNear(distanceOf(position, initial), 0, "the wheel stays on its contact");
      assertNear(AutoMovieGeometryQuaternion.angle(rotation, STILL), 0, "no spin", 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
    }
  });

  test("a slide beyond the reach of the arm reports its missed path", (): void => {
    const { played } = drawActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionContact.slide({
        id: "far", from: STAGE_START, a: onPart("table", "top"), b: tip, arrives: 1, lasts: 1, stance: UNSTATED,
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        way: { points: [{ place: ORIGIN }, { place: { x: 3, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    assert.ok(listMissed(played).includes("far/way/way"), JSON.stringify(listMissed(played)));
    const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === "far/way/way")?.answers;
    assert.ok(answers);
    const gaps = answers.flatMap(({ outcome }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.unit === "m" ? [outcome.remains.value] : []);
    const last = played.frame("arm", "tip", 2, "left").position;
    assertNear(Math.max(...gaps), distanceOf(last, { x: 3, y: 0.6, z: 0.65 }), "missed path end", 0.001);
  });

  test.each([0.015, 0.03, 0.045])("an end touches several places in turn and leaves each by %d m", (clear): void => {
    const places: readonly number[] = [-0.1, 0, 0.12];
    const site = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: STILL } });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionContact.press({
        id: "types", from: STAGE_START, end: tip, hold: OPEN, force: null, clear,
        sites: [{ on: site(-0.1), when: 1, lasts: 0.1 }, { on: site(0), when: 0.4, lasts: 0.1 }, { on: site(0.12), when: 0.4, lasts: 0.1 }],
      })],
    });
    places.forEach((x, index): void => {
      const contact: number = 1 + 0.5 * index;
      assertNear(played.second(`types/contact${index}`), contact, `contact ${index}`);
      assertNear(played.second(`types/leave${index}`), contact + 0.1, `leave ${index}`);
      for (const second of [contact, contact + 0.05]) assertNear(distanceOf(played.frame("arm", "tip", second).position, { x, y: 0.6, z: 0.65 }), 0, `place at ${second}`);
    });
    for (const second of [1.3, 1.8]) {
      const height = played.frame("arm", "tip", second).position.y;
      assert.ok(height > 0.61, `it is lifted at ${second}`);
      assertNear(height, 0.6 + clear, "clearance above the table", 0.0025);
    }
  });

  test("a joint of a thing goes to its values and takes the end along", (): void => {
    const played = playActs({
      seconds: 3,
      bodies: [
        placeReacher({ id: "arm", length: 0.6, at: ORIGIN }),
        // At 45 degrees the handle is 0.54 m from the shoulder, where the first bar is lifted by 85 of its 100 degrees.
        { id: "door", rig: DOOR, fixed: true, start: { in: { type: "world" }, place: { position: { x: -0.5, y: 0.8, z: 1 }, rotation: STILL }, values: [{ of: "hinge", value: 0 }] } },
      ],
      statements: [AutoMovieMotionContact.drive({
        id: "opens", from: STAGE_START, a: tip, b: onPart("door", "handle"), hold: OPEN, arrives: 1, lasts: 0.2, stance: UNSTATED,
        coordinate: { body: "door", of: "hinge" }, values: [{ value: 20, when: 0.6 }, { value: 45, when: 0.7 }], pace: { type: "eased" },
      })],
    });
    assertNear(played.second("opens/end"), 2.5, "end");
    assertNear(played.value("door", "hinge", 1.6), 20, "first value", 0.5);
    assertNear(played.value("door", "hinge", 2.3), 45, "second value", 0.5);
    for (const second of [1, 1.3, 1.6, 2, 2.5]) {
      assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("door", "handle", second, "left").position), 0, `handle at ${second}`);
    }
  });

  test.each([
    ["bear", 8], ["bear", 16], ["ride", 8], ["ride", 16],
  ] as const)("Share equivalent join and stance emission across Contact and Passage, %s with %i ends", (which, count) => {
    const make = (frame = "deck", side = "left", stance = 15) => {
      let copies = 0;
      let reads = 0;
      const seat = (i: number): IAutoMovieMotionJoin => new Proxy({
        a: onPart(frame, `place${i}`),
        get b() {
          ++reads;
          return onPart("rider", `${side}${i}`);
        },
        begin: { over: 0.2, clear: 0.01 },
      }, { ownKeys(target) { ++copies; return Reflect.ownKeys(target); } });
      const seats: AutoMovieMotionContact.IBear["ends"] = [seat(0), ...Array.from({ length: count - 1 }, (_, i) => seat(i + 1))];
      const common = {
        id: "rest", from: STAGE_START, arrives: 0.4, lasts: 1, balanced: ["rider"],
        pose: { ...UNSTATED, named: [{ frame: onPart("rider"), in: onPart(frame), facing: stance, spread: { distance: 0.001, angle: 0.5 } }] },
      };
      const act = which === "bear"
        ? AutoMovieMotionContact.bear({ ...common, ends: seats })
        : AutoMovieMotionPassage.ride({
          ...common, seats, carrier: {
            pace: { type: "eased" },
            course: {
              type: "points", frame: onPart(frame), in: { type: "world" },
              points: [{ place: { x: 1, y: 0, z: 1 } }, { place: { x: 1, y: 0, z: 2 } }],
              attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
            },
          },
        });
      const { statements } = findStatement(act, "way", "group");
      const prefix = which === "bear" ? "bears" : "seat";
      const label = which === "bear" ? "Contact" : "Passage";
      assert.deepEqual(statements.map(({ id }) => id), [
        ...seats.map((_, i) => prefix + i), ...(which === "bear" ? [] : ["carries"]), "balance", "named0",
      ]);
      const balance = findStatement(act, "way/balance", "goal");
      assert.deepEqual(balance.aim, { type: "measure", measure: { type: "support", bodies: ["rider"] }, within: { least: 0 } });
      assert.deepEqual(balance.when, {
        type: "interval", from: { type: "instant", id: `@${label}/contact` }, to: { type: "instant", id: `@${label}/end` },
      });
      const { aim } = findStatement(act, "way/named0", "goal");
      assert.ok(aim.type === "frame");
      assert.deepEqual(aim.in, onPart(frame));
      assert.deepEqual(aim.hold?.turnY, { type: "held", value: stance });
      for (let i = 0; i < count; ++i) {
        const relation = statements[i]!;
        assert.ok(relation.type === "relation");
        assert.deepEqual(relation.a, onPart(frame, `place${i}`));
        assert.deepEqual(relation.b, {
          type: "offset", from: onPart("rider", `${side}${i}`), by: { position: ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 } },
        });
        assert.deepEqual(relation.begin, { over: 0.2, clear: 0.01, approach: { from: { type: "instant", id: `@${label}/begin` } } });
        assert.equal(relation.during, balance.when);
      }
      if (which === "ride") {
        const path = findStatement(act, "way/carries", "path");
        assert.equal(path.during, balance.when);
        assert.ok(path.course.type === "points");
        assert.deepEqual(path.course.frame, onPart(frame));
      }
      assert.equal(reads, count);
      assert.equal(copies, 0);
      return act;
    };
    const first = make();
    assert.deepEqual(make(), first);
    make("other");
    make("deck", "right");
    make("deck", "left", -20);
    assert.deepEqual(make(), first);
  });

  test.each(["bear", "ride"])("an offset seat follows a translating and turning deck with %s", (which) => {
    const carrier = {
      pace: { type: "eased" },
      course: {
        type: "points", frame: onPart("deck"), in: { type: "world" },
        points: [{ place: { x: 0.25, y: 0.1, z: 1 } }],
        attitude: { type: "keyed", keys: [
          { at: STAGE_START, rotation: STILL },
          { at: { ...STAGE_START, offset: 2 }, rotation: rotatedBy("y", 90) },
        ] },
      },
    } as const;
    const seat = {
      a: { type: "offset", from: onPart("deck", "top"), by: { position: { x: 0.15, y: 0, z: 0 }, rotation: STILL } },
      b: onPart("rider", "bottom"),
    } as const;
    const common = { id: "onDeck", from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeBox({ id: "deck", half: { x: 0.4, y: 0.1, z: 0.4 }, mass: 30, at: { x: 0, y: 0.1, z: 0 } }),
        placeBox({ id: "rider", half: { x: 0.1, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0.15, y: 0.4, z: 0 } }),
      ],
      statements: which === "bear" ? [
        AutoMovieMotionContact.bear({ ...common, ends: [seat] }),
        { type: "path", id: "across", during: { type: "interval", from: STAGE_START, to: null }, ...carrier },
      ] : [AutoMovieMotionPassage.ride({ ...common, seats: [seat], carrier })],
    });
    const tolerance = 0.5 * AutoMovieGeometryQuaternion.DEG2RAD;
    const finish = played.frame("deck", null, 2);
    assertNear(distanceOf(finish.position, { x: 0.25, y: 0.1, z: 1 }), 0, "deck destination");
    assertNear(AutoMovieGeometryQuaternion.angle(finish.rotation, rotatedBy("y", 90)), 0, "deck turn", tolerance);
    for (const second of [0, 0.5, 1, 1.5, 2]) {
      const deck = played.frame("deck", null, second);
      const rider = played.frame("rider", null, second);
      const offset = AutoMovieGeometryQuaternion.rotateVector(deck.rotation, { x: 0.15, y: 0.3, z: 0 });
      assertNear(distanceOf(rider.position, {
        x: deck.position.x + offset.x, y: deck.position.y + offset.y, z: deck.position.z + offset.z,
      }), 0, `rider at ${second}`);
      assertNear(AutoMovieGeometryQuaternion.angle(rider.rotation, deck.rotation), 0, `rider turn at ${second}`, tolerance);
    }
  });

  test("ends bear a thing under its weight", (): void => {
    const played = playActs({
      seconds: 2, bodies: [table, cube(LIES)],
      statements: [AutoMovieMotionContact.bear({
        id: "stands", from: STAGE_START, lasts: null, balanced: ["cube"], pose: UNSTATED,
        ends: [{ a: { type: "offset", from: onPart("table", "top"), by: { position: { x: LIES.x, y: 0, z: LIES.z - 0.65 }, rotation: STILL } }, b: onPart("cube", "bottom") }],
      })],
    });
    for (const second of [0, 1, 2]) assertNear(distanceOf(played.frame("cube", null, second).position, LIES), 0, `at ${second}`);
  });

  test("the relation of every contact has the load, the friction and the tolerance that its author states", (): void => {
    const said = {
      load: { type: "force", normal: 3 }, friction: 0.7, tolerance: { distance: 0.005, angle: 1 },
      lead: 0.25, closes: 0.08, cord: { at: 0.32 }, end: { over: 0.1, clear: 0.03 },
      except: [{ type: "interval", from: { ...STAGE_START, offset: 0.3 }, to: { ...STAGE_START, offset: 0.4 } }],
    } as const;
    const start = { id: "act", from: STAGE_START };
    const join = { a: onPart("table", "top"), b: tip, begin: { over: 0.05, clear: 0.02 }, ...said };
    const way: IAutoMovieMotionWay = { points: [{ place: ORIGIN }, { place: { x: 0.1, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } };
    const contacts: readonly (readonly [act: IAutoMovieStagingGroup, relation: string])[] = [
      [AutoMovieMotionContact.hold({ ...start, ...join, lasts: null, stance: UNSTATED }), "way/holds"],
      [AutoMovieMotionContact.rest({ ...start, ...join, lasts: null, stance: UNSTATED }), "way/holds"],
      [AutoMovieMotionContact.bear({ ...start, ends: [join], lasts: null, balanced: [], pose: UNSTATED }), "way/bears0"],
      [AutoMovieMotionContact.handOver({ ...start, giver: join, receiver: { a: tip, b: tip }, arrives: 1, overlap: 0, lasts: null, place: null, stance: UNSTATED }), "way/given"],
      [AutoMovieMotionContact.handOver({ ...start, giver: null, receiver: join, arrives: 1, overlap: 0, lasts: null, place: null, stance: UNSTATED }), "way/taken"],
      [AutoMovieMotionContact.slide({ ...start, ...join, hold: OPEN, way, lasts: 1, stance: UNSTATED }), "way/touches"],
      [AutoMovieMotionContact.roll({ ...start, ...join, way: null, lasts: null }), "way/rolls"],
      [AutoMovieMotionContact.drive({
        ...start, ...join, lasts: null, stance: UNSTATED, coordinate: { body: "door", of: "hinge" }, values: [{ value: 20, when: 1 }], pace: { type: "eased" },
      }), "way/holds"],
    ];
    for (const [act, path] of contacts) {
      const { load, friction, tolerance, lead, closes, cord, end, except, begin } = findStatement(act, path, "relation");
      assert.deepEqual({ load, friction, tolerance, lead, closes, cord, end, except }, said);
      assert.deepEqual({ over: begin?.over, clear: begin?.clear }, join.begin);
    }
    const pressed = AutoMovieMotionContact.press({ ...start, end: tip, force: 4, clear: 0.02, sites: [{ on: onPart("table", "top"), when: 0.5, lasts: 0.2 }] });
    assert.deepEqual(findStatement(pressed, "way/touch0", "relation").load, { type: "force", normal: 4 });
  });

  test("a drawn clearance and a drawn force are the same at every site of a press", (): void => {
    const site = (x: number, when: number) => ({ on: { type: "offset", from: onPart("table", "top"), by: { position: { ...ORIGIN, x }, rotation: STILL } }, when, lasts: 0.1 }) as const;
    const typed = AutoMovieMotionContact.press({
      id: "types", from: STAGE_START, end: tip, force: drawnAbout(4), clear: drawnAbout(0.02), sites: [site(-0.1, 1), site(0, 0.4), site(0.12, 0.4)],
    });
    assert.deepEqual(new Map(sharedDraws(typed)), new Map([[0.02, "@Contact/clear"], [4, "@Contact/force"]]));
  });

  test("bearing, handing over, sliding and driving keep a named stance and the handover place", (): void => {
    const start = { id: "act", from: STAGE_START };
    const join = { a: onPart("table", "top"), b: tip };
    const frame = onPart("arm", "elbow");
    const target = worldAt({ x: 0.2, y: 0.6, z: 0.1 });
    const stance = { ...UNSTATED, named: [{ frame, in: target, facing: 15, spread: { distance: 0.003, angle: 0.4 } }] };
    const hold = { ...OPEN, turnX: { type: "held", value: 5 } } as const;
    const tolerance = { distance: 0.002, angle: 0.3 };
    const exchange = AutoMovieMotionContact.handOver({
      ...start, giver: null, receiver: join, arrives: 1, overlap: 0.2, lasts: null, stance, place: { frame: tip, target, hold, tolerance },
    });
    const { aim } = findStatement(exchange, "way/place", "goal");
    assert.deepEqual(aim, { type: "frame", frame: tip, in: target, hold, tolerance });
    for (const act of [
      exchange,
      AutoMovieMotionContact.bear({ ...start, ends: [join], lasts: null, balanced: [], pose: stance }),
      AutoMovieMotionContact.slide({
        ...start, ...join, hold: OPEN, lasts: 1, stance,
        way: { points: [{ place: ORIGIN }, { place: { x: 0.1, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      }),
      AutoMovieMotionContact.drive({
        ...start, ...join, lasts: null, stance, coordinate: { body: "door", of: "hinge" }, values: [{ value: 20, when: 1 }], pace: { type: "eased" },
      }),
    ]) {
      const named = findStatement(act, "way/named0", "goal").aim;
      assert.ok(named.type === "frame");
      assert.deepEqual(named.frame, frame);
      assert.deepEqual(named.in, target);
      assert.deepEqual(named.hold?.turnY, { type: "held", value: 15 });
      assert.deepEqual(named.tolerance, stance.named[0]!.spread);
    }
  });

  test("a thing falls when the hold on it is cut", (): void => {
    const dropStart: IAutoMovieVector3 = { x: 0.15, y: 0.72, z: 0.55 };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.55, at: { x: 0, y: 0.4, z: 0 } }),
        cube(dropStart),
      ],
      statements: [
        AutoMovieMotionContact.hold({
          id: "waits", from: STAGE_START, a: worldAt(dropStart), b: onPart("cube"),
          lead: 0, lasts: { type: "instant", id: "takes/contact" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.hold({
          id: "takes", from: STAGE_START, until: { ...STAGE_START, offset: 1.2 },
          a: tip, b: topClear, hold: OPEN, arrives: 0.6, lasts: null, stance: UNSTATED,
        }),
      ],
    });
    assertNear(distanceOf(played.frame("arm", "tip", 0.9).position, played.frame("cube", "top", 0.9).position), 0.02, "held");
    assert.ok(played.frame("cube", null, 1.8).position.y < dropStart.y - 0.1, "fallen");
  });

  const beyond = worldAt({ x: 0, y: 0.6, z: 3 });
  test.each<{ readonly kind: string; readonly act: IAutoMovieStagingGroup; readonly missed: string }>([
    { kind: "hold", act: AutoMovieMotionContact.hold({ id: "reaches", from: STAGE_START, a: tip, b: beyond, hold: OPEN, arrives: 0.8, lasts: null, stance: UNSTATED }), missed: "reaches/way/holds" },
    { kind: "rest", act: AutoMovieMotionContact.rest({ id: "reaches", from: STAGE_START, a: beyond, b: tip, hold: OPEN, arrives: 0.8, lasts: null, stance: UNSTATED }), missed: "reaches/way/holds" },
    {
      kind: "press", missed: "reaches/way/touch0",
      act: AutoMovieMotionContact.press({ id: "reaches", from: STAGE_START, end: tip, hold: OPEN, force: null, clear: 0.02, sites: [{ on: beyond, when: 0.5, lasts: 0.1 }] }),
    },
  ])("a $kind beyond the length of the arm is told as missed", ({ kind, act, missed }): void => {
    const { played } = drawActs({ seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })], statements: [act] });
    assert.ok(listMissed(played).includes(missed));
    const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === missed)?.answers;
    assert.ok(answers, missed);
    const gaps = answers.flatMap(({ outcome, worst }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.unit === "m"
        ? [{ value: outcome.remains.value, worst }] : []);
    const largest = gaps.sort((a, b) => b.value - a.value)[0];
    assert.ok(largest && largest.worst !== null, JSON.stringify(answers));
    const { position: p, rotation: q } = played.frame("arm", "tip", largest.worst);
    const delta = { x: -p.x, y: 0.6 - p.y, z: 3 - p.z };
    // Hold states the tip first. Rest and press express the gap in the target's axes.
    const local = kind === "hold"
      ? AutoMovieGeometryQuaternion.rotateVector({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, delta)
      : delta;
    assertNear(largest.value, Math.max(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)), "largest local gap", 0.001);
  });

  const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
  const walker = placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 });
  const [first, ...rest] = walkerHips(4).map((hip, leg) => ({
    a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: STILL } },
    b: onPart("walker", `foot${leg}`),
  }));
  const feet = [first!, ...rest] as const;

  test("four feet stay where they stand while the body goes down between them", (): void => {
    const played = playActs({
      seconds: 6, bodies: [ground, walker],
      statements: [
        AutoMovieMotionContact.bear({ id: "stands", from: STAGE_START, lasts: { type: "instant", id: "crouches/contact" }, balanced: [], ends: feet, pose: UNSTATED }),
        AutoMovieMotionContact.bear({
          id: "crouches", from: STAGE_START, arrives: 5, lasts: null, balanced: [], ends: feet,
          pose: { ...UNSTATED, root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.44, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
        }),
      ],
    });
    assertNear(played.frame("walker", null, 5).position.y, 0.44, "low when it arrives", 0.01);
    assertNear(played.frame("walker", null, 5.3).position.y, 0.44, "low afterwards", 0.015);
    for (const second of [0, 2.5, 5, 5.3, 6])
      walkerHips(4).forEach((hip, leg): void => assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { ...hip, y: 0 }), 0, `foot ${leg} at ${second}`));
  });

  test("a root that is stated by a shifted reference goes there over feet that stay", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: [ground, walker],
      statements: [
        AutoMovieMotionContact.bear({ id: "stands", from: STAGE_START, lasts: { type: "instant", id: "leans/contact" }, balanced: [], ends: feet, pose: UNSTATED }),
        AutoMovieMotionContact.bear({
          id: "leans", from: STAGE_START, arrives: 2, lasts: null, balanced: ["walker"], ends: feet,
          pose: {
            ...UNSTATED,
            // The shift is counted beside the coordinates and along the direction, whose length of 4 changes nothing.
            root: { frame: onPart("walker"), in: worldAt({ ...ORIGIN, y: 0.5 }), place: { x: 0, y: 0, z: 0.02, along: { direction: { ...ORIGIN, z: 4 }, distance: 0.06 } }, facing: 0, spread: { distance: 0.004, angle: 1 } },
          },
        }),
      ],
    });
    assert.deepEqual(listMissed(played), []);
    assertNear(distanceOf(played.frame("walker", null, 2).position, { x: 0, y: 0.5, z: 0.08 }), 0, "root at its contact", 0.0071);
    for (const second of [0, 1, 2, 2.5])
      walkerHips(4).forEach((hip, leg): void => assertNear(distanceOf(played.frame("walker", `foot${leg}`, second).position, { ...hip, y: 0 }), 0, `foot ${leg} at ${second}`));
  });

  test("a machine that stands on the ground comes to the joints of its next stand", (): void => {
    const ends = [{ a: worldAt(ORIGIN), b: underside("machine") }] as const;
    // The boom has 4.5 s, so it stays below its 16 degrees per second and 8 per second squared.
    const played = playActs({
      seconds: 6, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2.5, -40] })],
      statements: [
        AutoMovieMotionContact.bear({ id: "stands", from: STAGE_START, lasts: { type: "instant", id: "lifts/contact" }, balanced: [], ends, pose: UNSTATED }),
        AutoMovieMotionContact.bear({
          id: "lifts", from: STAGE_START, arrives: 5, lasts: null, balanced: [], ends,
          pose: { ...UNSTATED, joints: [{ body: "machine", ramp: 4.5, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "boom", value: 30 }] }] }] },
        }),
      ],
    });
    assert.ok(Math.abs(played.value("machine", "boom", 0) - 30) > 20, "it begins elsewhere");
    assertNear(played.value("machine", "boom", 5.1), 30, "boom", 1);
  });

  test("a root that its standing feet cannot follow is told as missed", (): void => {
    const { played } = drawActs({
      seconds: 1.5, bodies: [ground, walker],
      statements: [AutoMovieMotionContact.bear({
        id: "tips", from: STAGE_START, arrives: 0.6, lasts: null, balanced: ["walker"], ends: feet,
        pose: { ...UNSTATED, root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.45, z: 2.5 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
      })],
    });
    assert.ok(listMissed(played).includes("tips/way/root"));
  });

  test.each([
    ["literal", 0], ["derived", sum(0.25, -0.25)],
  ] as const)("a thing that another act holds goes over to its receiver at one moment, with a %s overlap of zero", (_, overlap): void => {
    const topRearClear = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.02, z: 0.03 }, rotation: STILL } };
    const played = playActs({
      seconds: 3, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0.3, z: 0 } }),
        placeReacher({ id: "other", length: 0.5, at: { x: 0, y: 0.3, z: 1.2 }, facing: 180 }),
        cube(LIES),
      ],
      statements: [
        AutoMovieMotionContact.hold({
          id: "waits", from: STAGE_START, a: worldAt(LIES), b: onPart("cube"),
          lead: 0, lasts: { type: "instant", id: "takes/contact" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.hold({
          id: "takes", from: STAGE_START, a: tip, b: topClear, hold: OPEN, arrives: 0.6, lasts: { type: "instant", id: "gives/parts" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.handOver({
          id: "gives", from: { type: "instant", id: "takes/contact", offset: 0.2 }, arrives: 0.6, overlap, lasts: 0.5, stance: UNSTATED,
          giver: null,
          receiver: { a: onPart("other", "tip"), b: topRearClear, hold: OPEN },
          place: null,
        }),
      ],
    });
    assertNear(played.second("gives/contact"), 1.4, "contact");
    assertNear(played.second("gives/parts"), 1.4, "it parts at the contact");
    assertNear(played.second("gives/end"), 1.9, "end");
    const { x, y, z } = played.frame("cube", "top", 1.6).position;
    assertNear(distanceOf(played.frame("other", "tip", 1.6).position, { x, y: y + 0.02, z: z + 0.03 }), 0, "its receiver has it");
  });

  test("a thing falls when the act that gives it over is cut", (): void => {
    const dropStart: IAutoMovieVector3 = { x: 0, y: 0.72, z: 0.6 };
    const played = playActs({
      seconds: 2.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0.4, z: 0 } }),
        placeReacher({ id: "other", length: 0.5, at: { x: 0, y: 0.4, z: 1.2 }, facing: 180 }),
        cube(dropStart),
      ],
      statements: [
        AutoMovieMotionContact.hold({
          id: "waits", from: STAGE_START, a: worldAt(dropStart), b: onPart("cube"),
          lead: 0, lasts: { type: "instant", id: "takes/contact" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.hold({
          id: "takes", from: STAGE_START, a: tip, b: topClear, hold: OPEN, arrives: 0.5, lasts: { type: "instant", id: "gives/begin" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.handOver({
          id: "gives", from: { type: "instant", id: "takes/contact", offset: 0.2 }, until: { ...STAGE_START, offset: 1.5 },
          arrives: 0.5, overlap: 0.2, lasts: null, stance: UNSTATED,
          giver: { a: tip, b: topClear, hold: OPEN },
          receiver: { a: onPart("other", "tip"), b: topClear, hold: OPEN },
          place: null,
        }),
      ],
    });
    assert.ok(played.frame("cube", null, 2.2).position.y < dropStart.y - 0.1, "fallen");
  });

  test("a receiver that does not reach the thing is told as missed", (): void => {
    const { played } = drawActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.45, at: ORIGIN }), placeReacher({ id: "far", length: 0.45, at: { x: 0, y: 0, z: 4 }, facing: 180 }), table, cube(LIES)],
      statements: [
        lies("gives/parts"),
        AutoMovieMotionContact.handOver({
          id: "gives", from: STAGE_START, arrives: 0.8, overlap: 0.1, lasts: null, stance: UNSTATED,
          giver: null,
          receiver: { a: onPart("far", "tip"), b: onPart("cube", "bottom"), hold: OPEN },
          place: { frame: onPart("cube", "middle"), target: worldAt({ x: 0, y: 0.85, z: 0.6 }) },
        }),
      ],
    });
    assert.ok(listMissed(played).includes("gives/way/taken"));
    assertRelationGap(played, ["gives/way/taken"],
      (time, _, side) => played.frame("far", "tip", time, side),
      (time, _, side) => played.frame("cube", "bottom", time, side).position);
  });

  test("a thing that slides over a surface on a rounded way turns along it", (): void => {
    const puck = placeBox({ id: "puck", half: { x: 0.04, y: 0.02, z: 0.04 }, mass: 0.2, at: { x: -0.1, y: 0.62, z: 0.65 } });
    const rounded = playActs({
      seconds: 2, bodies: [puck, table],
      statements: [AutoMovieMotionContact.slide({
        id: "glides", from: STAGE_START, a: onPart("table", "top"), b: facing(onPart("puck", "bottom")), lasts: 1.2, stance: UNSTATED,
        tolerance: { distance: 0.005, angle: 2 },
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        way: {
          points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0.05, y: 0, z: 0.05 } }, { place: { x: 0.2, y: 0, z: -0.05 } }],
          round: 0.03,
          attitude: { type: "along", axis: { x: 1, y: 0, z: 0 }, upright: { x: 0, y: 1, z: 0 } },
          pace: { type: "eased" },
        },
      })],
    });
    const begun: IAutoMovieRigidTransform = rounded.frame("puck", "bottom", 0);
    const ended: IAutoMovieRigidTransform = rounded.frame("puck", "bottom", 1.2);
    assertNear(distanceOf(begun.position, { x: -0.1, y: 0.6, z: 0.65 }), 0, "first place", 0.006);
    assertNear(distanceOf(ended.position, { x: 0.2, y: 0.6, z: 0.6 }), 0, "last place", 0.006);
    for (const second of [0.3, 0.6, 0.9]) assertNear(rounded.frame("puck", "bottom", second).position.y, 0.6, `height at ${second}`, 0.006);
    for (const second of [0.3, 0.6, 0.9]) {
      const [before, after] = [-0.01, 0.01].map((step) => rounded.frame("puck", "bottom", second + step).position) as [IAutoMovieVector3, IAutoMovieVector3];
      const { x, y, z, w } = rounded.frame("puck", "bottom", second).rotation;
      // The turned frame of the bottom leads, so the X axis of the bottom itself points back.
      const front: IAutoMovieVector3 = { x: 2 * (y * y + z * z) - 1, y: 0, z: 2 * (w * y - x * z) };
      const way: IAutoMovieVector3 = { x: after.x - before.x, y: 0, z: after.z - before.z };
      const aside: number = AutoMovieGeometryMath.atan2(front.x * way.z - front.z * way.x, front.x * way.x + front.z * way.z);
      assertNear((aside * 180) / Math.PI, 0, `it looks along its way at ${second}`, 2.5);
    }
  });

  test("a round surface goes its way without turning as far where its way is let slip", (): void => {
    const slipping = playActs({
      seconds: 1.5, bodies: [table, { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "slips", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"),
        hold: { x: { type: "open" }, z: { type: "open" } }, lasts: 1,
        way: { points: [{ place: { x: 0, y: 0.1, z: -0.1 } }, { place: { x: 0, y: 0.1, z: 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    const { position, rotation } = slipping.frame("wheel", null, 1);
    assertNear(position.z, 0.7, "way");
    // It would turn by 1.5 radians if it rolled.
    assert.ok(Math.abs(2 * AutoMovieGeometryMath.atan2(rotation.x, rotation.w)) < 1.5 - 0.1, "turn");
  });

  test("a way that leaves the surface on which a wheel rolls is told as missed", (): void => {
    const impossible = drawActs({
      seconds: 1, bodies: [table, { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "liftsOff", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"), lasts: 1,
        way: { points: [{ place: { x: 0, y: 0.1, z: -0.1 } }, { place: { x: 0, y: 1.2, z: 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    // The way ends 1.1 m over the table, on which the wheel has to stay.
    assert.ok(listMissed(impossible.played).some((path) => ["liftsOff/way/rolls", "liftsOff/way/way"].includes(path)));
  });

  test("two digits of a hand touch their keys in times that overlap", (): void => {
    const handRig: IAutoMovieRig = {
      type: "rig", id: "hand",
      links: [
        { id: "palm", mass: null, solids: [] },
        { id: "index", mass: { mass: 0.05, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
        { id: "middle", mass: { mass: 0.05, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
      ],
      joints: [
        { id: "indexSlide", parent: "palm", child: "index", frame: { position: { x: -0.02, y: 0, z: 0 }, rotation: STILL }, motion: { type: "axes", axes: [{ id: "down", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0 }] } },
        { id: "middleSlide", parent: "palm", child: "middle", frame: { position: { x: 0.02, y: 0, z: 0 }, rotation: STILL }, motion: { type: "axes", axes: [{ id: "down", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0 }] } },
      ],
      sites: [
        { id: "indexTip", surface: { type: "point" }, on: { type: "link", id: "index", frame: { position: ORIGIN, rotation: rotatedBy("z", 180) } } },
        { id: "middleTip", surface: { type: "point" }, on: { type: "link", id: "middle", frame: { position: ORIGIN, rotation: rotatedBy("z", 180) } } },
      ],
    };
    const keySite = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: STILL } });
    const played = playActs({
      seconds: 2,
      bodies: [
        table,
        { id: "hand", rig: handRig, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.65, z: 0.65 }, rotation: STILL } } },
      ],
      statements: [
        AutoMovieMotionContact.press({
          id: "indexPress", from: STAGE_START, end: onPart("hand", "indexTip"), force: null, clear: 0.02,
          sites: [{ on: keySite(-0.02), when: { ...STAGE_START, offset: 0.5 }, lasts: 0.2 }],
        }),
        AutoMovieMotionContact.press({
          id: "middlePress", from: STAGE_START, end: onPart("hand", "middleTip"), hold: OPEN, force: null, clear: 0.02,
          sites: [{ on: keySite(0.02), when: { ...STAGE_START, offset: 0.6 }, lasts: 0.2 }],
        }),
      ],
    });
    for (const [digit, x, seconds] of [["indexTip", -0.02, [0.5, 0.6, 0.65]], ["middleTip", 0.02, [0.6, 0.65, 0.75]]] as const)
      for (const second of seconds) assertNear(distanceOf(played.frame("hand", digit, second).position, { x, y: 0.6, z: 0.65 }), 0, `${digit} at ${second}`);
  });

  test("an end that has met a knob pulls one axis of its joint evenly and keeps it", (): void => {
    const drawerRig: IAutoMovieRig = {
      type: "rig", id: "drawer",
      links: [{ id: "case", mass: null, solids: [] }, { id: "tray", mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] }],
      joints: [{
        id: "slide", parent: "case", child: "tray", frame: { position: ORIGIN, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "pull", motion: "slide", direction: { x: 0, y: 0, z: -1 }, range: { least: 0, most: 0.3 }, rest: 0 },
            { id: "tilt", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -10, most: 10 }, rest: 0 },
          ],
        },
      }],
      sites: [{ id: "knob", surface: { type: "point" }, on: { type: "link", id: "tray", frame: { position: ORIGIN, rotation: STILL } } }],
    };
    const startKnob: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.6, at: ORIGIN }),
        { id: "drawer", rig: drawerRig, fixed: true, start: { in: { type: "world" }, place: { position: startKnob, rotation: STILL } } },
      ],
      statements: [
        AutoMovieMotionReach.bring({ id: "meets", from: STAGE_START, end: tip, target: onPart("drawer", "knob"), arrives: 0.4, stance: UNSTATED }),
        AutoMovieMotionContact.drive({
          id: "pulls", from: { type: "instant", id: "meets/arrival" }, a: tip, b: onPart("drawer", "knob"), hold: OPEN, lasts: null, stance: UNSTATED,
          coordinate: { body: "drawer", of: "slide", axis: "pull" },
          values: [{ value: 0, when: 0 }, { value: 0.2, when: 0.8 }],
          pace: { type: "even", ramp: 0.1 },
        }),
      ],
    });
    assertNear(played.second("pulls/contact"), 0.4, "contact");
    assertNear(played.value("drawer", "slide", 0.8, "pull"), 0.1, "half way at half its time", 0.005);
    assertNear(played.value("drawer", "slide", 1.2, "pull"), 0.2, "pulled", 0.005);
    assertNear(played.value("drawer", "slide", 0.8, "tilt"), 0, "tilt stays at rest", 1e-9);
    assertNear(played.value("drawer", "slide", 1.2, "tilt"), 0, "tilt stays at rest", 1e-9);
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, played.frame("drawer", "knob", 1.8).position), 0, "kept");
    // A control that drives `tilt` alone leaves `pull` at rest.
    const tilted = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.6, at: ORIGIN }),
        { id: "drawer", rig: drawerRig, fixed: true, start: { in: { type: "world" }, place: { position: startKnob, rotation: STILL } } },
      ],
      statements: [
        AutoMovieMotionReach.bring({ id: "meets", from: STAGE_START, end: tip, target: onPart("drawer", "knob"), arrives: 0.4, stance: UNSTATED }),
        AutoMovieMotionContact.drive({
          id: "tilts", from: { type: "instant", id: "meets/arrival" }, a: tip, b: onPart("drawer", "knob"), hold: OPEN, lasts: null, stance: UNSTATED,
          coordinate: { body: "drawer", of: "slide", axis: "tilt" },
          values: [{ value: 0, when: 0 }, { value: 5, when: 0.8 }],
          pace: { type: "even", ramp: 0.1 },
        }),
      ],
    });
    assertNear(tilted.second("tilts/contact"), 0.4, "contact");
    assertNear(tilted.value("drawer", "slide", 0.8, "tilt"), 2.5, "half way at half its time", 0.005);
    assertNear(tilted.value("drawer", "slide", 1.2, "tilt"), 5, "tilted", 0.005);
    assertNear(tilted.value("drawer", "slide", 0.8, "pull"), 0, "pull stays at rest", 1e-9);
    assertNear(tilted.value("drawer", "slide", 1.2, "pull"), 0, "pull stays at rest", 1e-9);
    assertNear(distanceOf(tilted.frame("arm", "tip", 1.8).position, tilted.frame("drawer", "knob", 1.8).position), 0, "kept");
  });

  test("a handle that an end cannot follow is told as missed", (): void => {
    const { played } = drawActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.4, at: ORIGIN }),
        { id: "door", rig: DOOR, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.6, z: 0.75 }, rotation: STILL }, values: [{ of: "hinge", value: 0 }] } },
      ],
      statements: [AutoMovieMotionContact.drive({
        id: "tooFar", from: STAGE_START, a: tip, b: onPart("door", "handle"), hold: OPEN, arrives: 0.5, lasts: 0.2, stance: UNSTATED,
        coordinate: { body: "door", of: "hinge" }, values: [{ value: 110, when: 0.8 }], pace: { type: "eased" },
      })],
    });
    assert.ok(listMissed(played).includes("tooFar/way/holds"));
    assertRelationGap(played, ["tooFar/way/holds"],
      (time, _, side) => played.frame("arm", "tip", time, side),
      (time, _, side) => played.frame("door", "handle", time, side).position);
  });
});

test("a cube rests against a vertical table with the two site normals opposed", () => {
  const rotation = rotatedBy("z", 90);
  const placed = (body: IAutoMovieStagingBody, x: number) => ({
    ...body, start: { in: { type: "world" as const }, place: { position: { ...ORIGIN, x }, rotation } },
  });
  const played = playActs({
    seconds: 1, gravity: 0, bodies: [placed(table, 0), placed(cube(ORIGIN), -0.34)],
    statements: [AutoMovieMotionContact.rest({
      id: "onSide", from: STAGE_START, a: onPart("table", "top"), b: onPart("cube", "bottom"), lasts: null, stance: UNSTATED,
    })],
  });
  for (const second of [0, 0.5, 1]) for (const [id, site, direction] of [["table", "top", -1], ["cube", "bottom", 1]] as const) {
    const frame = played.frame(id, site, second);
    const normal = AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { ...ORIGIN, y: 1 });
    assertNear(distanceOf(frame.position, { ...ORIGIN, x: -0.3 }), 0, "face centre", 0.0004);
    assertNear(normal.x * direction, 1, "site normal", 1 - Math.cos(Math.PI / 360));
  }
});

test("the door waits for contact, reverses at a driven key and keeps the tip with it", () => {
  const played = playActs({
    seconds: 3, bodies: [
      placeReacher({ id: "arm", length: 0.6, at: ORIGIN }),
      { id: "door", rig: DOOR, fixed: true, start: { in: { type: "world" }, place: { position: { x: -0.5, y: 0.8, z: 1 }, rotation: STILL }, values: [{ of: "hinge", value: 0 }] } },
    ],
    statements: [AutoMovieMotionContact.drive({
      id: "opens", from: STAGE_START, a: tip, b: onPart("door", "handle"), hold: OPEN, arrives: 1, lasts: 0.2, stance: UNSTATED,
      lead: 0, coordinate: { body: "door", of: "hinge" }, values: [{ value: 0, when: 0 }, { value: 30, when: 0.8 }, { value: 10, when: 0.7 }], pace: { type: "eased" },
    })],
  });
  for (const [name, second] of [["contact", 1], ["value0", 1], ["value1", 1.8], ["value2", 2.5]] as const)
    assertNear(played.second("opens/" + name), second, name, 1e-9);
  for (let index = 0; index <= 64; index++) {
    const second = index / 64;
    assertNear(played.value("door", "hinge", second), 0, "waiting for contact", 0.001);
    const state = played.reader.read({ second, rates: true }).bodies[1];
    assert.ok(state?.type === "present" && state.rates);
    assertNear(state.rates[0]!, 0, "stationary before contact", 0.001);
  }
  for (const [second, angle] of [[1, 0], [1.4, 15], [1.8, 30], [2.15, 20], [2.5, 10]] as const) {
    assertNear(played.value("door", "hinge", second), angle, "driven angle", 0.5);
    for (const side of ["left", "right"] as const) {
      assertNear(distanceOf(played.frame("arm", "tip", second, side).position, played.frame("door", "handle", second, side).position), 0, "handle", 0.001);
      const state = played.reader.read({ second, side, rates: true }).bodies[1];
      assert.ok(state?.type === "present" && state.rates);
      if (second === 1.4) assert.ok(state.rates[0]! > 0);
      else if (second === 2.15) assert.ok(state.rates[0]! < 0);
      else assertNear(state.rates[0]!, 0, "at rest", 0.001);
    }
  }
});

test.each([
  ["literal", 0], ["derived", sum(0.25, -0.25)],
] as const)("a door whose handle the tip already has turns at once, with a %s arrival of zero", (_, arrives) => {
  const handle = reacherTip(0.6, { turn: 0, lift: 40, bend: -80 });
  const act = AutoMovieMotionContact.drive({
    id: "opens", from: STAGE_START, a: tip, b: onPart("door", "handle"), hold: OPEN, arrives, lasts: 0.2, stance: UNSTATED,
    lead: 0, coordinate: { body: "door", of: "hinge" }, values: [{ value: 0, when: 0 }, { value: 20, when: 0.8 }], pace: { type: "eased" },
  });
  const waits = findStatement(act, "way", "group").statements.find((one) => one.type === "lock");
  // Only an arrival that is not known yet has to name the time for which the door waits.
  assert.deepEqual(waits?.while, typeof arrives === "number" ? undefined
    : { type: "not", of: { type: "after", moment: { type: "instant", id: "@Contact/contact" } } });
  const played = playActs({
    seconds: 1.2, statements: [act], bodies: [
      placeReacher({ id: "arm", length: 0.6, at: ORIGIN }),
      // The handle lies 0.7 m from the hinge, where the tip begins.
      { id: "door", rig: DOOR, fixed: true, start: { in: { type: "world" }, place: { position: { ...handle, x: -0.7 }, rotation: STILL }, values: [{ of: "hinge", value: 0 }] } },
    ],
  });
  for (const [name, second] of [["contact", 0], ["value0", 0], ["value1", 0.8], ["end", 1]] as const) assertNear(played.second("opens/" + name), second, name, 1e-9);
  // An eased way has gone half of its length at half of its time, so nothing held it at the begin.
  for (const [second, angle] of [[0, 0], [0.4, 10], [0.8, 20]] as const) {
    assertNear(played.value("door", "hinge", second), angle, `door at ${second}`, 0.5);
    assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("door", "handle", second).position), 0, `handle at ${second}`, 0.001);
  }
});

test.each([
  ["no", undefined], ["a literal", 0], ["a derived", sum(0.25, -0.25)],
] as const)("a tip that is held from the begin on stands aside by a shifted reference, with %s arrival of zero", (_, arrives) => {
  // The tip starts on the line that the hold leaves open, 0.15 m from where the stance wants it.
  const start = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
  const played = playActs({
    seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [AutoMovieMotionContact.hold({
      id: "holds", from: { ...STAGE_START, offset: 0.6 }, a: worldAt(start), b: tip, hold: { ...OPEN, x: { type: "open" } },
      ...(arrives === undefined ? {} : { arrives }), lasts: null,
      stance: {
        ...UNSTATED,
        // Only the direction counts, so its length of 2 changes nothing.
        named: [{ frame: tip, in: worldAt(start), place: { x: 0.05, along: { direction: { ...ORIGIN, x: 2 }, distance: 0.1 } }, spread: { distance: 0.002, angle: 0.5 } }],
      },
    })],
  });
  assertNear(played.second("holds/contact"), 0.6, "contact", 1e-9);
  assert.deepEqual(listMissed(played), []);
  assertNear(played.frame("arm", "tip", 0.6).position.x, 0.15, "aside as it is held", 0.002001);
  for (const second of [0.6, 1, 1.5]) {
    const { y, z } = played.frame("arm", "tip", second).position;
    assertNear(AutoMovieGeometryMath.hypot(y - start.y, z - start.z), 0, `on the line at ${second}`);
  }
});

test.each(["rest", "slide"] as const)("a stance that wants the tip elsewhere leaves the sites of a %s together and is told as missed", (kind) => {
  const from = kind === "rest" ? 0 : -0.1;
  const act = { id: "touches", from: STAGE_START, a: onPart("table", "top"), b: tip, arrives: 1 };
  const stance = {
    ...UNSTATED,
    named: [{ frame: tip, in: onPart("table", "top"), place: { x: from, along: { direction: { ...ORIGIN, x: 1 }, distance: 0.1 } }, spread: { distance: 0.002, angle: 0.5 } }],
  };
  const { played, errors } = drawActs({
    seconds: 2, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [kind === "rest" ? AutoMovieMotionContact.rest({ ...act, hold: OPEN, lasts: null, stance })
      : AutoMovieMotionContact.slide({
        ...act, hold: { ...OPEN, x: { type: "open" }, z: { type: "open" } }, lasts: 1, stance,
        way: { points: [{ place: { ...ORIGIN, x: -0.1 } }, { place: { ...ORIGIN, x: 0.1 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
  });
  // A contact is stronger than a wish, so the wish alone is given up, and that is no error.
  assert.deepEqual(errors, []);
  assert.deepEqual(listMissed(played), ["touches/way/named0"]);
  const middle = { x: 0, y: 0.6, z: 0.65 };
  // An eased way has gone half of its length at half of its time.
  for (const [second, x] of [[1, from], [1.5, 0], [2, -from]] as const)
    assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { ...middle, x }), 0, `touch at ${second}`);
  const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === "touches/way/named0")?.answers ?? [];
  const miss = answers.find(({ part }) => part === "x")?.outcome;
  assert.ok(miss?.type === "nearest" || miss?.type === "impossible", JSON.stringify(answers));
  assertNear(miss.remains.value, 0.1, "it is missed by the shift of the reference", 0.002);
});

test("a hold lets the tip go for its exclusion and has it again afterwards", () => {
  const place = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
  const aside = { ...place, x: 0.15, y: place.y + 0.1 };
  const played = playActs({
    seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [
      AutoMovieMotionContact.hold({
        id: "keeps", from: STAGE_START, a: worldAt(place), b: tip, hold: OPEN, lasts: null, stance: UNSTATED,
        except: [{
          type: "interval", from: { ...STAGE_START, offset: 0.5 }, to: { ...STAGE_START, offset: 1.5 },
          begin: { over: 0, approach: { from: { ...STAGE_START, offset: 1 } } },
        }],
      }),
      AutoMovieMotionReach.bring({ id: "leaves", from: { ...STAGE_START, offset: 0.5 }, end: tip, target: worldAt(aside), arrives: 0.5, stance: UNSTATED }),
    ],
  });
  for (const [second, target, holds] of [[0, place, 1], [0.25, place, 1], [0.5, place, 0], [1, aside, 0], [1.5, place, 1], [2, place, 1]] as const) {
    assertNear(distanceOf(played.frame("arm", "tip", second).position, target), 0, `tip at ${second}`);
    assert.equal(played.reader.read({ second, side: second === 2 ? "left" : "right" }).relations.length, holds, `holds at ${second}`);
  }
});

/** A cord of 0.7 m in two pieces that hangs from the origin. */
const CORD: IAutoMovieStagingBody = {
  id: "rope", fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } },
  rig: {
    type: "rig", id: "rope", materials: [{ id: "hemp", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "anchor", mass: null, solids: [] }],
    loose: [{
      type: "cord", id: "line", material: "hemp", damping: 0.1, closed: false,
      radius: 0.015, density: 0.2, stretch: 200, bend: 0.001, twist: 0.001,
      rest: Float64Array.of(0, 0, 0, 0, -0.35, 0, 0, -0.7, 0), fixed: [{ link: "anchor", points: Uint32Array.of(0) }],
    }],
    sites: [{ id: "tip", surface: { type: "point" }, on: { type: "loose", id: "line", points: [{ index: 2, weight: 1 }] } }],
  },
};
function cordPoint(played: ReturnType<typeof playActs>, second: number, index: number): IAutoMovieVector3 {
  const body = played.reader.read({ second, side: "right" }).bodies[0];
  assert.ok(body?.type === "present" && body.loose[0]);
  const [x, y, z] = body.loose[0].slice(3 * index, 3 * index + 3);
  return { x: x!, y: y!, z: z! };
}

test("a hold along a cord keeps the stated length while its loose tip swings", () => {
  const place = { ...ORIGIN, y: -0.525 };
  const played = playActs({
    seconds: 0.8, gravity: 0, bodies: [CORD],
    statements: [
      AutoMovieMotionContact.hold({
        id: "grips", from: STAGE_START, a: worldAt(place), b: onPart("rope", "tip"), hold: OPEN, cord: { at: 0.525 }, lasts: null, stance: UNSTATED,
      }),
      AutoMovieMotionForce.jolt({ id: "kicks", from: { ...STAGE_START, offset: 0.2 }, at: onPart("rope", "tip"), in: { type: "world" }, impulse: { ...ORIGIN, z: 0.02 } }),
    ],
  });
  for (const second of [0, 0.2, 0.3, 0.5, 0.8]) {
    const [above, end] = [cordPoint(played, second, 1), cordPoint(played, second, 2)];
    // The place lies half way along the second piece.
    assertNear(distanceOf({ x: (above.x + end.x) / 2, y: (above.y + end.y) / 2, z: (above.z + end.z) / 2 }, place), 0, `held length at ${second}`);
  }
  assert.ok(distanceOf(cordPoint(played, 0.3, 2), { ...ORIGIN, y: -0.7 }) > 0.01, "the tip is free");
});

test("a sliding hold reads the moving material point of a cord", () => {
  const place = { ...ORIGIN, y: -0.525 };
  const played = playActs({
    seconds: 1, gravity: 0, bodies: [CORD],
    statements: [AutoMovieMotionContact.hold({
      id: "slides", from: STAGE_START, a: worldAt(place), b: onPart("rope", "tip"), hold: OPEN,
      cord: { at: { keys: [
        { at: STAGE_START, value: 0.525, rate: 0 },
        { at: { ...STAGE_START, offset: 1 }, value: 0.49, rate: 0 },
      ] } },
      lasts: null, stance: UNSTATED,
    })],
  });
  for (const second of [0, 0.25, 0.5, 0.75, 1]) {
    const share = 0.5 - 0.1 * second ** 2 * (3 - 2 * second);
    const above = cordPoint(played, second, 1);
    const tip = cordPoint(played, second, 2);
    for (const axis of ["x", "y", "z"] as const)
      assertNear(above[axis] + share * (tip[axis] - above[axis]), place[axis], `sliding ${axis} at ${second}`, 0.001);
  }
});

test.each([0.2, 0.4])("a hold on a loose tip closes its gap in %d s", (closes) => {
  const target = { x: 0, y: -0.65, z: 0.15 };
  const played = playActs({
    seconds: 1, gravity: 0, bodies: [CORD],
    statements: [AutoMovieMotionContact.hold({
      id: "ties", from: { ...STAGE_START, offset: 0.2 }, a: worldAt(target), b: onPart("rope", "tip"), hold: OPEN, closes, lasts: null, stance: UNSTATED,
    })],
  });
  const gap = distanceOf({ ...ORIGIN, y: -0.7 }, target);
  // It leaves and arrives at rest, so a cubic with zero end speeds gives the open share.
  for (const share of [0, 0.25, 0.5, 0.75, 1])
    assertNear(distanceOf(cordPoint(played, 0.2 + share * closes, 2), target), gap * (1 - share) ** 2 * (1 + 2 * share), `gap after ${share}`, 0.002);
  assertNear(distanceOf(cordPoint(played, 1, 2), target), 0, "stays closed");
});

/** The wheel, resting on the table at the place from which it rolls. */
const ROLLER: IAutoMovieStagingBody = { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } };

test("a wheel whose roll is cut keeps the speed and spin of that moment", () => {
  const played = playActs({
    seconds: 1, bodies: [table, ROLLER],
    statements: [AutoMovieMotionContact.roll({
      id: "rolls", from: STAGE_START, until: { ...STAGE_START, offset: 0.5 }, a: onPart("table", "top"), b: onPart("wheel", "roll"), lasts: 1,
      way: { points: [{ place: { x: 0, y: 0.1, z: -0.1 } }, { place: { x: 0, y: 0.1, z: 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
    })],
  });
  const rates = (second: number, side: "left" | "right") => {
    const sample = played.reader.read({ second, side, rates: true });
    const wheel = sample.bodies[1];
    assert.ok(wheel?.type === "present" && wheel.velocities);
    return { relations: sample.relations.length, velocities: wheel.velocities };
  };
  const [before, after, last] = [rates(0.5, "left"), rates(0.5, "right"), rates(0.9, "left")];
  assert.deepEqual([before.relations, after.relations], [1, 0]);
  const speed = before.velocities[2]!;
  assert.ok(speed > 0.15, `it is cut at ${speed} m/s`);
  assertNear(before.velocities[3]!, speed / 0.1 / AutoMovieGeometryQuaternion.DEG2RAD, "it rolls until then", 0.5);
  // The prescribed way ends while the wheel still has table under it.
  for (const sample of [after, last])
    for (const [axis, rate] of sample.velocities.entries())
      assertNear(rate, before.velocities[axis]!, `coasting rate ${axis}`, axis < 3 ? 0.001 : 0.5);
  const half = played.frame("wheel", null, 0.5).position;
  assertNear(half.z, 0.625, "half of the way at half of its time");
  assertNear(distanceOf(played.frame("wheel", null, 0.9).position, { ...half, z: half.z + 0.4 * speed }), 0, "rolls on along the table");
});

test("a pushed wheel without a prescribed way rolls at the acceleration of its mass and inertia", () => {
  const played = playActs({
    seconds: 1, bodies: [table, ROLLER],
    statements: [
      AutoMovieMotionContact.roll({ id: "rolls", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"), way: null, lasts: null }),
      AutoMovieMotionForce.push({ id: "pushes", from: STAGE_START, at: onPart("wheel"), in: { type: "world" }, force: { ...ORIGIN, z: 0.56 }, lasts: null }),
    ],
  });
  // Without slip a force on the centre moves m + I / r² = 2.8 kg, so it gives 0.2 m/s².
  for (const second of [0.5, 1]) {
    const { position, rotation } = played.frame("wheel", null, second);
    const way = 0.1 * second * second;
    assertNear(distanceOf(position, { x: 0, y: 0.7, z: 0.55 + way }), 0, `place at ${second}`);
    assertNear(AutoMovieGeometryQuaternion.angle(rotation, rotatedBy("x", way / 0.1 / AutoMovieGeometryQuaternion.DEG2RAD)), 0, `turn at ${second}`, 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
    const wheel = played.reader.read({ second, side: "left", rates: true }).bodies[1];
    assert.ok(wheel?.type === "present" && wheel.velocities);
    assertNear(wheel.velocities[2]!, 0.2 * second, `speed at ${second}`, 0.001);
    assertNear(wheel.velocities[3]!, 2 * second / AutoMovieGeometryQuaternion.DEG2RAD, `spin at ${second}`, 0.5);
  }
});

test("a transfer between coasting holders leaves the cargo at their speed", () => {
  const boxAt = (id: string, y: number) => placeBox({
    id, mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, at: { x: 0, y, z: 0 }, velocity: { x: 0.2, y: 0, z: 0 },
  });
  const played = playActs({
    seconds: 2, gravity: 0, bodies: [boxAt("giver", 0.8), boxAt("cargo", 1), boxAt("receiver", 1.2)],
    statements: [AutoMovieMotionContact.handOver({
      id: "passes", from: STAGE_START, arrives: 0.75, overlap: 0.25, lasts: 0.5, stance: UNSTATED,
      giver: { a: onPart("giver", "top"), b: onPart("cargo", "bottom"), hold: OPEN },
      receiver: { a: onPart("receiver", "bottom"), b: onPart("cargo", "top"), hold: OPEN },
      place: null,
    })],
  });
  assertNear(played.second("passes/contact"), 0.75, "contact", 1e-9);
  assertNear(played.second("passes/parts"), 1, "handover", 1e-9);
  for (const second of [0.75, 0.875, 1, 1.5]) for (const side of ["left", "right"] as const) {
    const sample = played.reader.read({ second, side, rates: true });
    const cargo = sample.bodies[1];
    assert.ok(cargo?.type === "present" && cargo.velocities);
    assertNear(distanceOf(played.pose("cargo", sample)(null).position, { x: 0.2 * second, y: 1, z: 0 }), 0, "free coast", 0.001);
    for (const [axis, speed] of cargo.velocities.entries()) assertNear(speed, axis === 0 ? 0.2 : 0, "transfer rate", 0.001);
  }
});
