import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieDeclaration, IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPropActs } from "./AutoMovieMotionPropActs";

let suiteCompiler: AutoMovieCompiler;

function isPlain(data: unknown): boolean {
  if (Array.isArray(data)) return data.every(isPlain);
  if (typeof data === "number") return Number.isFinite(data);
  if (typeof data !== "object" || data === null) return data === null || typeof data === "string" || typeof data === "boolean";
  return Object.getPrototypeOf(data) === Object.prototype && Object.values(data).every(isPlain);
}

function playActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds?: number;
  readonly gravity?: number;
  readonly report?: NonNullable<IAutoMovieStaging["report"]>;
}): IPlayedActs {
  const { bodies, declarations = [], statements, seconds, gravity = STAGE_GRAVITY, report = [] } = props;
  assert.ok(isPlain(statements), "a builder returned something that is no plain data");
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: null, ...(seconds === undefined ? {} : { end: { type: "instant", id: "close" } }), report, bodies,
    statements: [
      { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
      ...(seconds === undefined ? [] : [{ type: "instant" as const, id: "close", at: { type: "second" as const, second: seconds } }]),
      ...statements,
    ],
  };
  const declared = suiteCompiler.staging.replace(declarations);
  if (!declared.success) assert.fail(JSON.stringify(declared));
  const compiled = suiteCompiler.staging.compile({ staging });
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  assert.deepEqual(compiled.success ? [] : compiled.errors, []);
  const { motion, report: compiledReport }: { readonly motion: IAutoMovieStagedMotion; readonly report: IPlayedActs["report"] } = compiled.value;
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  return {
    motion, report: compiledReport,
    frame: (id, part, second, side = "right") => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const rig = motion.bodies[index]?.rig;
      assert.ok(rig !== undefined, `no body ${id}`);
      const sample = player.value.read({ second, side }).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      const on = rig.rig.sites?.find((site) => site.id === part)?.on;
      const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
      assert.ok(link >= 0 && on?.type !== "loose", `${id} has no ${part}`);
      const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = sample.frames.subarray(7 * link, 7 * link + 7);
      const pose = { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
      return on === undefined ? pose : AutoMovieGeometryRigidTransform.prepareCompose(pose)(on.frame);
    },
    second: (name) => {
      const found = motion.instants.find(({ statement }) => statement.path.join("/") === name)?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second, axis) => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const all = motion.bodies[index]?.rig.coordinates ?? [];
      const named = all.filter((coordinate) => coordinate.of === joint && (axis === undefined || coordinate.axis === axis));
      assert.equal(named.length, 1, `${id} has ${named.length} coordinates ${joint} ${axis ?? ""}`);
      const place: number = all.indexOf(named[0]!);
      const sample = player.value.read({ second }).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      return sample.values[place] ?? assert.fail(joint);
    },
  };
}

const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });

/** The ground bears a cart and lets it glide along +Z until it is let go. Without it who pushes the cart would carry it. */
const glides = AutoMovieMotionContact.rest({
  id: "glides", from: STAGE_START, a: { type: "offset", from: onPart("ground", "top"), by: { position: { x: 0, y: 0, z: 0.6 }, rotation: LEVEL } }, b: onPart("cart", "bottom"),
  hold: { z: { type: "open" } }, friction: 0, lasts: { type: "instant", id: "pushes/release" }, stance: UNSTATED,
});

describe("Things that are let go and loads that are worked against", (): void => {
  beforeAll((): void => {
    suiteCompiler = new AutoMovieCompiler();
  });

  afterAll((): void => {
    suiteCompiler.close();
  });

  test.each([0, 2])("a thing that is let go at %d m/s goes on by its weight alone", (speed): void => {
    const cube = placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 1.04, z: 0 } });
    // What a thing hangs from holds on to more than its 3 N of weight.
    const shelf = placeBox({ id: "shelf", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: null, at: { x: 0, y: 0.98, z: 0 }, pull: 10 });
    // End just past `lets/end` (0.7 s), before the 2 m/s toss falls back onto `shelf` at ~0.81 s.
    const played = playActs({
      seconds: 0.75, bodies: [shelf, cube],
      statements: [AutoMovieMotionPropActs.release({
        id: "lets", from: STAGE_START, lets: 0.4, after: 0.3, opens: null, stance: UNSTATED,
        grip: {
          // A thing that only falls hangs below what holds it.
          a: speed === 0 ? { type: "offset", from: onPart("shelf", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } } : onPart("shelf", "top"),
          b: { type: "offset", from: onPart("cube", "middle"), by: { position: { x: 0, y: speed === 0 ? 0.04 : -0.04, z: 0 }, rotation: LEVEL } },
          begin: { over: 0 }, ...(speed === 0 ? {} : { end: { over: 0, speed, speedTolerance: 0.01 } }),
        },
      })],
    });
    assertNear(played.second("lets/open"), 0.4, "open");
    assertNear(played.second("lets/end"), 0.7, "end");
    const { y } = played.frame("cube", "middle", 0.4).position;
    for (const time of [0.1, 0.2, 0.3]) assertNear(played.frame("cube", "middle", 0.4 + time).position.y, y + speed * time - (9.81 * time ** 2) / 2, `height ${time} s later`, 0.004);
  });

  test("a load that stays is pressed for its time, and the end comes back", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.5 };
    const tip = onPart("arm", "tip");
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [AutoMovieMotionPropActs.pushPull({
        id: "presses", from: STAGE_START, arrives: 0.8, work: { type: "presses", lasts: 1 }, stance: UNSTATED, recovers: 0.6,
        handles: [{ a: onPart("table", "top"), b: tip, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, load: { type: "force", normal: 40 } }],
        returns: [{ end: tip, target: worldAt(back), arrives: 0.6, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["contact", 0.8], ["release", 1.8], ["end", 2.4]] as const) assertNear(played.second(`presses/${name}`), second, name);
    for (const second of [0.8, 1.3, 1.8]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x: 0, y: 0.6, z: 0.65 }), 0, `it presses at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 2.4).position, back), 0, "it comes back");
  });

  test("a load goes its way, and what steps behind it goes along", (): void => {
    const [height, speed, legs] = [0.52, 0.24, 4];
    const { steps, seconds: last } = walkerSteps({ legs, height, speed, passes: 1 });
    const ground = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const cart = placeBox({ id: "cart", half: { x: 0.15, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0, y: 0.2, z: 0.6 }, velocity: { x: 0, y: 0, z: speed } });
    const played = playActs({
      seconds: last, bodies: [ground, cart, placeWalker({ id: "walker", legs, height, speed })],
      statements: [glides, AutoMovieMotionPropActs.pushPull({
        id: "pushes", from: STAGE_START, arrives: 0, stance: UNSTATED, returns: [], recovers: 0,
        handles: [{ a: { type: "offset", from: onPart("cart"), by: { position: { x: 0, y: height - 0.2, z: -0.6 }, rotation: turnedBy("z", 180) } }, b: onPart("walker") }],
        work: {
          type: "travels",
          load: {
            pace: { type: "even", ramp: 0 },
            course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0, y: 0.2, z: 0.6 + speed * last } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
          },
          steps: { ...steps, carrier: null },
        },
      })],
    });
    assertNear(played.second("pushes/release"), last, "release");
    for (const second of [0, 0.6, 1.2, 1.9]) {
      assertNear(played.frame("cart", null, second).position.z, 0.6 + speed * second, `load at ${second}`, 0.003);
      assertNear(played.frame("walker", null, second).position.z, speed * second, `trunk at ${second}`, 0.003);
    }
  });

  test("release covers opening members and stated stance", (): void => {
    const cube = placeBox({ id: "cube", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 1.04, z: 0 } });
    const shelf = placeBox({ id: "shelf", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: null, at: { x: 0, y: 0.98, z: 0 }, pull: 10 });
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 2, y: 0, z: 0 } });
    const played = playActs({
      seconds: 0.8, bodies: [shelf, cube, member],
      statements: [AutoMovieMotionPropActs.release({
        id: "lets", from: STAGE_START, lets: 0.3, after: 0.3,
        opens: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }], arrives: 0.2 },
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("member"), on: worldAt({ x: 2, y: 0, z: 0 }) }] },
        grip: {
          a: { type: "offset", from: onPart("shelf", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } },
          b: { type: "offset", from: onPart("cube", "middle"), by: { position: { x: 0, y: 0.04, z: 0 }, rotation: LEVEL } },
          begin: { over: 0 },
        },
      })],
    });
    assertNear(played.second("lets/open"), 0.3, "open");
    assertNear(played.value("member", "bend", 0.5), -30, "opens bend reached", 0.6);
  });

  test("pushPull covers stated stance, multiple handles, and returns after a travelling load", (): void => {
    const open = { turnX: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const } };
    const twoHandles = playActs({
      seconds: 2.2,
      bodies: [placeReacher({ id: "left", length: 0.5, at: { x: -0.15, y: 0, z: 0 } }), placeReacher({ id: "right", length: 0.5, at: { x: 0.15, y: 0, z: 0 } }), table],
      statements: [AutoMovieMotionPropActs.pushPull({
        id: "presses", from: STAGE_START, arrives: 0.6, work: { type: "presses", lasts: 0.6 }, recovers: 0.4,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("left"), on: worldAt({ x: -0.15, y: 0, z: 0 }) }] },
        handles: [
          { a: { type: "offset", from: onPart("table", "top"), by: { position: { x: -0.15, y: 0, z: 0 }, rotation: LEVEL } }, b: onPart("left", "tip"), hold: open, load: { type: "force", normal: 20 } },
          { a: { type: "offset", from: onPart("table", "top"), by: { position: { x: 0.15, y: 0, z: 0 }, rotation: LEVEL } }, b: onPart("right", "tip"), hold: open, load: { type: "force", normal: 20 } },
        ],
        returns: [],
      })],
    });
    assertNear(distanceOf(twoHandles.frame("left", "tip", 0.9, "left").position, { x: -0.15, y: 0.6, z: 0.65 }), 0, "left handle presses");
    assertNear(distanceOf(twoHandles.frame("right", "tip", 0.9, "left").position, { x: 0.15, y: 0.6, z: 0.65 }), 0, "right handle presses");

    // Travelling load with return after release.
    const [height, speed, legs] = [0.52, 0.24, 4];
    const { steps, seconds: last, stands } = walkerSteps({ legs, height, speed, passes: 1 });
    const ground = placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const cart = placeBox({ id: "cart", half: { x: 0.15, y: 0.2, z: 0.1 }, mass: 5, at: { x: 0, y: 0.2, z: 0.6 }, velocity: { x: 0, y: 0, z: speed } });
    const helper = placeReacher({ id: "helper", length: 0.5, at: { x: 2, y: 0, z: 0 } });
    const back: IAutoMovieVector3 = { x: 2, y: 0.9, z: 0.5 };
    const travelled = playActs({
      seconds: last + 0.5, bodies: [ground, cart, placeWalker({ id: "walker", legs, height, speed }), helper],
      statements: [
        glides,
        AutoMovieMotionPropActs.pushPull({
          id: "pushes", from: STAGE_START, arrives: 0, stance: UNSTATED, recovers: 0.5,
          returns: [{ end: onPart("helper", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
          handles: [{ a: { type: "offset", from: onPart("cart"), by: { position: { x: 0, y: height - 0.2, z: -0.6 }, rotation: turnedBy("z", 180) } }, b: onPart("walker") }],
          work: {
            type: "travels",
            load: {
              pace: { type: "even", ramp: 0 },
              course: { type: "points", frame: onPart("cart"), in: { type: "world" }, points: [{ place: { x: 0, y: 0.2, z: 0.6 + speed * last } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
            },
            steps: { ...steps, carrier: null },
          },
        }),
        AutoMovieMotionContact.rest({
          id: "parked", from: { type: "instant", id: "pushes/release" },
          a: { type: "offset", from: onPart("ground", "top"), by: { position: { x: 0, y: 0, z: 0.6 + speed * last }, rotation: LEVEL } },
          b: onPart("cart", "bottom"), lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionContact.bear({
          id: "stands", from: { type: "instant", id: "pushes/release" },
          ends: stands,
          lasts: null, balanced: [], pose: UNSTATED,
        }),
      ],
    });
    assertNear(travelled.second("pushes/end"), last + 0.5, "returns after travelling load extends end");
    assertNear(distanceOf(travelled.frame("helper", "tip", last + 0.5).position, back), 0, "return met after travelling load");
  });
});
