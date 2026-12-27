import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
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
  test("each tread ends with its own act, even if the last mark or a named instant sets the end", () => {
    const rolls = { on: onPart("ground", "top"), treads: [onPart("cart", "roll"), onPart("trailer", "roll")] };
    const start = { id: "trip", from: STAGE_START, until: at("stop") };
    const frame = onPart("cart");
    const leader = onPart("leader");
    const members: AutoMovieMotionTravel.IFollow["members"] = [{ frame, later: 0, aside: { x: 0 }, rolls }];
    for (const lasts of [null, 1.5, at("signal")]) {
      const travel = AutoMovieMotionTravel.go({
        ...start, frame, body: "cart", marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "keyed",
        rolls, lasts: typeof lasts === "number" ? lasts : null,
      });
      const follow = AutoMovieMotionTravel.follow({ ...start, leader, members, lasts });
      const tow = AutoMovieMotionTravel.tow({ ...start, by: leader, at: frame, rolls, lasts });
      for (const group of [travel, follow, tow]) {
        assert.deepEqual(findStatement(group, "way", "group").until, at("stop"));
        for (const index of [0, 1]) {
          const path = `way/rolls0-${index}`;
          const relation = findStatement(group, path + "/way/rolls", "relation");
          assert.ok(relation.during.type === "interval");
          if (group !== travel && lasts === null) assert.equal(relation.during.to, null);
          else {
            assert.deepEqual(relation.during.to, at("@Contact/end"));
            const end = findStatement(group, path + "/end", "instant");
            assert.deepEqual(end.bounds?.[1], { after: at("@Travel/end"), least: 0, most: 0 });
          }
        }
      }
    }
  });

  test.each([
    { lasts: 0.5, cancel: 0.75 },
    { lasts: 0.75, cancel: 0.5 },
    { lasts: null, cancel: 0.5 },
  ])("a rolling tow releases the cart for a lift (lasts $lasts, cancellation $cancel)", ({ lasts, cancel }) => {
    const cart = onPart("cart");
    const played = playActs({
      gravity: 0, seconds: 1.5,
      bodies: [GROUND, { id: "cart", rig: CART, start: {
        in: { type: "world" }, place: { position: { x: 0, y: 0.1, z: 0 }, rotation: STILL },
      } }],
      statements: [
        AutoMovieMotionTravel.tow({
          id: "tow", from: STAGE_START, lasts: lasts === null ? null : at("start", lasts), until: at("start", cancel),
          by: worldAt({ x: 0, y: 0.1, z: 0 }), at: cart,
          rolls: { on: onPart("ground", "top"), treads: [onPart("cart", "roll")] },
        }),
        AutoMovieMotionContact.hold({
          id: "lift", from: at("start", 0.5), arrives: at("start", 1), lasts: null,
          a: worldAt({ x: 0, y: 0.4, z: 0 }), b: cart, stance: UNSTATED,
        }),
      ],
    });
    const tread = played.motion.relations.findIndex(({ statement }) => statement.path.at(-1) === "rolls");
    assert.ok(tread >= 0);
    assertNear(played.motion.relations[tread]!.interval.end, 0.5, "first of end and cancellation", 1e-9);
    assert.ok(played.reader.read({ second: 0.5, side: "left" }).relations.includes(tread));
    assert.ok(!played.reader.read({ second: 0.5, side: "right" }).relations.includes(tread));
    assertNear(played.frame("cart", null, 1.25).position.y, 0.4, "lifted after the tow");
  });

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
    assertNear(played.second("follows/way/rolls1-0/end"), played.second("follows/end"), "rolling ends with following");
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
