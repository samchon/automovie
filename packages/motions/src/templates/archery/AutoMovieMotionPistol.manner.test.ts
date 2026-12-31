import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../internal/test/staging/assertActJoins";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { initialFrames } from "../../internal/test/staging/initialFrames";
import { placeAthlete } from "../../internal/test/staging/placeAthlete";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.4, indexArrives: 0.2, depth: 0.002, spread: 0.02 };
const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -6, y: 0, z: 0 }, rises: 0.06, returns: 0.2 };

/** Fixed upper-body shooter with finger capsules so closing meets the grip hull. */
function shooter(who: Who): IAutoMovieStagingBody {
  const base = placeAthlete(who, "m-average", "aim");
  assert.ok(base.rig.type === "rig" && base.start);
  const drop = (name: string): boolean => /(Leg|Foot|Sole|Heel|Toe|Knee|Thigh)/.test(name);
  const digit = /(Thumb|Index|Middle|Ring|Little)(Proximal|Intermediate|Distal)$/;
  return aside(who, {
    ...base,
    fixed: true,
    start: { ...base.start, values: (base.start.values ?? []).filter(({ of }) => !drop(of)) },
    rig: {
      ...base.rig,
      ends: [],
      carriers: [],
      channels: [],
      symmetries: [],
      links: base.rig.links.filter(({ id }) => !drop(id)).map((link) => digit.test(link.id) ? {
        ...link,
        solids: [{ kind: "capsule" as const, id: `${link.id}Hull`, material: "skin", radius: 0.006, halfLength: 0.009, transform: { position: { x: 0, y: -0.01, z: 0 }, rotation: LEVEL } }],
      } : link),
      joints: (base.rig.joints ?? []).filter(({ child }) => !drop(child)),
      sites: (base.rig.sites ?? []).filter(({ id }) => !drop(id)),
    },
  });
}

function pistolRig(id: string): IAutoMovieRig {
  return {
    type: "rig", id,
    materials: [{ id: "steel", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      {
        id: "frame",
        mass: { mass: 0.7, centre: ORIGIN, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: ORIGIN },
        solids: [{ kind: "box", id: "gripHull", material: "steel", halfExtents: { x: 0.015, y: 0.05, z: 0.02 }, transform: { position: { x: 0, y: -0.05, z: 0.015 }, rotation: LEVEL } }],
      },
      { id: "triggerLink", mass: { mass: 0.02, centre: ORIGIN, moments: { x: 1e-5, y: 1e-5, z: 1e-5 }, products: ORIGIN }, solids: [] },
    ],
    joints: [{
      id: "trigger", parent: "frame", child: "triggerLink", frame: { position: { x: 0, y: -0.01, z: 0.045 }, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "pull", motion: "slide", direction: { x: 0, y: 0, z: -1 }, range: { least: 0, most: 0.02 }, rest: 0 }] },
    }],
    sites: [
      // +X runs up the grip (+Y), +Y looks back (-Z), +Z points right (-X).
      { id: "grip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "frame", frame: { position: { x: 0, y: -0.05, z: 0 }, rotation: { x: -0.5, y: -0.5, z: 0.5, w: 0.5 } } } },
      { id: "sight", material: "steel", surface: { type: "point" }, on: { type: "link", id: "frame", frame: { position: { x: 0, y: 0.04, z: 0.02 }, rotation: LEVEL } } },
      { id: "triggerFace", material: "steel", surface: { type: "point" }, on: { type: "link", id: "triggerLink", frame: { position: ORIGIN, rotation: rotatedBy("x", 90) } } },
    ],
  };
}

function pistol(who: Who): IAutoMovieStagingBody {
  const id = `gun-${who}`;
  // The middle knuckle is 100 mm down and 10 mm forward on the unscaled rig.
  const length = Math.sqrt(0.1 * 0.1 + 0.01 * 0.01) * 1755.8 / 1695;
  const across = AutoMovieGeometryQuaternion.multiply(rotatedBy("y", 20), rotatedBy("z", 180));
  return {
    id, rig: pistolRig(id),
    // The hand meets the grip after the turn around its axis, so undo that turn at the grip site.
    start: {
      in: onPart(who, "rightPalm"), frame: "grip",
      place: {
        position: { x: 0, y: GRIPS.primary.radius, z: 0.4 * length },
        rotation: AutoMovieGeometryQuaternion.multiply(across, rotatedBy("x", -GRIPS.primary.round)),
      },
      values: [{ of: "trigger", value: 0 }],
    },
  };
}

/** Follow the two holds of the whole act, including the handover at the drawn sight arrival. */
function assertHands(played: Required<IPlayedActs>, who: Who, beats: readonly string[]): void {
  const shown = secondOf(played, who, "shown");
  const way = actOf(who) + "/way/";
  assert.equal(played.second(way + "helped/contact"), shown);
  assert.equal(played.second(way + "supportHand/open"), shown);
  const { motion, reader } = played;
  for (const [name, start] of [["held", 0], ["helped", shown]] as const) {
    const path = way + name + "/way/holds";
    const indices = motion.relations.flatMap(({ statement }, i) => statement.path.join("/") === path ? [i] : []);
    assert.equal(indices.length, 1, path);
    const index = indices[0]!;
    const { interval, a, b } = motion.relations[index]!;
    assert.ok(a.type === "fixed" && b.type === "fixed");
    assert.equal(motion.bodies[a.body]?.id, "gun-" + who);
    assert.equal(motion.bodies[b.body]?.id, who);
    assert.equal(interval.start, start);
    assert.equal(interval.end, motion.interval.end);
    for (const beat of beats) {
      const second = played.second(beat);
      for (const side of ["left", "right"] as const) {
        const sample = reader.read({ second, side });
        assert.equal(sample.relations.includes(index), second > start || side === "right", path + " at " + beat + " " + side);
      }
    }
  }
}

describe("Pistol templates under a manner", (): void => {
  test.each(PAIR)("the primary grip fits the starting palm of %s before the raise", (who): void => {
    const body = shooter(who);
    const tool = pistol(who);
    const act = AutoMovieMotionPistol.carry({
      id: actOf(who), from: STAGE_START, body: who, gun: `gun-${who}`, grips: GRIPS,
      side: "right", how: "aim", reach: 0.45, arrives: 0.6, tolerance: 2, closing: CLOSING,
    });
    const grip = findStatement(act, "way/held/way/holds", "relation");
    const { played, errors } = drawActs({
      seconds: 0.1, gravity: 0, bodies: [tool, body],
      statements: [{ ...grip, during: during(STAGE_START, null) }],
    });
    const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === grip.id)?.answers;
    assert.deepEqual(errors.map(({ reason }) => reason), [], JSON.stringify(answers));
    assert.ok(answers?.length && answers.every(({ outcome }) => outcome.type === "met"));
    const rest = initialFrames(body);
    const palm = rest("rightPalm");
    const length = distanceOf(rest("rightHand").position, rest("rightMiddleProximal").position);
    const start = AutoMovieGeometryRigidTransform.prepareCompose(palm)({
      position: { x: 0, y: GRIPS.primary.radius, z: 0.4 * length }, rotation: LEVEL,
    });
    for (const side of ["left", "right"] as const) {
      assertNear(distanceOf(played.frame(who, "rightPalm", 0, side).position, palm.position), 0, `${who} palm at the start from the ${side}`);
      assertNear(distanceOf(played.frame(tool.id, "grip", 0, side).position, start.position), 0, `${who} grip at the start from the ${side}`);
    }
    const expected = AutoMovieGeometryQuaternion.multiply(palm.rotation, AutoMovieGeometryQuaternion.multiply(rotatedBy("y", 20), AutoMovieGeometryQuaternion.multiply(rotatedBy("z", 180), rotatedBy("x", -65))));
    for (const side of ["left", "right"] as const)
      assertNear(AutoMovieGeometryQuaternion.angle(played.frame(tool.id, "grip", 0, side).rotation, expected), 0, `${who} grip rotation from the ${side}`, Math.PI / 360);
    assertNear(played.value(tool.id, "trigger", 0), 0, "trigger at rest");
  });

  test("carry varies its raise time under a manner while bringing the sights on line", (): void => {
    const reach: number = 0.45;
    checkVaried({
      seconds: 1.4, gravity: 0,
      props: PAIR.map(pistol),
      body: shooter,
      cut: ["begin", "shown", "rightPalm"],
      act: (who, { arrives }, stop) => [AutoMovieMotionPistol.carry({
        ...stop, id: actOf(who), from: STAGE_START, body: who, gun: `gun-${who}`, grips: GRIPS,
        side: "right", how: "aim", stood: STAGE_START, reach, arrives, tolerance: 2, closing: CLOSING,
      })],
      numbers: { arrives: span(0.6, "begin", "shown") },
      holds: (played, who) => {
        const beats = [`${actOf(who)}/shown`];
        assertHands(played, who, beats);
        assertActJoins(played, who, ["rightPalm", "leftPalm", "rightEye"], beats);
        assertActJoins(played, `gun-${who}`, ["sight", "triggerFace"], beats);
        const shown: number = secondOf(played, who, "shown");
        const eye: IAutoMovieVector3 = played.frame(who, "rightEye", 0).position;
        const aimed: IAutoMovieVector3 = { x: eye.x, y: eye.y, z: eye.z + reach };
        for (const second of [shown, 1.4]) {
          assertNear(distanceOf(played.frame(`gun-${who}`, "sight", second, "left").position, aimed), 0, `${who} sight aimed at ${second}`);
          assertNear(played.value(`gun-${who}`, "trigger", second), 0, `${who} trigger untouched at ${second}`);
        }
      },
    });
  });

  test("fire varies its aim, trigger break, lock and recovery times under a manner", (): void => {
    const reach: number = 0.45;
    const travel: number = 0.012;
    checkVaried({
      seconds: 2.2, gravity: 0,
      props: PAIR.map(pistol),
      body: shooter,
      cut: ["begin", "shown", "rightPalm"],
      act: (who, { arrives, breaks, lock, recovers }, stop) => [AutoMovieMotionPistol.fire({
        ...stop, id: actOf(who), from: STAGE_START, body: who, gun: `gun-${who}`, grips: GRIPS,
        side: "right", stood: STAGE_START, reach, arrives, tolerance: 2, closing: CLOSING,
        travel, lock, breaks, recovers, stays: 0.1,
        trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
      })],
      numbers: {
        arrives: span(0.5, "begin", "shown"),
        breaks: span(0.3, "shown", "break"),
        lock: span(0.06, "break", "launch"),
        recovers: span(0.32, "launch", "end"),
      },
      holds: (played, who) => {
        const beats = ["shown", "break", "launch", "end"].map((beat) => `${actOf(who)}/${beat}`);
        assertHands(played, who, beats);
        assertActJoins(played, who, ["rightPalm", "leftPalm", "rightEye"], beats);
        assertActJoins(played, `gun-${who}`, ["sight", "triggerFace"], beats);
        const shown: number = secondOf(played, who, "shown");
        const broke: number = secondOf(played, who, "break");
        const end: number = secondOf(played, who, "end");
        const eye: IAutoMovieVector3 = played.frame(who, "rightEye", 0).position;
        const aimed: IAutoMovieVector3 = { x: eye.x, y: eye.y, z: eye.z + reach };
        assertNear(distanceOf(played.frame(`gun-${who}`, "sight", shown, "left").position, aimed), 0, `${who} aimed at shown`);
        assertNear(played.value(`gun-${who}`, "trigger", broke), travel, `${who} trigger pulled at break`, 0.002);
        assertNear(distanceOf(played.frame(`gun-${who}`, "sight", end, "left").position, aimed), 0, `${who} recovered at end`);
      },
    });
  });
});
