import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { assertTipAim } from "../../../internal/test/staging/assertTipAim";
import { deliveryStand } from "../../../internal/test/staging/deliveryStand";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionStriking } from "./AutoMovieMotionStriking";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const ASIDE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const SMALL: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const TARGET: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
const UP: IAutoMovieVector3 = { x: 1, y: 0.95, z: 0.5 };
const START: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const BODIES = [
  placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "other", length: 0.5, at: ASIDE }),
  placeBox({ id: "pad", half: SMALL, mass: null, at: { x: 5, y: 1, z: 5 } }),
];
const BLOW = {
  id: "hits", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(TARGET), speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
  windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } }, between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } },
  law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.3, grips: [], holds: null, goes: null, raises: [], returns: [],
  bearings: [], balanced: [], root: null, named: [], free: [],
} as const;

describe("Bodies that fight", (): void => {
  test("the same blow turns a swivel head either way only when held at that angle", () => {
    // The centre follows the two slides. Turning the head leaves that centre
    // in place, so only a hold can choose its angle at contact.
    const box = placeBox({ id: "head", half: SMALL, mass: 1, at: START });
    assert.ok(box.rig.type === "rig");
    const head: IAutoMovieStagingBody = {
      ...box, fixed: true,
      rig: {
        ...box.rig,
        links: [{ id: "stand", mass: null, solids: [] }, ...box.rig.links],
        joints: [{
          id: "drive", parent: "stand", child: "box", frame: { position: ORIGIN, rotation: LEVEL },
          motion: { type: "axes", axes: [
            { id: "lift", motion: "slide", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: null },
            { id: "reach", motion: "slide", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: null },
            { id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -90, most: 90 } },
          ] },
        }],
      },
    };
    for (const yaw of [undefined, -25, 25]) {
      const played = playActs({
        seconds: 1.8, gravity: 0, bodies: [head, BODIES[2]!],
        statements: [AutoMovieMotionStriking.blow({
          ...BLOW, end: onPart("head", "middle"), speed: null,
          between: { a: { bodies: ["head"] }, b: BLOW.between.b },
          ...(yaw === undefined ? {} : { hold: { turnY: { type: "held", value: yaw } } }),
        })],
      });
      const { position, rotation } = played.frame("head", "middle", played.second("hits/contact"));
      assertNear(distanceOf(position, TARGET), 0, "same point of contact");
      const half = (yaw ?? 0) * Math.PI / 360;
      const cosine = rotation.y * AutoMovieGeometryMath.sin(half) + rotation.w * AutoMovieGeometryMath.cos(half);
      const error = 2 * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(cosine))) * 180 / Math.PI;
      assertNear(error, 0, "held orientation " + (yaw ?? "free"), 0.5);
    }
  });

  test("a balanced blow follows its approach and holds the tip in the plane of the post", () => {
    const [early, late] = [0.35, 0.65].map((peak) => {
      const stand = deliveryStand("hits/hits", "hits/contact");
      const played = playActs({
        seconds: 1.8, bodies: [...stand.bodies, BODIES[2]!],
        statements: [AutoMovieMotionStriking.blow({
          ...BLOW, ...stand.stance, speed: null,
          hold: { turnY: { type: "held", value: 0 } }, approach: { pace: { type: "eased", peak } },
        })],
      });
      stand.check(played);
      assertNear(played.value("arm", "turn", 1), 0, "in plane", 0.5);
      assertNear(distanceOf(played.frame("arm", "tip", 1).position, TARGET), 0, "contact");
      return played.frame("arm", "tip", 0.8).position.z;
    });
    assert.ok(early! > late! + 0.01, "the earlier peak gets further halfway through delivery");
  });

  test.each([false, true])("a blow meets its target with its speed while another end is held up, and comes back, bearing %s", (bearing): void => {
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [AutoMovieMotionStriking.blow({
        ...BLOW, bearings: bearing ? [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] : [], raises: [{ end: onPart("other", "tip"), target: worldAt(UP), arrives: 0.5, stance: UNSTATED }],
        returns: [{ end: onPart("arm", "tip"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    if (bearing) assertRootBearing(played, "hits/hits", "arm", 0);
    for (const [name, second] of [["turn", 0.6], ["contact", 1], ["finish", 1.3], ["end", 1.8]] as const) assertNear(played.second(`hits/${name}`), second, name);
    assertNear(distanceOf(played.frame("arm", "tip", 1).position, TARGET), 0, "target");
    assertNear((played.frame("arm", "tip", 1.0005).position.z - played.frame("arm", "tip", 0.9995).position.z) / 0.001, 1, "speed", 0.06);
    for (const second of [0.5, 1, 1.4, 1.79]) assertNear(distanceOf(played.frame("other", "tip", second).position, UP), 0, `held up at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, BACK), 0, "back");
  });

  test("a guard is taken with a beat of the way and follows an opponent that moves", (): void => {
    const place = shifted(onPart("opponent", "middle"), { x: 0, y: 0, z: -0.2 });
    const played = playActs({
      seconds: 0.4,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "opponent", half: SMALL, mass: 1, at: { x: 0, y: 0.9, z: 0.7 }, velocity: { x: 0.3, y: 1, z: 0 } })],
      statements: [AutoMovieMotionStriking.guard({
        id: "guards", from: STAGE_START, arrives: { type: "instant", id: "guards/goes/set" }, lasts: 0.15, sways: [], looks: [], stance: UNSTATED,
        goes: { beats: [{ name: "set", arrives: 0.25, sets: null, turns: null, root: null, named: [], joints: [], free: [] }], contacts: [], balanced: [] },
        raises: [{ end: onPart("arm", "tip"), target: place, arrives: { type: "instant", id: "guards/goes/set" }, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["goes/set", 0.25], ["arrival", 0.25], ["end", 0.4]] as const) assertNear(played.second(`guards/${name}`), second, name);
    for (const second of [0.25, 0.32, 0.39]) {
      const { x, y, z } = played.frame("opponent", "middle", second).position;
      assertNear(distanceOf(played.frame("arm", "tip", second).position, { x, y, z: z - 0.2 }), 0, `at ${second}`, 0.002001);
    }
  });

  test("a guard stays between an opponent that moves and what it guards", (): void => {
    const half = { x: 0.05, y: 0.05, z: 0.05 };
    const goal = { x: 0, y: 0.6, z: 0.5 };
    const played = playActs({
      seconds: 0.45,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "goal", half, mass: null, at: goal }),
        placeBox({ id: "opponent", half, mass: 1, at: { x: -0.2, y: 1.6, z: 0.9 }, velocity: { x: 0.5, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionStriking.guard({
        // To be there with the speed of the place takes the arm 11,004 deg/s2 in 0.2 s and 6,208 in 0.25 s. It has 7,200.
        id: "guards", from: STAGE_START, goes: null, arrives: 0.25, lasts: 0.2, sways: [], looks: [], stance: UNSTATED,
        raises: [{
          end: onPart("arm", "tip"), arrives: 0.25, stance: UNSTATED,
          target: { type: "between", members: [{ frame: onPart("opponent", "middle"), weight: 2 }, { frame: onPart("goal", "middle"), weight: 1 }] },
        }],
      })],
    });
    for (const [name, second] of [["arrival", 0.25], ["end", 0.45]] as const) assertNear(played.second(`guards/${name}`), second, name);
    for (const second of [0.25, 0.35, 0.44]) {
      const { x, y, z } = played.frame("opponent", "middle", second).position;
      const place = { x: (2 * x + goal.x) / 3, y: (2 * y + goal.y) / 3, z: (2 * z + goal.z) / 3 };
      assertNear(distanceOf(played.frame("arm", "tip", second).position, place), 0, `at ${second}`, 0.002001);
    }
  });

  test("a defence sets out after it has read the attack, is there when it comes, and goes back", (): void => {
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [
        AutoMovieMotionStriking.blow(BLOW),
        AutoMovieMotionStriking.defend({
          id: "defends", from: STAGE_START, reads: 0.3, goes: null, arrives: 0.4, contact: { type: "instant", id: "hits/contact" }, lasts: 0.2, stance: UNSTATED,
          answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
          returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    for (const [name, second] of [["read", 0.3], ["arrival", 0.7], ["contact", 1], ["leaves", 1.2], ["end", 1.7]] as const) assertNear(played.second(`defends/${name}`), second, name);
    for (const second of [0, 0.15, 0.3]) assertNear(distanceOf(played.frame("other", "tip", second).position, start), 0, `not yet at ${second}`);
    for (const second of [0.7, 1, 1.19]) assertNear(distanceOf(played.frame("other", "tip", second).position, UP), 0, `there at ${second}`);
    assertNear(distanceOf(played.frame("other", "tip", 1.7).position, start), 0, "back");
  });

  test.each([false, true])("blows of an exchange follow the contact before, and each answer reads its own blow, bearing %s", (bearing): void => {
    const { id: _, from: __, ...blow } = BLOW;
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const played = playActs({
      seconds: 3.4, bodies: BODIES,
      statements: [AutoMovieMotionStriking.exchange({
        id: "trade", from: STAGE_START, blows: [
          { when: 0.1, blow, answers: [] },
          {
            when: 0.5, blow, answers: [{
              reads: 0.3, goes: null, arrives: 0.4, lasts: 0.2, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("other"), on: worldAt(ASIDE) }] } : UNSTATED, answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
              returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
            }],
          },
        ],
      })],
    });
    if (bearing) assertRootBearing(played, "trade/answer1x0", "other", ASIDE.x);
    for (const [name, second] of [["set0", 0.1], ["contact0", 1.1], ["set1", 1.6], ["contact1", 2.6], ["end", 2.9], ["answer1x0/arrival", 2.3], ["answer1x0/leaves", 2.8]] as const) assertNear(played.second(`trade/${name}`), second, name);
    for (const second of [1.1, 2.6]) assertNear(distanceOf(played.frame("arm", "tip", second).position, TARGET), 0, `target at ${second}`);
    for (const second of [1.1, 1.9]) assertNear(distanceOf(played.frame("other", "tip", second).position, start), 0, `no answer at ${second}`);
    for (const second of [2.3, 2.6]) assertNear(distanceOf(played.frame("other", "tip", second).position, UP), 0, `there at ${second}`);
  });

  test("blow covers held implement grips/holds and body goes course", (): void => {
    const rad: number = (40 * Math.PI) / 180;
    const clubAt: IAutoMovieVector3 = { x: START.x, y: START.y - 0.06 * AutoMovieGeometryMath.sin(rad), z: START.z + 0.06 * AutoMovieGeometryMath.cos(rad) };
    const club = placeBox({ id: "club", half: SMALL, mass: 0.3, at: clubAt });
    const tipClear = shifted(onPart("arm", "tip"), { y: 0.06 });
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "pad", half: SMALL, mass: null, at: { x: 5, y: 1, z: 5 } }), club],
      statements: [AutoMovieMotionStriking.blow({
        ...BLOW,
        end: onPart("club", "middle"),
        between: { a: { bodies: ["club"] }, b: { bodies: ["pad"] } },
        grips: [{
          a: tipClear, b: onPart("club", "middle"),
          hold: { turnX: { type: "kept", at: STAGE_START }, turnY: { type: "kept", at: STAGE_START }, turnZ: { type: "kept", at: STAGE_START } },
        }],
        holds: { type: "instant", id: "hits/finish" },
        goes: { beats: [beat("step", 0.6), beat("plant", 0.4)], contacts: [], balanced: [] },
        delivery: { type: "instant", id: "hits/goes/plant" },
      })],
    });
    assertNear(played.second("hits/goes/plant"), 1, "goes beat");
    assertNear(played.second("hits/contact"), 1, "contact driven by goes");
    assertNear(distanceOf(played.frame("arm", "tip", 1).position, played.frame("club", "middle", 1).position), 0.06, "club held in grip at contact", 0.002);
    assertNear(distanceOf(played.frame("club", "middle", 1).position, TARGET), 0, "club meets target");
  });

  // Reserve compileActs' half-degree allowance inside the measured two-degree cone.
  test.each([1.5, 1])("guard covers sways, looks, stated stance, and lasts: null, within %s degrees", (within): void => {
    const played = playActs({
      seconds: 1.6,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeReacher({ id: "swayer", length: 0.4, at: { x: -1.5, y: 0, z: 0 } }),
        placeReacher({ id: "watcher", length: 0.4, at: { x: 1.5, y: 0, z: 0 } }),
        placeBox({ id: "foe", half: SMALL, mass: null, at: { x: 1.5, y: 0.8, z: 1.2 } }),
      ],
      statements: [AutoMovieMotionStriking.guard({
        id: "guards", from: STAGE_START, goes: null, arrives: 0.4, lasts: null,
        raises: [{ end: onPart("arm", "tip"), target: worldAt({ x: 0, y: 0.8, z: 0.6 }), arrives: 0.4, stance: UNSTATED }],
        sways: [{ ramp: 0.1, on: [{ type: "coordinate", coordinate: { body: "swayer", of: "turn" }, factor: 5 }], law: { type: "wave", period: 0.8, sines: [{ amplitude: 1, phase: 0 }] } }],
        looks: [{ frame: onPart("watcher", "tip"), axis: { x: 0, y: 0, z: 1 }, toward: onPart("foe", "middle"), within }],
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
      })],
    });
    assertRootBearing(played, "guards", "arm", 0);
    assertTipAim(played, "watcher", "foe", [0.4, 1, 1.6], "guards/way/looks0/way/points", within);
    assertNear(played.second("guards/arrival"), 0.4, "arrival");
    assertNear(distanceOf(played.frame("arm", "tip", 1.4).position, { x: 0, y: 0.8, z: 0.6 }), 0, "lasts: null holds guard to end");
    assertNear(played.value("swayer", "turn", 0.6), 5, "sway peak at quarter period after arrival", 0.501);
    assertNear(played.value("swayer", "turn", 1), -5, "sway trough at three-quarter period after arrival", 0.501);
  });

  test("defend covers goes course and stated stance", (): void => {
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [
        AutoMovieMotionStriking.blow(BLOW),
        AutoMovieMotionStriking.defend({
          id: "defends", from: STAGE_START, reads: 0.3,
          goes: { beats: [beat("shifts", 0.4)], contacts: [], balanced: [] },
          arrives: { type: "instant", id: "defends/goes/shifts" }, contact: { type: "instant", id: "hits/contact" }, lasts: 0.2,
          stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("other"), on: worldAt(ASIDE) }] },
          answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
          returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    assertRootBearing(played, "defends", "other", 1);
    assertNear(played.second("defends/goes/shifts"), 0.7, "goes beat");
    assertNear(played.second("defends/arrival"), 0.7, "arrival from goes");
    assertNear(distanceOf(played.frame("other", "tip", 1).position, UP), 0, "defence holds at contact");
  });
});
