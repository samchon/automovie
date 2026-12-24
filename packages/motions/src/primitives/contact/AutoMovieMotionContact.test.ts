import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/test/staging/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const tip = onPart("arm", "tip");
const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
const cube = (at: IAutoMovieVector3): IAutoMovieStagingBody => placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at });
const LIES: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
const lies = (until: string) => AutoMovieMotionContact.hold({
  id: "lies", location, from: STAGE_START, a: onPart("cube", "bottom"),
  b: { type: "offset", from: onPart("table", "top"), by: { position: { x: LIES.x, y: 0, z: LIES.z - 0.65 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
  lead: 0, lasts: { type: "instant", id: until }, stance: UNSTATED,
});

/** A wheel of 10 cm radius whose tread rolls about its X axis. */
const WHEEL: IAutoMovieRig = {
  type: "rig", id: "wheel", location, materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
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
  type: "rig", id: "door", location,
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
        AutoMovieMotionContact.hold({ id: "takes", location, from: STAGE_START, a: tip, b: onPart("cube", "top"), hold: OPEN, lead: 1, arrives: 1, lasts: null, stance: UNSTATED }),
        AutoMovieMotionReach.bring({ id: "lifts", location, from: { type: "instant", id: "takes/contact" }, end: onPart("cube", "top"), target: worldAt(goal), arrives: 1.2, stance: UNSTATED }),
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
        id: "touches", location, from: STAGE_START, a: onPart("table", "top"), b: tip, hold: { ...OPEN, x: { type: "open" } }, arrives: 1, lasts: null,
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
        id: "lands", location, from: STAGE_START, a: onPart("table", "top"), b: onPart("cube", "bottom"), lead: 1, arrives: falls, lasts: null, stance: UNSTATED,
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
          id: "takes", location, from: STAGE_START, a: tip, b: onPart("cube", "top"), hold: OPEN, lead: 1, arrives: 0.8, lasts: { type: "instant", id: "gives/begin" }, stance: UNSTATED,
        }),
        AutoMovieMotionContact.handOver({
          // The first hold needs a time of its own before the act that takes it over begins.
          id: "gives", location, from: { type: "instant", id: "takes/contact", offset: 0.2 }, arrives: 0.8, overlap: 0.2, lasts: null, stance: UNSTATED,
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
        id: "wipes", location, from: STAGE_START, a: onPart("table", "top"), b: tip, arrives: 1, lasts: 1, stance: UNSTATED,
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
      seconds: 1, bodies: [table, { id: "wheel", location, rig: WHEEL, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.7, z: 0.55 }, rotation: STILL } } }],
      statements: [AutoMovieMotionContact.roll({
        id: "rolls", location, from: STAGE_START, a: onPart("table", "top"), b: onPart("wheel", "roll"), lasts: null,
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
        id: "types", location, from: STAGE_START, end: tip, hold: OPEN, force: null, clear: 0.03,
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
        { id: "door", location, rig: DOOR, fixed: true, start: { in: { type: "world" }, place: { position: { x: -0.5, y: 0.8, z: 1 }, rotation: STILL }, values: [{ of: "hinge", value: 0 }] } },
      ],
      statements: [AutoMovieMotionContact.drive({
        id: "opens", location, from: STAGE_START, a: tip, b: onPart("door", "handle"), hold: OPEN, arrives: 1, lasts: 0.2, stance: UNSTATED,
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
        id: "stands", location, from: STAGE_START, lasts: null, balanced: ["cube"], pose: UNSTATED,
        ends: [{ a: { type: "offset", from: onPart("table", "top"), by: { position: { x: LIES.x, y: 0, z: LIES.z - 0.65 }, rotation: STILL } }, b: onPart("cube", "bottom") }],
      })],
    });
    for (const second of [0, 1, 2]) assertNear(distanceOf(played.frame("cube", null, second).position, LIES), 0, `at ${second}`);
  });
});
