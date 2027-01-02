import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExchange } from "./AutoMovieMotionExchange";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.45 };
const POSE = { turn: 20, lift: 40, bend: -80 } as const;
const START: IAutoMovieVector3 = reacherTip(0.45, POSE);
const PAIR = ["named", "beside"] as const;

// A 20 mm radial shank with a 100 mm taper ending at the point site.
// The receiver bends upwards to approach the underside of the box.
const points = () => [
  ...[0, 0.35].flatMap((z) => [
    { x: 0.02, y: 0, z }, { x: -0.02, y: 0, z }, { x: 0, y: 0.02, z }, { x: 0, y: -0.02, z },
  ]),
  { x: 0, y: 0, z: 0.45 },
];

function pointedArm(body: IAutoMovieStagingBody, receiver: boolean): IAutoMovieStagingBody {
  const { rig } = body;
  assert.ok(rig.type === "rig" && rig.joints);
  return { ...body, rig: {
    ...rig,
    links: rig.links.map((link) => link.id !== "far" ? link : { ...link, solids: [{
      kind: "hull", id: "farHull", material: "steel", points: points(), transform: { position: ORIGIN, rotation: LEVEL },
    }] }),
    joints: rig.joints.map((joint) => {
      if (!receiver || joint.id === "turn") return joint;
      assert.ok(joint.motion.type === "axes");
      return { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) =>
        ({ ...axis, direction: { x: 1, y: 0, z: 0 } })) } };
    }),
  } };
}

function checkGrip(played: Required<IPlayedActs>, who: typeof PAIR[number], second: number, side: "left" | "right", receiver: boolean, pointed: boolean): void {
  const arm = played.pose(receiver ? `taker-${who}` : who, second, side);
  const face = played.frame(`cube-${who}`, receiver ? "bottom" : "top", second, side);
  const label = `${who} ${receiver ? "receiver" : "giver"} at ${second} ${side}`;
  assertNear(distanceOf(arm("tip").position, face.position), 0, label, 0.001);
  if (!pointed) return;
  const far = arm("far");
  const normal = AutoMovieGeometryQuaternion.rotateVector(face.rotation, { x: 0, y: 1, z: 0 });
  for (const vertex of points()) {
    const world = AutoMovieGeometryVector3.add(far.position, AutoMovieGeometryQuaternion.rotateVector(far.rotation, vertex));
    const gap = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(world, face.position), normal);
    assert.ok(gap >= -0.001, `${label} shank plane gap ${gap} m`);
  }
}

describe("Exchange under a manner", (): void => {
  test("the original round cap crosses the finite top face at the initial grip", () => {
    const giver = placeReacher({ id: "giver", length: 0.45, at: ORIGIN, values: POSE });
    assert.ok(giver.rig.type === "rig");
    const solid = giver.rig.links.find(({ id }) => id === "far")?.solids?.[0];
    assert.ok(solid?.kind === "capsule");
    const rest = playActs({ seconds: 0.1, bodies: [giver], statements: [] });
    const far = rest.frame("giver", "far", 0);
    const cap = AutoMovieGeometryVector3.add(far.position, AutoMovieGeometryQuaternion.rotateVector(far.rotation,
      { x: 0, y: 0, z: solid.transform.position.z + solid.halfLength }));
    assert.ok(Math.abs(cap.x - START.x) < 0.04 && Math.abs(cap.z - START.z) < 0.04);
    assertNear(cap.y - solid.radius - START.y, -0.0071442478062692, "initial cap gap in metres", 1e-10);
  });

  test("handOver varies its offer, dwell and return times under a manner", () => handOver(false));
  test("pointed hands grip opposite faces through the offer and release only the interrupted cube", () => handOver(true));

  function handOver(pointed: boolean): void {
    const arm = (body: IAutoMovieStagingBody, receiver: boolean) => pointed ? pointedArm(body, receiver) : body;
    checkVaried({
      seconds: 2.6,
      props: PAIR.flatMap((who) => [
        arm(placeReacher({ id: `taker-${who}`, length: 0.45, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 }), true),
        placeBox({ id: `cube-${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: checkVaried.placed(who, { ...START, y: START.y - 0.04 }) }),
      ]),
      body: (who) => checkVaried.aside(who, arm(placeReacher({ id: who, length: 0.45, at: ORIGIN, values: POSE }), false)),
      cut: ["begin", "offered", "tip"],
      checkCut: (whole, interrupted, second) => {
        assertNear(second, 0.45, "half the 0.9 s offer", 0.001);
        assertNear(whole.second("named acts/offered"), 0.9, "receiver arrival", 0.001);
        for (const play of [whole, interrupted]) {
          checkGrip(play, "named", second, "left", false, pointed);
          const active = (time: number, side: "left" | "right") =>
            Array.from(play.reader.read({ second: time, side }).relations, (i) =>
              play.motion.relations[i]!.statement.path.join("/")).filter((path) => path.startsWith("named acts/way/passes/way/"));
          const given = "named acts/way/passes/way/given";
          const taken = "named acts/way/passes/way/taken";
          assert.deepEqual(active(second, "left"), [given]);
          assert.deepEqual(active(second, "right"), play === whole ? [given] : []);
          const offered = whole.second("named acts/offered");
          assert.deepEqual(active(offered, "left"), play === whole ? [given] : []);
          assert.deepEqual(active(offered, "right"), play === whole ? [given, taken] : []);
        }
      },
      cutDetails: (whole, interrupted, second) => {
        const sample = (play: typeof whole, side: "left" | "right") => {
          const state = play.reader.read({ second, side });
          const arm = play.pose("named", state);
          const tip = arm("tip");
          const far = arm("far");
          const top = play.pose("cube-named", state)("top");
          const normal = AutoMovieGeometryQuaternion.rotateVector(top.rotation, { x: 0, y: 1, z: 0 });
          if (pointed) return { side, tip, far, top, normal, vertices: points() };
          // The capsule cap centre is one radius short of the tip. This is a
          // signed distance to the infinite top plane, in metres.
          const cap = AutoMovieGeometryVector3.add(far.position,
            AutoMovieGeometryQuaternion.rotateVector(far.rotation, { x: 0, y: 0, z: 0.45 - 0.02 }));
          const gap = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(cap, top.position), normal) - 0.02;
          const relations = Array.from(state.relations, (index) => play.motion.relations[index]!.statement.path.join("/"));
          return { side, tip, far, top, normal, cap, gap, relations };
        };
        return JSON.stringify({ second, whole: sample(whole, "left"), incoming: sample(interrupted, "left"), outgoing: sample(interrupted, "right") });
      },
      act: (who, { offers, dwell, returns }, stop) => [AutoMovieMotionExchange.handOver({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, dwell, receives: UNSTATED, bearings: [], balanced: [],
        grip: { a: onPart(who, "tip"), b: onPart(`cube-${who}`, "top"), hold: OPEN },
        offers: { end: onPart(`cube-${who}`, "middle"), target: worldAt(checkVaried.placed(who, MEETS)), arrives: offers, stance: UNSTATED },
        answer: { type: "takes", grip: { a: onPart(`taker-${who}`, "tip"), b: onPart(`cube-${who}`, "bottom"), hold: OPEN }, closes: null, holds: null, opens: null },
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, BACK)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        offers: checkVaried.span(0.8, "begin", "offered"),
        dwell: checkVaried.span(0.3, "offered", "leaves"),
        returns: checkVaried.span(0.5, "leaves", "end"),
      },
      holds: (played, who) => {
        const joins = ["offered", "leaves", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `taker-${who}`, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top", "bottom"], joins);
        const offered: number = checkVaried.secondOf(played, who, "offered");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const time of [0, offered / 2, offered, (offered + leaves) / 2, leaves])
          checkGrip(played, who, time, "left", false, pointed);
        for (const time of [offered, (offered + leaves) / 2, leaves, end, 2.6])
          checkGrip(played, who, time, "right", true, pointed);
        for (const second of [offered, leaves]) {
          assertNear(distanceOf(played.frame(`cube-${who}`, "middle", second, "left").position, checkVaried.placed(who, MEETS)), 0, `${who} offered at ${second}`);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`cube-${who}`, "top", second, "left").position), 0, `${who} holds at ${second}`);
        }
        for (const second of [offered, leaves, end, 2.6]) {
          assertNear(distanceOf(played.frame(`taker-${who}`, "tip", second, "left").position, played.frame(`cube-${who}`, "bottom", second, "left").position), 0, `${who} taker holds at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, BACK)), 0, `${who} returns`);
      },
    });
  }

  test("handshake varies its approach, load, shake and dwell times under a manner", (): void => {
    checkVaried({
      seconds: 2.8,
      props: PAIR.map((who) => placeReacher({ id: `taker-${who}`, length: 0.45, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: POSE })),
      cut: ["begin", "contact", "tip"],
      act: (who, { arrives, loads, shakes, dwell }, stop) => [AutoMovieMotionExchange.handshake({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives, receives: UNSTATED, bearings: [], balanced: [], returns: [],
        offers: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, MEETS)), arrives, stance: UNSTATED },
        answer: {
          type: "shakes", clasp: { a: onPart(who, "tip"), b: onPart(`taker-${who}`, "tip"), hold: OPEN }, closes: [], loads, dwell,
          shake: { frames: [onPart(who, "tip"), onPart(`taker-${who}`, "tip")], along: { x: 0, y: 1, z: 0 }, amplitude: 0.03, period: 0.4, lasts: shakes, ramp: 0.08 },
        },
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        loads: checkVaried.span(0.2, "contact", "closed"),
        shakes: checkVaried.span(0.6, "closed", "shaken"),
        dwell: checkVaried.span(0.3, "shaken", "leaves"),
      },
      holds: (played, who) => {
        const joins = ["contact", "closed", "shaken", "leaves"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `taker-${who}`, ["tip"], joins);
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const closed: number = checkVaried.secondOf(played, who, "closed");
        const shaken: number = checkVaried.secondOf(played, who, "shaken");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        for (const second of [contact, closed, (closed + shaken) / 2, shaken, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`taker-${who}`, "tip", second, "left").position), 0, `${who} clasped at ${second}`);
        }
      },
    });
  });
});
