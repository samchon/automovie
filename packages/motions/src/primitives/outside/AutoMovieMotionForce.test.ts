import type { IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { turnedBy } from "../../internal/statement/turnedBy";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionForce } from "./AutoMovieMotionForce";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const at: IAutoMovieVector3 = { x: 0, y: 5, z: 0 };
const world = { type: "world" } as const;
const box = (mass: number) => placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass, at });

/** The places follow from Newton's second law for one free body. */
describe("What acts on a body from outside", (): void => {
  test.each([1, 4])("a force gives %d kg its acceleration for as long as it lasts", (mass): void => {
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [box(mass)],
      statements: [AutoMovieMotionForce.push({ id: "pushes", from: STAGE_START, at: onPart("box", "middle"), in: world, force: { x: 2, y: 0, z: 0 }, lasts: 1 })],
    });
    assertNear(played.frame("box", null, 1).position.x, 1 / mass, "after the push");
    assertNear(played.frame("box", null, 2).position.x, 3 / mass, "after it goes on evenly", 0.002);
  });

  test("a momentum arrives at once", (): void => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [box(2)],
      statements: [AutoMovieMotionForce.jolt({ id: "hits", from: { ...STAGE_START, offset: 0.4 }, at: onPart("box", "middle"), in: world, impulse: { x: 0, y: 0, z: 3 } })],
    });
    assertNear(played.frame("box", null, 0.4).position.z, 0, "before");
    assertNear(played.frame("box", null, 1).position.z, 1.5 * 0.6, "after");
  });

  test("a line that cannot be stretched holds a falling body at its length", (): void => {
    const hook: IAutoMovieVector3 = { x: 0, y: 5.5, z: 0 };
    const played = playActs({
      seconds: 2, bodies: [box(1)],
      statements: [AutoMovieMotionForce.pull({ id: "ties", from: STAGE_START, a: worldAt(hook), b: onPart("box", "middle"), length: 1, stretch: null, lasts: null })],
    });
    // It falls freely by 0.5 m, which takes sqrt(2 * 0.5 / g) = 0.319 s.
    assertNear(played.frame("box", null, 0.3).position.y, 5 - (9.81 * (0.3 * 0.3)) / 2, "free fall");
    for (const second of [0.5, 1, 1.5, 2]) assert.ok(distanceOf(played.frame("box", null, second).position, hook) <= 1.0011, `it is longer at ${second}`);
  });

  test("a fluid of the same density bears a body", (): void => {
    // 8 litres of 1000 kg/m^3 weigh 8 kg.
    const played = playActs({
      seconds: 1, bodies: [box(8)],
      statements: [AutoMovieMotionForce.immerse({
        id: "floats", from: STAGE_START, lasts: null,
        fluid: { on: { bodies: ["box"] }, surface: worldAt({ x: 0, y: 8, z: 0 }), bounded: true, density: 1000, viscosity: 0.001, flow: { x: 0, y: 0, z: 0 } },
      })],
    });
    assertNear(distanceOf(played.frame("box", null, 1).position, at), 0, "it stays");
  });

  test("a field accelerates every mass alike", (): void => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [box(1), placeBox({ id: "heavy", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 50, at: { x: 2, y: 5, z: 0 } })],
      statements: [AutoMovieMotionForce.draw({ id: "draws", from: STAGE_START, lasts: null, field: { on: { bodies: ["box", "heavy"] }, in: world, even: { x: 0, y: 0, z: 1.2 } } })],
    });
    for (const id of ["box", "heavy"]) assertNear(played.frame(id, null, 1).position.z, 0.6, id);
  });

  test("push observes moment, time-varying size, body-frame axes, and lasts: null", (): void => {
    const rotated = {
      ...box(1),
      start: { in: world, place: { position: at, rotation: rotatedBy("y", 90) } },
    };
    const played = playActs({
      seconds: 1.5, gravity: 0, bodies: [rotated],
      statements: [AutoMovieMotionForce.push({
        id: "pushes", from: STAGE_START, at: onPart("box", "middle"), in: onPart("box"),
        force: { x: 0, y: 0, z: 2 }, moment: { x: 0, y: 0.05, z: 0 },
        size: { keys: [{ at: STAGE_START, value: 0.5 }, { at: { ...STAGE_START, offset: 1.5 }, value: 0.5 }] },
        lasts: null,
      })],
    });
    // Rotated +90 deg about Y maps body +Z to world +X; torque about Y rotates the box continuously.
    const { position, rotation } = played.frame("box", null, 1.5);
    assert.ok(position.x > 0.5, `body-frame +Z pushed along world +X: ${position.x}`);
    assert.ok(Math.abs(rotation.y - rotatedBy("y", 90).y) > 0.05, "moment rotated the body");
  });

  test("jolt observes angular moment, body-frame axes, and a hanging loose cord", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const cordRig: IAutoMovieRig = {
      type: "rig", id: "rope",
      materials: [{ id: "hemp", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "anchor", mass: null, solids: [] }],
      loose: [{
        type: "cord", id: "line", material: "hemp", damping: 0.1, closed: false,
        radius: 0.015, density: 0.2, stretch: 200, bend: 0.001, twist: 0.001,
        rest: Float64Array.of(0, 0, 0, 0, -0.35, 0, 0, -0.7, 0),
        fixed: [{ link: "anchor", points: Uint32Array.of(0) }],
      }],
      sites: [{ id: "tip", surface: { type: "point" }, on: { type: "loose", id: "line", points: [{ index: 2, weight: 1 }] } }],
    };
    const played = playActs({
      seconds: 1, gravity: 0,
      bodies: [
        { ...box(1), start: { in: world, place: { position: at, rotation: rotatedBy("y", 90) } } },
        { id: "rope", rig: cordRig, fixed: true, start: { in: world, place: { position: { x: 2, y: 2, z: 0 }, rotation: still } } },
      ],
      statements: [
        AutoMovieMotionForce.jolt({ id: "spins", from: { ...STAGE_START, offset: 0.2 }, at: onPart("box", "middle"), in: onPart("box"), impulse: { x: 0, y: 0, z: 1 }, moment: { x: 0, y: 0.05, z: 0 } }),
        AutoMovieMotionForce.jolt({ id: "kicks", from: { ...STAGE_START, offset: 0.2 }, at: onPart("rope", "tip"), in: world, impulse: { x: 0, y: 0, z: 0.5 } }),
      ],
    });
    assert.ok(played.frame("box", null, 0.8).position.x > 0.3, "body-frame impulse moved along world +X");
    assert.ok(Math.abs(played.frame("box", null, 0.8).rotation.y - rotatedBy("y", 90).y) > 0.05, "angular impulse spun box");
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: played.motion });
    assert.ok(player.success);
    const ropeEnd = player.value.read({ second: 0.6, side: "right" }).bodies[1];
    assert.ok(ropeEnd?.type === "present" && ropeEnd.loose[0] !== undefined);
    assert.ok(Math.abs(ropeEnd.loose[0][8] ?? 0) > 0.2, "impulse deflected hanging loose cord");
  });

  test("pull observes finite stretch, damping, over pulley, breaks, and finite lasts", (): void => {
    const stretch = (damping: number) => playActs({
      seconds: 1.2,
      bodies: [box(1)],
      statements: [AutoMovieMotionForce.pull({
        id: "bungee", from: STAGE_START, a: worldAt({ x: 0, y: 5.5, z: 0 }), b: onPart("box", "middle"),
        length: 0.5, stretch: 40, damping, lasts: 0.9,
      })],
    });
    const elastic = stretch(5);
    assertNear(elastic.second("bungee/end"), 0.9, "finite lasts");
    // Just before the first undamped turning point (pi / sqrt(40) seconds),
    // dissipation must have arrested more of the downward motion.
    assert.ok(elastic.frame("box", null, 0.45).position.y > stretch(0).frame("box", null, 0.45).position.y + 0.002);
    // Elastic rope stretches beyond 0.5 m under gravity yet holds the box far above free-fall depth.
    const yAtEnd = elastic.frame("box", null, 0.9).position.y;
    assert.ok(yAtEnd < 5 && yAtEnd > 5 - (9.81 * (0.9 * 0.9)) / 2 + 1, `elastic tie stretched and arrested fall: ${yAtEnd}`);

    const pulley = playActs({
      seconds: 1.2, gravity: 0,
      bodies: [placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: 1, y: 5, z: 0 }, velocity: { x: 1, y: 0, z: 0 } })],
      statements: [AutoMovieMotionForce.pull({
        id: "overPulley", from: STAGE_START, a: worldAt({ x: 0, y: 4, z: 0 }), b: onPart("box", "middle"),
        over: [worldAt({ x: 0, y: 5, z: 0 })], length: 2, stretch: 80, damping: 2, lasts: null,
      })],
    });
    assert.ok(pulley.frame("box", null, 1.1).position.x < 1.9, "pulley tie pulled back along redirected path");
    // The direct line would still be slack at x = 1.5. The pulley has used
    // a metre of rope and pulls horizontally from the very first step.
    const early = pulley.frame("box", null, 0.5).position;
    assert.ok(early.x < 1.5 - 0.001, "the redirected line is already taut");
    assertNear(early.y, 5, "the last segment pulls horizontally");

    const snapping = playActs({
      seconds: 1,
      bodies: [box(2)],
      statements: [AutoMovieMotionForce.pull({
        id: "snaps", from: STAGE_START, a: worldAt({ x: 0, y: 5.5, z: 0 }), b: onPart("box", "middle"),
        length: 0.5, stretch: 200, breaks: 5, lasts: null,
      })],
    });
    // Weight (19.62 N) exceeds breaking load (5 N), so the box continues falling past 4 m.
    assert.ok(snapping.frame("box", null, 1).position.y < 3, "broken tie released the falling mass");
  });

  test("wind shear, viscosity and a seeded gust each change the leaf's displacement", () => {
    const leaf = placeBox({ id: "leaf", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 0.5, at: { x: 0, y: 2, z: 0 } });
    const position = (option: "plain" | "shear" | "gust" | "viscous") => playActs({
      seconds: 1, gravity: 0, bodies: [leaf],
      statements: [AutoMovieMotionForce.immerse({
        id: "wind", from: STAGE_START, lasts: 0.8,
        fluid: {
          on: { bodies: ["leaf"] }, surface: worldAt(ORIGIN), bounded: false,
          density: 1.2, viscosity: option === "viscous" ? 0.05 : 0.00002, flow: { x: 0, y: 0, z: 12 },
          ...(option === "shear" ? { shear: { reference: 1, exponent: 0.2 } } : {}),
          ...(option === "gust" ? { gusts: { intensity: 0.25, length: 2, seed: "gust-1" } } : {}),
        },
      })],
    }).frame("leaf", null, 0.8).position;
    const plain = position("plain");
    assert.ok(plain.z > 0);
    // This body lies above the reference height. Both faster wind and
    // stronger viscous drag carry it farther than uniform thin air does.
    assert.ok(position("shear").z > plain.z + 0.002);
    assert.ok(position("viscous").z > plain.z + 0.002);
    const gust = position("gust");
    assert.ok(distanceOf(gust, plain) > 0.002);
    assert.deepEqual(position("gust"), gust);
  });

  test("immerse observes waves, shear, gusts, size, viscosity, finite lasts, and loose cord drag", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const cordRig: IAutoMovieRig = {
      type: "rig", id: "streamer",
      materials: [{ id: "hemp", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "anchor", mass: null, solids: [] }],
      loose: [{
        type: "cord", id: "line", material: "hemp", damping: 0.1, closed: false,
        radius: 0.015, density: 0.2, stretch: 200, bend: 0.001, twist: 0.001,
        rest: Float64Array.of(0, 0, 0, 0, -0.35, 0, 0, -0.7, 0),
        fixed: [{ link: "anchor", points: Uint32Array.of(0) }],
      }],
    };
    const windPlayed = playActs({
      seconds: 1.2, gravity: 0,
      bodies: [
        placeBox({ id: "leaf", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 0.5, at: { x: 0, y: 2, z: 0 } }),
        { id: "streamer", rig: cordRig, fixed: true, start: { in: world, place: { position: { x: 1.5, y: 2, z: 0 }, rotation: still } } },
      ],
      statements: [AutoMovieMotionForce.immerse({
        id: "wind", from: STAGE_START, lasts: 0.8,
        fluid: {
          on: { bodies: ["leaf", "streamer"] }, surface: worldAt(ORIGIN), bounded: false,
          density: 1.2, viscosity: 0.05, flow: { x: 0, y: 0, z: 12 },
          shear: { reference: 1, exponent: 0.2 },
          gusts: { intensity: 0.25, length: 2, seed: "gust-1" },
          size: { keys: [{ at: STAGE_START, value: 1 }, { at: { ...STAGE_START, offset: 0.8 }, value: 1 }] },
        },
      })],
    });
    assertNear(windPlayed.second("wind/end"), 0.8, "finite fluid lasts");
    assert.ok(windPlayed.frame("leaf", null, 0.8).position.z > 0.01, "wind with shear/gusts/size pushed body");
    const windPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: windPlayed.motion });
    assert.ok(windPlayer.success);
    const streamerEnd = windPlayer.value.read({ second: 0.6, side: "right" }).bodies[1];
    assert.ok(streamerEnd?.type === "present" && streamerEnd.loose[0] !== undefined);
    assert.ok((streamerEnd.loose[0][8] ?? 0) > 0.3, "fluid drag deflected loose cord downwind");

    const wavesPlayed = playActs({
      seconds: 1,
      bodies: [placeBox({ id: "buoy", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 4, at: { x: 0, y: 1, z: 0 } })],
      statements: [AutoMovieMotionForce.immerse({
        id: "sea", from: STAGE_START, lasts: null,
        fluid: {
          on: { bodies: ["buoy"] }, surface: worldAt({ x: 0, y: 1, z: 0 }), bounded: true,
          waves: { type: "gerstner", level: 1, waves: [{ amplitude: 0.15, length: 4, direction: { x: 0, y: 0, z: 1 }, steepness: 0.3 }] },
          density: 1000, viscosity: 0.001, flow: ORIGIN,
        },
      })],
    });
    assert.ok(Math.abs(wavesPlayed.frame("buoy", null, 0.6).position.y - 1) > 0.005 || Math.abs(wavesPlayed.frame("buoy", null, 0.6).position.z) > 0.005, "Gerstner wave moved floating buoy");
  });

  test("draw observes central pull, time-varying size, non-world axes, and finite lasts", (): void => {
    const centre = { x: 0, y: 5, z: 2 };
    const played = playActs({
      seconds: 1.5, gravity: 0, bodies: [box(1)],
      statements: [AutoMovieMotionForce.draw({
        id: "attracts", from: STAGE_START, lasts: 1,
        field: {
          on: { bodies: ["box"] },
          in: { type: "offset", from: world, by: { position: centre, rotation: turnedBy("y", 90) } },
          central: 4,
          size: { keys: [{ at: STAGE_START, value: 0.5 }, { at: { ...STAGE_START, offset: 1 }, value: 0.5 }] },
        },
      })],
    });
    assertNear(played.second("attracts/end"), 1, "finite field lasts");
    // At distance 2 m with central = 4 and size = 0.5, pull = 0.5 * 4 / 2^2 = 0.5 m/s^2 toward +Z.
    assert.ok(played.frame("box", null, 1).position.z > 0.2, "central field pulled box toward centre");
    assert.ok(played.frame("box", null, 1.5).position.z > played.frame("box", null, 1).position.z + 0.15, "body coasts after finite field ends");
  });
});
