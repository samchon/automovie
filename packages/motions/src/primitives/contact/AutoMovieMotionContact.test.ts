import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { facing } from "../../internal/statement/facing";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { turnedBy } from "../../internal/statement/turnedBy";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { walkerHips } from "../../internal/test/staging/walkerHips";
import { worldAt } from "../../internal/test/staging/worldAt";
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
  test.each([0.45, 0.6])("a thing lies still, is taken and goes along, with bars of %d m", (length): void => {
    const goal: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.5 };
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length, at: ORIGIN }), table, cube(LIES)],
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

  test.each([20, -15])("a base tells how the body stands where the contact leaves it open, at a turn of %d", (turn): void => {
    // The tip may touch anywhere across the table, 0.65 m ahead and as high as the post.
    const lift: number = (Math.acos(0.65 / Math.cos((turn * Math.PI) / 180)) * 180) / Math.PI;
    const played = playActs({
      seconds: 1.5, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionContact.rest({
        id: "touches", from: STAGE_START, a: onPart("table", "top"), b: tip, hold: { ...OPEN, x: { type: "open" } }, arrives: 1, lasts: null,
        stance: { ...UNSTATED, joints: [{ body: "arm", ramp: 1, pace: { type: "eased" }, keys: [{ before: 0, values: [{ of: "turn", value: turn }, { of: "lift", value: lift }, { of: "bend", value: -2 * lift }] }] }] },
      })],
    });
    for (const second of [1, 1.5]) {
      assertNear(played.value("arm", "turn", second), turn, `turn at ${second}`, 0.1);
      const { y, z } = played.frame("arm", "tip", second).position;
      assertNear(Math.hypot(y - 0.6, z - 0.65), 0, `it touches at ${second}`);
    }
  });

  test("one site rests on another one, face to face", (): void => {
    // Nothing but its weight moves the cube, so it falls for 0.4 s and arrives with the speed of the fall.
    const [falls, gravity] = [0.4, 9.81];
    const played = playActs({
      seconds: 1, gravity, bodies: [table, cube({ x: 0, y: 0.64 + (gravity * falls ** 2) / 2, z: 0.65 })],
      statements: [AutoMovieMotionContact.rest({
        id: "lands", from: STAGE_START, a: onPart("table", "top"), b: onPart("cube", "bottom"), lead: 1, arrives: falls, lasts: null, stance: UNSTATED,
        begin: { over: 0, speed: gravity * falls, speedTolerance: 0.01 },
      })],
    });
    assertNear(played.frame("cube", null, 0.2).position.y, 0.64 + (gravity * (falls ** 2 - 0.2 ** 2)) / 2, "it falls");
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
    assertNear(2 * Math.atan2(rotation.x, rotation.w), 0.15 / 0.1, "turn in radians", 0.01);
  });

  test("an end touches several places in turn and leaves each", (): void => {
    const places: readonly number[] = [-0.1, 0, 0.12];
    const site = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: STILL } });
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionContact.press({
        id: "types", from: STAGE_START, end: tip, hold: OPEN, force: null, clear: 0.03,
        sites: [{ on: site(-0.1), when: 1, lasts: 0.1 }, { on: site(0), when: 0.4, lasts: 0.1 }, { on: site(0.12), when: 0.4, lasts: 0.1 }],
      })],
    });
    places.forEach((x, index): void => {
      const contact: number = 1 + 0.5 * index;
      assertNear(played.second(`types/contact${index}`), contact, `contact ${index}`);
      assertNear(played.second(`types/leave${index}`), contact + 0.1, `leave ${index}`);
      for (const second of [contact, contact + 0.05]) assertNear(distanceOf(played.frame("arm", "tip", second).position, { x, y: 0.6, z: 0.65 }), 0, `place at ${second}`);
    });
    for (const second of [1.3, 1.8]) assert.ok(played.frame("arm", "tip", second).position.y > 0.61, `it is lifted at ${second}`);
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

  test("hold covers load, friction, tolerance, cord, until, and unreachable finding", (): void => {
    const cordRig: IAutoMovieRig = {
      type: "rig", id: "rope",
      materials: [{ id: "hemp", friction: 0.7, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "anchor", mass: null, solids: [] }],
      loose: [{
        type: "cord", id: "line", material: "hemp", damping: 0.2, closed: false,
        radius: 0.01, density: 0.1, stretch: 200, bend: 0.001, twist: 0.001,
        rest: Float64Array.of(0, 0, 0, 0, -0.4, 0, 0, -0.8, 0),
        fixed: [{ link: "anchor", points: Uint32Array.of(0) }],
      }],
      sites: [{
        id: "grip", surface: { type: "point" },
        on: { type: "loose", id: "line", points: [{ index: 1, weight: 1 }] },
      }],
    };
    const dropStart: IAutoMovieVector3 = { x: 0.15, y: 0.72, z: 0.55 };
    const topClear = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: STILL } };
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
          load: { type: "force", normal: 3 }, friction: 0.7, tolerance: { distance: 0.005, angle: 1 },
        }),
      ],
    });
    assertNear(distanceOf(played.frame("arm", "tip", 0.9).position, played.frame("cube", "top", 0.9).position), 0.02, "held with load, friction, tolerance", 0.006);
    assert.ok(played.frame("cube", null, 1.8).position.y < dropStart.y - 0.1, "cube falls after hold is cut by until");

    const roped = playActs({
      seconds: 1.5,
      bodies: [{ id: "rope", rig: cordRig, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 1.1, z: 0.55 }, rotation: STILL } } }],
      statements: [
        AutoMovieMotionContact.hold({
          id: "pullsRope", from: STAGE_START,
          a: worldAt({ x: 0, y: 0.7, z: 0.55 }), b: onPart("rope", "grip"), hold: OPEN,
          cord: { at: { keys: [{ at: STAGE_START, value: 0.4 }, { at: { ...STAGE_START, offset: 1 }, value: 0.6 }] } },
          lasts: 1.2, stance: UNSTATED,
        }),
      ],
    });
    assertNear(roped.second("pullsRope/end"), 1.2, "cord hold runs to finite lasts");

    const missed = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
      statements: [AutoMovieMotionContact.hold({
        id: "tooFar", from: STAGE_START, a: tip, b: worldAt({ x: 0, y: 0.5, z: 3 }), hold: OPEN, arrives: 0.8, lasts: null, stance: UNSTATED,
      })],
    });
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "unreachable hold must report a finding");
  });

  test("rest covers load, friction, tolerance, and unreachable finding", (): void => {
    const played = playActs({
      seconds: 1.5, bodies: [table, placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionContact.rest({
        id: "touches", from: STAGE_START, a: onPart("table", "top"), b: tip, hold: OPEN, arrives: 0.8, lasts: null, stance: UNSTATED,
        load: { type: "share", share: 1 }, friction: 0.6, tolerance: { distance: 0.005, angle: 1 },
      })],
    });
    assertNear(distanceOf(played.frame("arm", "tip", 1).position, { x: 0, y: 0.6, z: 0.65 }), 0, "rest met within tolerance", 0.006);

    const missed = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
      statements: [AutoMovieMotionContact.rest({
        id: "tooFar", from: STAGE_START, a: worldAt({ x: 0, y: 0.6, z: 3 }), b: tip, hold: OPEN, arrives: 0.8, lasts: null, stance: UNSTATED,
      })],
    });
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "unreachable rest must report a finding");
  });

  test("bear covers root/named/joints pose, balance loss, quadruped, machine, and unreachable finding", (): void => {
    const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const hips = walkerHips(4);
    const [first, ...rest] = hips.map((hip, leg) => ({
      a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: STILL } },
      b: onPart("walker", `foot${leg}`),
    }));
    assert.ok(first);
    const start = [6, 2.5, -40] as const;
    // The boom comes from its start within 4.5 s, below its 16 degrees per second and 8 per second squared.
    const quad = playActs({
      seconds: 6, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 }), placeExcavator({ id: "machine", at: { x: 3, y: 0, z: 0 }, start })],
      statements: [
        AutoMovieMotionContact.bear({
          id: "stands", from: STAGE_START, lasts: { type: "instant", id: "crouches/contact" }, balanced: [],
          ends: [first, ...rest], pose: UNSTATED,
        }),
        AutoMovieMotionContact.bear({
          id: "crouches", from: STAGE_START, arrives: 5, lasts: null, balanced: [],
          ends: [first, ...rest],
          pose: {
            root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.44, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 } },
            named: [{ frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.44, z: 0 }, spread: { distance: 0.01, angle: 1 } }],
            joints: [{ body: "machine", ramp: 4.5, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "boom", value: 30 }] }] }],
            free: [],
          },
        }),
        AutoMovieMotionContact.bear({
          id: "machineRest", from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
          ends: [{ a: worldAt({ x: 3, y: 0, z: 0 }), b: underside("machine") }],
        }),
      ],
    });
    const arrival: number = quad.second("crouches/contact");
    const heights = [0, 2.5, 5, 5.3, arrival, 6].map((second) => ({
      second,
      boom: quad.value("machine", "boom", second),
      y: quad.frame("walker", null, second).position.y,
      feet: hips.map((hip, i) => distanceOf(quad.frame("walker", `foot${i}`, second).position, { ...hip, y: 0 })),
    }));
    assertNear(quad.frame("walker", null, 5.3).position.y, 0.44, `quadruped root pose ${JSON.stringify({ arrival, heights })}`, 0.015);
    assertNear(quad.frame("walker", null, arrival).position.y, 0.44, "root on arrival", 0.01);
    assertNear(quad.frame("walker", null, 5).position.y, 0.44, "root at the preferred second", 0.01);
    for (const { second, feet } of heights)
      for (const gap of feet) assertNear(gap, 0, `bearing foot at ${second}`);
    assert.ok(Math.abs(heights[0]!.boom - 30) > 20, `it begins at ${heights[0]!.boom} degrees`);
    assertNear(quad.value("machine", "boom", 5.1), 30, "machine joints pose", 1);

    // Unbalanced quadruped leaning far past its base reports a support finding when balanced is required.
    const unbalanced = drawActs({
      seconds: 1.5, bodies: [ground, placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 })],
      statements: [AutoMovieMotionContact.bear({
        id: "tips", from: STAGE_START, arrives: 0.6, lasts: null, balanced: ["walker"],
        ends: [first, ...rest],
        pose: { ...UNSTATED, root: { frame: onPart("walker"), in: { type: "world" }, place: { x: 0, y: 0.45, z: 2.5 }, facing: 0, spread: { distance: 0.01, angle: 1 } } },
      })],
    });
    assert.ok(unbalanced.errors.length > 0 || unbalanced.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "lost balance or unreachable bear must report a finding");
  });

  test.each(["root", "named", "both"])("an independent four-foot support reaches its %s target without a driven hinge", (kind): void => {
    const ground = placeBox({ id: "base", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const feet = walkerHips(4);
    const [first, ...rest] = feet.map((hip, leg) => ({
      a: { type: "offset" as const, from: onPart("base", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: STILL } },
      b: onPart("carrier", `foot${leg}`),
    }));
    assert.ok(first);
    const target = {
      frame: onPart("carrier"), in: { type: "world" as const }, place: { x: 0, y: 0.44, z: 0 }, spread: { distance: 0.01, angle: 1 },
    };
    const played = playActs({
      seconds: 1.5, bodies: [placeWalker({ id: "carrier", legs: 4, height: 0.52, speed: 0 }), ground],
      statements: [
        AutoMovieMotionContact.bear({
          id: "rests", from: STAGE_START, lasts: { type: "instant", id: "lowers/contact" }, balanced: [],
          ends: [first, ...rest], pose: UNSTATED,
        }),
        AutoMovieMotionContact.bear({
          id: "lowers", from: STAGE_START, arrives: 0.5, lasts: null, balanced: [],
          ends: [first, ...rest],
          pose: { ...UNSTATED, root: kind === "named" ? null : { ...target, facing: 0 }, named: kind === "root" ? [] : [target] },
        }),
      ],
    });
    const arrival: number = played.second("lowers/contact");
    const heights = [0, 0.5, arrival, 0.8, 1.5].map((second) => ({
      second,
      y: played.frame("carrier", null, second).position.y,
      feet: feet.map((hip, i) => distanceOf(played.frame("carrier", `foot${i}`, second).position, { ...hip, y: 0 })),
    }));
    assertNear(played.frame("carrier", null, arrival).position.y, 0.44, JSON.stringify({ kind, arrival, heights }), 0.01);
    assertNear(played.frame("carrier", null, 0.8).position.y, 0.44, JSON.stringify({ kind, arrival, heights }), 0.015);
    for (const { second, feet: errors } of heights)
      for (const error of errors) assertNear(error, 0, `bearing foot at ${second}`);
  });

  test.each([0, 0.1, 21])("a fixed ramp of a %s degree hinge change does not take extra time from a contact", (change): void => {
    const machine = placeExcavator({ id: "crane", at: ORIGIN, start: [6, 2.5, -40] });
    const before = machine.start?.values?.find(({ of }) => of === "boom")?.value;
    assert.ok(typeof before === "number");
    const { played, errors } = drawActs({
      seconds: 1.5, bodies: [machine],
      statements: [
        AutoMovieMotionContact.bear({
          id: "rests", from: STAGE_START, lasts: { type: "instant", id: "holds/contact" },
          ends: [{ a: worldAt(ORIGIN), b: underside("crane") }], balanced: [], pose: UNSTATED,
        }),
        AutoMovieMotionContact.bear({
          id: "holds", from: STAGE_START, arrives: 0.5, lasts: null,
          ends: [{ a: worldAt(ORIGIN), b: underside("crane") }], balanced: [],
          pose: {
            ...UNSTATED,
            joints: [{ body: "crane", ramp: 0.4, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "boom", value: before - change }] }] }],
          },
        }),
      ],
    });
    const arrival: number = played.second("holds/contact");
    const boom = [0, 0.2, 0.4, 0.5, arrival].map((second) => played.value("crane", "boom", second));
    const limits = played.report.limits.filter(({ limit }) => limit.body === "crane" && limit.part.includes("boom"));
    const evidence: string = JSON.stringify({ change, arrival, boom, limits, rounds: played.report.rounds });
    // Even at its greatest speed the hinge cannot cover more than 6.4 degrees in the fixed 0.4 s.
    const isTooFar: boolean = change > 16 * 0.4;
    assert.deepEqual(errors.filter(({ kind }) => kind !== "missed"), [], evidence);
    assert.equal(errors.length > 0, isTooFar, JSON.stringify(errors));
    for (const { reason } of errors) assert.match(reason, /^The limit `\w+` of [^ ]*boom/, evidence);
    assertNear(boom[0]!, before, evidence, 0.5);
    assertNear(boom[2]!, before - change, evidence, 0.5);
    assertNear(boom[4]!, before - change, evidence, 0.5);
    if (isTooFar) assert.ok(limits.some(({ answer }) => answer.outcome.type !== "met"), evidence);
    assertNear(arrival, 0.5, evidence);
  });

  test("handOver covers giver null, place null, finite lasts, zero overlap, until, and unreachable receiver finding", (): void => {
    const topClear = { type: "offset" as const, from: onPart("cube", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: STILL } };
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
          id: "gives", from: { type: "instant", id: "takes/contact", offset: 0.2 }, arrives: 0.6, overlap: 0, lasts: 0.5, stance: UNSTATED,
          giver: null,
          receiver: { a: onPart("other", "tip"), b: topRearClear, hold: OPEN },
          place: null,
        }),
      ],
    });
    assertNear(played.second("gives/contact"), 1.4, "contact");
    assertNear(played.second("gives/parts"), 1.4, "zero overlap makes parts equal contact");
    assertNear(played.second("gives/end"), 1.9, "finite lasts ends at parts + 0.5");
    assertNear(distanceOf(played.frame("other", "tip", 1.6).position, { ...played.frame("cube", "top", 1.6).position, y: played.frame("cube", "top", 1.6).position.y + 0.02, z: played.frame("cube", "top", 1.6).position.z + 0.03 }), 0, "receiver holds during finite lasts");

    const dropStart: IAutoMovieVector3 = { x: 0, y: 0.72, z: 0.6 };
    const cut = playActs({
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
    assert.ok(cut.frame("cube", null, 2.2).position.y < dropStart.y - 0.1, "cube drops after handOver is cut by until");

    const missed = drawActs({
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
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "out-of-reach receiver must report a finding");
  });

  test("slide covers way.round, non-free attitude, tolerance, and stance bearings", (): void => {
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
    assertNear(distanceOf(rounded.frame("puck", "bottom", 0).position, { x: -0.1, y: 0.6, z: 0.65 }), 0, "start of rounded slide", 0.006);
    assertNear(distanceOf(rounded.frame("puck", "bottom", 1.2).position, { x: 0.2, y: 0.6, z: 0.6 }), 0, "end of rounded slide", 0.006);
    for (const second of [0.3, 0.6, 0.9]) assertNear(rounded.frame("puck", "bottom", second).position.y, 0.6, `stays on surface at ${second}`, 0.006);

    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionContact.slide({
        id: "wipes", from: STAGE_START, a: onPart("table", "top"), b: tip, arrives: 0.8, lasts: 1.2,
        tolerance: { distance: 0.005, angle: 2 },
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        way: {
          points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0.05, y: 0, z: 0.05 } }, { place: { x: 0.2, y: 0, z: -0.05 } }],
          round: 0.03,
          attitude: { type: "free" },
          pace: { type: "eased" },
        },
      })],
    });
    assertNear(distanceOf(played.frame("arm", "tip", 0.8).position, { x: -0.1, y: 0.6, z: 0.65 }), 0, "start of arm rounded slide", 0.006);
    assertNear(distanceOf(played.frame("arm", "tip", 2).position, { x: 0.2, y: 0.6, z: 0.6 }), 0, "end of arm rounded slide", 0.006);
  });

  test("roll covers finite lasts, slipping hold, friction, and impossible roll finding", (): void => {
    const slipping = playActs({
      seconds: 1.5, bodies: [table, { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "slips", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"),
        hold: { x: { type: "open" }, z: { type: "open" } }, friction: 0.2, lasts: 1,
        way: { points: [{ place: { x: 0, y: 0.1, z: -0.1 } }, { place: { x: 0, y: 0.1, z: 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    assertNear(slipping.second("slips/end"), 1, "finite lasts");
    assertNear(slipping.frame("wheel", null, 1).position.z, 0.7, "translated along way");
    assert.ok(Math.abs(2 * Math.atan2(slipping.frame("wheel", null, 1).rotation.x, slipping.frame("wheel", null, 1).rotation.w)) < 1.5 - 0.1, "open z hold allows slipping without full rolling turn");

    const impossible = drawActs({
      seconds: 1, bodies: [table, { id: "wheel", rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "liftsOff", from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"), lasts: 1,
        way: { points: [{ place: { x: 0, y: 0.1, z: -0.1 } }, { place: { x: 0, y: 1.2, z: 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
    });
    assert.ok(impossible.errors.length > 0 || impossible.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "impossible roll off surface must report a finding");
  });

  test("press covers stated force, absent hold, beat timing, hand with digits, and unreachable finding", (): void => {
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
          id: "indexPress", from: STAGE_START, end: onPart("hand", "indexTip"), force: 4, clear: 0.02,
          sites: [{ on: keySite(-0.02), when: { ...STAGE_START, offset: 0.5 }, lasts: 0.2 }],
        }),
        AutoMovieMotionContact.press({
          id: "middlePress", from: STAGE_START, end: onPart("hand", "middleTip"), hold: OPEN, force: null, clear: 0.02,
          sites: [{ on: keySite(0.02), when: { ...STAGE_START, offset: 0.6 }, lasts: 0.2 }],
        }),
      ],
    });
    assertNear(played.second("indexPress/contact0"), 0.5, "beat timing");
    assertNear(distanceOf(played.frame("hand", "indexTip", 0.6).position, { x: -0.02, y: 0.6, z: 0.65 }), 0, "index digit pressed");
    assertNear(distanceOf(played.frame("hand", "middleTip", 0.7).position, { x: 0.02, y: 0.6, z: 0.65 }), 0, "middle digit pressed overlapping");

    const missed = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
      statements: [AutoMovieMotionContact.press({
        id: "tooFar", from: STAGE_START, end: tip, hold: OPEN, force: null, clear: 0.02,
        sites: [{ on: worldAt({ x: 0, y: 0.6, z: 3 }), when: 0.5, lasts: 0.1 }],
      })],
    });
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "unreachable press site must report a finding");
  });

  test("drive covers slider, axis joint, even pace, absent arrives, null lasts, and unreachable value finding", (): void => {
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
    assertNear(played.second("pulls/contact"), 0.4, "absent arrives contacts at begin");
    assertNear(played.value("drawer", "slide", 1.2, "pull"), 0.2, "slider axis reached 0.2 m", 0.005);
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, played.frame("drawer", "knob", 1.8).position), 0, "null lasts keeps hold to staging end");

    const missed = drawActs({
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
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "unfollowable drive value must report a finding");
  });
});
