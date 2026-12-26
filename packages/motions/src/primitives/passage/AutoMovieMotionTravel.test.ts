import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionTravel } from "./AutoMovieMotionTravel";

useStageCompiler();

const STILL = { x: 0, y: 0, z: 0, w: 1 };

/** A travelling body with a spinning rotor, a keyed flap, and two beating wings. */
const CRAFT: IAutoMovieRig = {
  type: "rig", id: "craft",
  links: [
    { id: "hull", mass: { mass: 2, centre: ORIGIN, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: ORIGIN }, solids: [] },
    ...["rotor", "flap", "wingA", "wingB"].map((id) => ({
      id, mass: { mass: 0.1, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN }, solids: [],
    })),
  ],
  joints: [
    {
      id: "rotor", parent: "hull", child: "rotor", frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "spin", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -720, most: 720 }, rest: 0 }] },
    },
    {
      id: "flap", parent: "hull", child: "flap", frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -60, most: 60 }, rest: 0 }] },
    },
    ...["wingA", "wingB"].map((id) => ({
      id, parent: "hull", child: id, frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes" as const, axes: [{ id: "beat", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: -60, most: 60 }, rest: 0 }] },
    })),
  ],
};

/** A wheeled cart: a chassis carrying a 10 cm wheel whose tread rolls about its X axis. */
const CART: IAutoMovieRig = {
  type: "rig", id: "cart",
  materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "chassis", mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] },
    {
      id: "rim", mass: { mass: 2, centre: ORIGIN, moments: { x: 0.008, y: 0.008, z: 0.008 }, products: ORIGIN },
      solids: [{ kind: "sphere", id: "tread", material: "rubber", radius: 0.1, transform: { position: ORIGIN, rotation: STILL } }],
    },
  ],
  joints: [{
    id: "axle", parent: "chassis", child: "rim", frame: { position: ORIGIN, rotation: STILL },
    motion: { type: "axes", axes: [{ id: "spin", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -720, most: 720 }, rest: 0 }] },
  }],
  sites: [{
    id: "roll", material: "rubber", rolls: { x: 1, y: 0, z: 0 }, surface: { type: "solid", solid: "tread" },
    on: { type: "link", id: "rim", frame: { position: ORIGIN, rotation: STILL } },
  }],
};

const GROUND = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

describe("Bodies that travel, follow and are towed", (): void => {
  test("go moves along marks with tolerance, lasts: null, turns, keyed joints, beating waves, and reports an impossible way", (): void => {
    const played = playActs({
      seconds: 2.2,
      gravity: 0,
      bodies: [{ id: "craft", rig: CRAFT, start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: STILL } } }],
      statements: [AutoMovieMotionTravel.go({
        id: "flies", from: STAGE_START, body: "craft", frame: onPart("craft"),
        marks: [{ at: 0 }, { at: 1, z: 1 }, { at: 2, z: 2 }],
        faces: "along",
        tolerance: { distance: 0.01, angle: 1 },
        turns: [{ joint: { of: "rotor" }, rate: 90, ramp: 0.5 }],
        keys: [{ joint: { of: "flap" }, pace: { type: "eased" }, values: [[0, 0], [1, 30], [2, 0]] }],
        beats: [{ joints: [{ of: "wingA", size: 20 }, { of: "wingB", size: 20 }], period: 0.4, trails: 0.1, ahead: 0.25, ramp: 0.1, from: 0.2, to: 1.8 }],
        lasts: null,
      })],
    });
    assertNear(played.second("flies/end"), 2, "lasts: null ends at last mark");
    assertNear(distanceOf(played.frame("craft", null, 2).position, { x: 0, y: 1, z: 2 }), 0, "arrives at final mark", 0.011);
    // Half of each ramp is lost on 2 s at 90 degrees per second, and at full speed there is none to lose.
    assertNear(played.value("craft", "rotor", 2), 135, "rotor turned and came to rest", 1.5);
    assertNear(played.value("craft", "rotor", 1.4) - played.value("craft", "rotor", 0.6), 72, "rotor at its rate", 1.5);
    assertNear(played.value("craft", "rotor", 2.2), 135, "rotor stays at rest", 1.5);
    assertNear(played.value("craft", "flap", 1), 30, "keyed flap reached peak", 1);
    // With trails = 0.1 s (quarter period of 0.4 s) and ahead = 0.25, wingA and wingB are shifted in phase inside [0.2, 1.8].
    assert.ok(Math.abs(played.value("craft", "wingA", 0.5) - played.value("craft", "wingB", 0.5)) > 5, "trails offsets wing beats");
    assertNear(played.value("craft", "wingA", 0.1), 0, "before beat from", 0.5);
    assertNear(played.value("craft", "wingA", 1.9), 0, "after beat to", 0.5);

    const impossible = drawActs({
      seconds: 1.5,
      gravity: 0,
      bodies: [{ id: "pinnedCraft", rig: CRAFT, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } }],
      statements: [
        AutoMovieMotionContact.hold({
          id: "pinned", from: STAGE_START, a: worldAt(ORIGIN), b: onPart("pinnedCraft"), lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionTravel.go({
          id: "stuck", from: STAGE_START, body: "pinnedCraft", frame: onPart("pinnedCraft"),
          marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "keyed", lasts: null,
        }),
      ],
    });
    assert.ok(impossible.errors.length > 0 || impossible.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "impossible travel way must report a finding");
  });

  test("follow supports finite lasts, later: 0, bounded hold, rolling members, a second body kind, and reports an impossible follower", (): void => {
    const played = playActs({
      seconds: 2.2,
      gravity: 0,
      bodies: [
        GROUND,
        placeBox({ id: "leader", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0 } }),
        placeBox({ id: "wingman", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0.5, y: 0.1, z: 0 } }),
        { id: "cart", rig: CART, start: { in: { type: "world" }, place: { position: { x: -0.5, y: 0.1, z: 0 }, rotation: STILL } } },
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "leads", from: STAGE_START, body: "leader", frame: onPart("leader"), marks: [{ at: 0 }, { at: 2, z: 0.6 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.follow({
          id: "follows", from: STAGE_START, leader: onPart("leader"), lasts: 1.5,
          members: [
            { frame: onPart("wingman"), later: 0, aside: { x: 0.5 }, hold: { x: bounded(0.05), y: bounded(0.05), z: bounded(0.05) } },
            { frame: onPart("cart"), later: 0, aside: { x: -0.5 }, rolls: { on: onPart("ground", "top"), treads: [onPart("cart", "roll")] } },
          ],
        }),
      ],
    });
    assertNear(played.second("follows/end"), 1.5, "finite lasts end");
    assertNear(played.frame("wingman", null, 1.2).position.z, played.frame("leader", null, 1.2).position.z, "later: 0 tracks leader", 0.06);
    assertNear(played.frame("cart", null, 1.2).position.z, played.frame("leader", null, 1.2).position.z, "rolling cart tracks leader", 0.01);
    assert.ok(Math.abs(played.value("cart", "axle", 1.2)) > 100, "rolling wheel axle turned along ground");

    const stuck = drawActs({
      seconds: 1.5,
      gravity: 0,
      bodies: [
        placeBox({ id: "leader", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: ORIGIN }),
        placeBox({ id: "pinned", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0.5, y: 0, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "leads", from: STAGE_START, body: "leader", frame: onPart("leader"), marks: [{ at: 0 }, { at: 1, z: 0.5 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.follow({
          id: "cant", from: STAGE_START, leader: onPart("leader"), lasts: 1,
          members: [{ frame: onPart("pinned"), later: 0, aside: { x: 0.5 } }],
        }),
      ],
    });
    assert.ok(stuck.errors.length > 0 || stuck.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "fixed follower must report a finding");
  });

  test("tow supports finite lasts, authored hold, a sledge without rolls, and reports a hitch it cannot keep", (): void => {
    const played = playActs({
      seconds: 2,
      gravity: 0,
      bodies: [
        placeBox({ id: "tractor", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0.5 } }),
        placeBox({ id: "sledge", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "pulls", from: STAGE_START, body: "tractor", frame: onPart("tractor"), marks: [{ at: 0 }, { at: 1.5, z: 0.6 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.tow({
          id: "tows", from: STAGE_START,
          by: { type: "offset", from: onPart("tractor"), by: { position: { x: 0, y: 0, z: -0.5 }, rotation: STILL } },
          at: onPart("sledge"),
          hold: { turnY: { type: "open" } },
          lasts: 1.2,
        }),
      ],
    });
    assertNear(played.second("tows/end"), 1.2, "finite lasts");
    assertNear(played.frame("sledge", null, 1.2).position.z, played.frame("tractor", null, 1.2).position.z - 0.5, "sledge follows hitch without rolls", 0.005);

    const impossible = drawActs({
      seconds: 1.2,
      gravity: 0,
      bodies: [
        placeBox({ id: "tractor", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 0, y: 0.1, z: 0.5 } }),
        placeBox({ id: "anchored", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0, y: 0.1, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionTravel.go({ id: "pulls", from: STAGE_START, body: "tractor", frame: onPart("tractor"), marks: [{ at: 0 }, { at: 1, z: 0.5 }], faces: "keyed", lasts: null }),
        AutoMovieMotionTravel.tow({
          id: "breaks", from: STAGE_START,
          by: { type: "offset", from: onPart("tractor"), by: { position: { x: 0, y: 0, z: -0.5 }, rotation: STILL } },
          at: onPart("anchored"),
          lasts: 1,
        }),
      ],
    });
    assert.ok(impossible.errors.length > 0 || impossible.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "unmovable towed body must report a finding");
  });
});
