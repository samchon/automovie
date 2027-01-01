import type { IAutoMovieEnvironmentDeclaration, IAutoMovieFluidWavesGerstner, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { compileActs } from "../../internal/test/staging/compileActs";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { turnedBy } from "../../internal/statement/turnedBy";
import { drawActs } from "../../internal/test/staging/drawActs";
import { withStageCompiler } from "../../internal/test/staging/withStageCompiler";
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
    for (const [side, speed] of [["left", 0], ["right", 1.5]] as const) {
      const sample = played.reader.read({ second: 0.4, side, rates: true }).bodies[0];
      assert.ok(sample?.type === "present" && sample.velocities);
      assertNear(sample.velocities[2]!, speed, "impulse " + side, 0.001);
      assertNear(sample.velocities[2]! ** 2, side === "left" ? 0 : 2.25, "kinetic energy in joules", 0.001);
    }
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
    for (const [side, speed] of [["left", 0], ["right", 1]] as const) {
      const body = played.reader.read({ second: 0.2, side, rates: true }).bodies[0];
      assert.ok(body?.type === "present" && body.velocities);
      assertNear(body.velocities[0]!, speed, "rotated impulse " + side, 0.001);
      assertNear(body.velocities[2]!, 0, "no world Z impulse " + side, 0.001);
    }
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
    const speed = (second: number) => {
      const body = snapping.reader.read({ second, rates: true }).bodies[0];
      assert.ok(body?.type === "present" && body.velocities);
      return body.velocities[1]!;
    };
    // Stretch is force per unit strain. At a rest length of 0.5 m this
    // gives 400 N/m, so 12.5 mm of extension reaches the 5 N limit.
    const frequency = Math.sqrt(400 / 2);
    const falling = (second: number) => -9.81 * Math.sin(frequency * second) / frequency;
    const broken = Math.acos(1 - (0.0125 * frequency ** 2) / 9.81) / frequency;
    assertNear(speed(0.05), falling(0.05), "elastic fall", 0.005);
    assertNear(speed(0.5), falling(broken) - 9.81 * (0.5 - broken), "after breaking", 0.01);
    assertNear(speed(1) - speed(0.5), -9.81 / 2, "free acceleration", 0.001);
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

  test("a 4 kg cube rests at half depth in still water and rises with the Gerstner swell at a quarter period", () => {
    const half = { x: 0.1, y: 0.1, z: 0.1 };
    const mass = 4;
    const density = 1000;
    const level = 1;
    const amplitude = 0.15;
    const length = 4;
    // Deep-water dispersion: omega = sqrt(g k), k = 2 pi / length; quarter period T / 4.
    const omega = Math.sqrt(9.81 * (2 * Math.PI) / length);
    const quarter = Math.PI / (2 * omega);
    // Equilibrium: the displaced volume equals mass / density (0.004 cubic metres).
    const displaced = (mass / density);
    const volume = 8 * half.x * half.y * half.z;
    const equilibriumDepth = (displaced / volume) * 2 * half.y;
    assertNear(equilibriumDepth, half.y, "half the cube is under water at equilibrium", 1e-12);
    const buoy = () => placeBox({ id: "buoy", half, mass, at: { x: 0, y: level, z: 0 } });
    const still = playActs({
      seconds: 0.8,
      bodies: [buoy()],
      statements: [AutoMovieMotionForce.immerse({
        id: "still", from: STAGE_START, lasts: null,
        fluid: {
          on: { bodies: ["buoy"] }, surface: worldAt({ x: 0, y: level, z: 0 }), bounded: true,
          density, viscosity: 0.001, flow: ORIGIN,
        },
      })],
    });
    // A wave whose crest reaches the origin at the quarter period: phase 90 degrees at t = 0.
    const swell = (body: ReturnType<typeof buoy>, viscosity: number) => playActs({
      seconds: 0.8,
      bodies: [body],
      statements: [AutoMovieMotionForce.immerse({
        id: "sea", from: STAGE_START, lasts: null,
        fluid: {
          on: { bodies: ["buoy"] }, surface: worldAt({ x: 0, y: level, z: 0 }), bounded: true,
          waves: { type: "gerstner", level: 1, waves: [{ amplitude, length, direction: { x: 0, y: 0, z: 1 }, steepness: 0.3, phase: 90 }] },
          density, viscosity, flow: ORIGIN,
        },
      })],
    });
    const moving = swell(buoy(), 0.001);
    // With drag, viscosity and surface damping disabled, displacement alone
    // produces at most twice the weight, so net vertical acceleration is bounded by g.
    const free = buoy();
    assert.ok(free.rig.type === "rig");
    const undamped = swell({ ...free, rig: { ...free.rig,
      links: free.rig.links.map((link) => ({ ...link, flow: { drag: 0, settles: 0 } })),
    } }, 0);
    const rise = undamped.frame("buoy", null, quarter).position.y - level;
    assert.ok(rise > 0.005 && rise <= 0.5 * 9.81 * quarter ** 2, `undamped rise ${rise}`);
    const stillAt = still.frame("buoy", null, quarter).position;
    const movingAt = moving.frame("buoy", null, quarter).position;
    assertNear(stillAt.x, 0, "still buoy keeps x", 0.001);
    assertNear(stillAt.y, level, "still buoy keeps its half-depth equilibrium", 0.001);
    assertNear(stillAt.z, 0, "still buoy keeps z", 0.001);
    // At the quarter period the surface at the origin is at its crest level + amplitude, so
    // buoyancy lifts the cube. Buoyancy is at most twice the weight of the fully submerged cube,
    // so the buoyancy net acceleration is at most g upward and g downward. In moving fluid the
    // drag of the flow adds force: the fluid law bounds it by 0.5 density Cd A v_rel^2 plus
    // 3 pi viscosity wide v_rel, with relative speed at most the wave orbital speed
    // amplitude omega plus the buoy speed g quarter, and A the 0.2 m square face. Including
    // that drag acceleration, the rise from rest is bounded by 0.5 (g + drag) quarter^2,
    // which is g T^2 / 32 (T = 4 quarter) when drag is absent. The 0.005 m threshold is five
    // staged 0.001 m distance tolerances, so the swell must move the cube measurably.
    for (const count of [8, 16]) {
      for (let i = 0; i <= count; ++i) {
        const second = quarter * i / count;
        const sample = moving.reader.read({ second, rates: true }).bodies[0];
        assert.ok(sample?.type === "present" && sample.velocities);
        const velocity = sample.velocities;
        assert.ok(Math.hypot(velocity[0]!, velocity[1]!, velocity[2]!) <= 9.81 * quarter,
          `speed used for the drag estimate at ${second}`);
        assertNear(still.frame("buoy", null, second).position.y, level, "still equilibrium", 0.001);
      }
    }
    const vRel = amplitude * omega + 9.81 * quarter;
    const face = 4 * half.x * half.y;
    const wide = 2 * Math.sqrt(face / Math.PI);
    const dragAccel = (0.5 * density * 2 * (2 * half.x) * (2 * half.y) * vRel * vRel
      + 3 * Math.PI * 0.001 * wide * vRel) / mass;
    const riseBound = 0.5 * (9.81 + dragAccel) * quarter * quarter;
    assert.ok(movingAt.y > level + 0.005, `the swell lifts the buoy: ${movingAt.y}`);
    assert.ok(movingAt.y <= level + 0.5 * 9.81 * quarter * quarter,
      `the buoy rise stays within the g T^2 / 32 bound: ${movingAt.y}`);
    assert.ok(movingAt.y <= level + riseBound,
      `the buoy rise ${movingAt.y} stays within the drag-inclusive bound ${level + riseBound}`);
    assert.ok(distanceOf(movingAt, stillAt) > 0.005, `moving water differs from still water: ${distanceOf(movingAt, stillAt)}`);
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

test.each(["push", "draw"] as const)("a rising %s in a turned frame coasts after its end", (kind) => {
  const size = { keys: [{ at: STAGE_START, value: 0, rate: 1 }, { at: { ...STAGE_START, offset: 1 }, value: 1, rate: 1 }] };
  const axes = { type: "offset", from: world, by: { position: ORIGIN, rotation: turnedBy("y", 90) } } as const;
  const start = { id: "rises", from: STAGE_START, lasts: 1 };
  const played = playActs({
    seconds: 1.5, gravity: 0, bodies: [box(2)],
    statements: [kind === "push" ? AutoMovieMotionForce.push({
      ...start, at: onPart("box", "middle"), in: axes, force: { ...ORIGIN, z: 12 }, size,
    }) : AutoMovieMotionForce.draw({
      ...start, field: { on: { bodies: ["box"] }, in: axes, even: { ...ORIGIN, z: 6 }, size },
    })],
  });
  // Both accelerations are 6t along world X until 1 s. Integrating twice gives x = t³.
  for (const [second, x, speed] of [[0.5, 0.125, 0.75], [1, 1, 3], [1.5, 2.5, 3]] as const) {
    for (const side of ["left", "right"] as const) {
      const sample = played.reader.read({ second, side, rates: true });
      const body = sample.bodies[0];
      assert.ok(body?.type === "present" && body.velocities);
      assertNear(body.velocities[0]!, speed, "speed", 0.001);
      assertNear(distanceOf(played.pose("box", sample)(null).position, { ...at, x }), 0, "turned trajectory", 0.001);
    }
  }
});

test.each(["push", "jolt"] as const)("a %s on a fixed box cannot displace it", (kind) => {
  const start = { id: "acts", from: { ...STAGE_START, offset: 0.25 }, at: onPart("box", "middle"), in: world };
  const { played, errors, warnings } = drawActs({
    seconds: 1, gravity: 0, bodies: [{ ...box(2), fixed: true }],
    statements: [kind === "push" ? AutoMovieMotionForce.push({ ...start, force: { ...ORIGIN, x: 4 }, lasts: 0.5 })
      : AutoMovieMotionForce.jolt({ ...start, impulse: { ...ORIGIN, x: 4 } })],
  });
  for (const second of [0.25, 0.5, 0.75, 1]) for (const side of ["left", "right"] as const) {
    const sample = played.reader.read({ second, side, rates: true });
    const body = sample.bodies[0];
    assert.ok(body?.type === "present" && body.velocities);
    assert.deepEqual(played.pose("box", sample)(null).position, at);
    assert.ok(body.velocities.every((speed) => speed === 0));
  }
  assert.deepEqual([...errors, ...warnings].map(({ kind, path }) => [kind, path]), []);
});

test("a gust replays in a fresh session and responds to the order of the flow keys", () => {
  const measure = (seed: number) => {
    const travel = (first: number, last: number) => playActs({
      seconds: 1, gravity: 0, bodies: [box(1)],
      statements: [AutoMovieMotionForce.immerse({
        id: "wind", from: STAGE_START, lasts: 1,
        fluid: {
          on: { bodies: ["box"] }, surface: worldAt(ORIGIN), bounded: false, density: 1.2, viscosity: 0.00002,
          flow: { ...ORIGIN, z: 12 }, gusts: { intensity: 0.1, length: 2, seed: String(seed) },
          size: { keys: [{ at: STAGE_START, value: first }, { at: { ...STAGE_START, offset: 1 }, value: last }] },
        },
      })],
    }).frame("box", null, 0.5).position;
    const rising = travel(0, 1);
    const falling = travel(1, 0);
    assert.ok(falling.z > rising.z + 0.002 && rising.z > 0);
    return { rising, falling };
  };
  assert.notDeepEqual(withStageCompiler.replay(7, measure), withStageCompiler.replay(19, measure));
});

test("an inextensible line arrests a falling box when it first becomes taut", () => {
  const played = playActs({
    seconds: 1.5, gravity: 4, bodies: [box(1)],
    statements: [AutoMovieMotionForce.pull({
      id: "line", from: STAGE_START, a: worldAt({ ...at, y: 5.5 }), b: onPart("box", "middle"),
      length: 1, stretch: null, lasts: 1,
    })],
  });
  // Half a metre of slack is gone at 0.5 s. The line releases from rest at 1 s.
  for (const [second, y, speed] of [[0.45, 4.595, -1.8], [0.55, 4.5, 0], [1, 4.5, 0], [1.25, 4.375, -1]] as const) {
    const sample = played.reader.read({ second, rates: true });
    const state = sample.bodies[0];
    assert.ok(state?.type === "present" && state.velocities);
    assertNear(played.pose("box", sample)(null).position.y, y, "fall distance", 0.001);
    assertNear(state.velocities[1]!, speed, "vertical speed", 0.001);
  }
});

test("a box that hangs from a line swings off with the momentum of a jolt and keeps its energy", () => {
  const hook: IAutoMovieVector3 = { ...at, y: at.y + 1 };
  const played = playActs({
    seconds: 1.5, bodies: [box(2)],
    statements: [
      AutoMovieMotionForce.pull({ id: "line", from: STAGE_START, a: worldAt(hook), b: onPart("box", "middle"), length: 1, stretch: null, lasts: null }),
      AutoMovieMotionForce.jolt({ id: "hits", from: { ...STAGE_START, offset: 0.5 }, at: onPart("box", "middle"), in: world, impulse: { ...ORIGIN, x: 2 } }),
    ],
  });
  const read = (second: number, side: "left" | "right") => {
    const sample = played.reader.read({ second, side, rates: true });
    const state = sample.bodies[0];
    assert.ok(state?.type === "present" && state.velocities);
    const [x, y, z] = state.velocities;
    return { place: played.pose("box", sample)(null).position, x: x!, square: x! * x! + y! * y! + z! * z! };
  };
  // The line is taut from the begin, so the box hangs still until 2 N s give its 2 kg a speed of 1 m/s across the line.
  assertNear(distanceOf(read(0.5, "left").place, at), 0, "it hangs still");
  assertNear(read(0.5, "left").x, 0, "speed before the jolt", 0.001);
  assertNear(read(0.5, "right").x, 1, "speed after the jolt", 0.001);
  for (const second of [0.6, 0.7, 0.8, 0.9, 1, 1.25, 1.5]) {
    const { place, square } = read(second, "right");
    assertNear(distanceOf(place, hook), 1, `length of the line at ${second}`);
    // What it gains in height it loses in speed: v^2 / 2 + g h stays the 0.5 J/kg of the jolt.
    assertNear(place.y - at.y + square / (2 * 9.81), 1 / (2 * 9.81), `energy as a height at ${second}`, 0.002);
  }
  // A pendulum of 1 m turns back after a quarter of its period of 2 s, 1 / (2 g) = 51 mm up and so 0.315 m aside.
  assert.ok(read(0.9, "right").place.x > 0.28, "it swings the way of the jolt");
  assertNear(read(1, "right").place.y - at.y, 1 / (2 * 9.81), "height at which it turns back", 0.002);
});

test.each([["literal", 0], ["derived", sum(0.25, -0.25)]] as const)("a fluid that is there for a %s duration of zero is refused by name, and one with a time is not", (_, lasts) => {
  const compiled = (time: AutoMovieMotionForce.IImmerse["lasts"]) => compileActs({
    seconds: 1, bodies: [box(8)],
    statements: [AutoMovieMotionForce.immerse({
      id: "floats", from: { ...STAGE_START, offset: 0.25 }, lasts: time,
      fluid: { on: { bodies: ["box"] }, surface: worldAt({ ...ORIGIN, y: 8 }), bounded: true, density: 1000, viscosity: 0.001, flow: ORIGIN },
    })],
  });
  // An influence acts over a time, so an author who states none is told and nothing takes its place.
  const none = compiled(lasts);
  assert.ok(!none.success);
  assert.ok(none.errors.some(({ path, reason }) => (path + reason).includes("floats")), JSON.stringify(none.errors));
  const some = compiled(sum(0.5, -0.25));
  assert.ok(some.success, JSON.stringify(some.success ? [] : some.errors));
});

test("a named water body moves a box as the same surface, current and waves stated directly", () => {
  const flow = { ...ORIGIN, x: 0.4 };
  const waves: IAutoMovieFluidWavesGerstner = { type: "gerstner", level: 0, waves: [{ amplitude: 0.04, length: 4, direction: { ...ORIGIN, x: 1 }, steepness: 0.1, phase: 0 }] };
  const harbor: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "harbor",
    entries: [{
      type: "place", id: "basin", place: { offset: { x: -8, y: 0, z: -8 } },
      content: {
        type: "terrain", width: 20, depth: 20, tolerance: 0.1, relief: { type: "plane", height: -2 }, finish: { color: "#887766", roughness: 0.9 },
        water: [{
          id: "pond", outline: { type: "rectangle", x: 2, z: 2, width: 16, depth: 16 }, height: 1.5, depth: 3,
          grade: { cut: 0.5, fill: 0.5 }, finish: { color: "#225588", roughness: 0.1 }, flow, waves,
        }],
      },
    }],
  };
  const ways = ([["named", 0], ["direct", 1.5], ["named", 0.3], ["direct", 1.8]] as const).map(([kind, height]) => {
    const played = playActs({
      seconds: 1, declarations: [harbor],
      bodies: [placeBox({ id: "buoy", half: { x: 0.25, y: 0.25, z: 0.25 }, mass: 62.5, at: { x: 0, y: 1, z: 0 } })],
      statements: [AutoMovieMotionForce.immerse({
        id: "floats", from: STAGE_START, lasts: null,
        fluid: {
          on: { bodies: ["buoy"] }, bounded: true, density: 1000, viscosity: 0.001,
          ...(kind === "named" ? { surface: world, flow: ORIGIN, water: { environment: "harbor", path: ["basin", "pond"], level: height } }
            : { surface: worldAt({ x: -8, y: height, z: -8 }), flow, waves }),
        },
      })],
    });
    return [0.25, 0.5, 0.75, 1].map((second) => played.frame("buoy", null, second));
  });
  const [named, direct, raised, high] = ways;
  assert.deepEqual(named, direct);
  assert.deepEqual(raised, high);
  // Water of twice its density lifts the box, the current takes it along, and a higher level lifts it farther.
  const [low, top] = [named!.at(-1)!.position, raised!.at(-1)!.position];
  assert.ok(low.y > 1.1 && low.x > 0.01, JSON.stringify(low));
  assert.ok(top.y > low.y + 0.05, JSON.stringify({ low, top }));
});

test("a seeded sea replays the floating box and changes it for a new seed", () => {
  const buoy = (seed: number) => {
    const played = playActs({
      seconds: 1, bodies: [box(4)],
      statements: [AutoMovieMotionForce.immerse({
        id: "sea", from: STAGE_START, lasts: null,
        fluid: {
          on: { bodies: ["box"] }, surface: worldAt(at), bounded: true,
          density: 1000, viscosity: 0.001, flow: ORIGIN,
          waves: { type: "sea", level: 5, wind: { ...ORIGIN, z: 6 }, shortest: 1, count: 8, choppiness: 0.25, seed: String(seed) },
        },
      })],
    });
    return [0.3, 0.6, 0.9].map((second) => played.frame("box", null, second).position);
  };
  const first = withStageCompiler.replay(7, buoy);
  const second = withStageCompiler.replay(19, buoy);
  assert.ok(first.some((place, index) => distanceOf(place, second[index]!) > 0.001));
});
