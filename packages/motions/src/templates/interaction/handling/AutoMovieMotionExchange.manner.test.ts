import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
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

describe("Exchange under a manner", (): void => {
  test("handOver varies its offer, dwell and return times under a manner", (): void => {
    checkVaried({
      seconds: 2.6,
      props: PAIR.flatMap((who) => [
        placeReacher({ id: `taker-${who}`, length: 0.45, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 }),
        placeBox({ id: `cube-${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: checkVaried.placed(who, { ...START, y: START.y - 0.04 }) }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: POSE })),
      cut: ["begin", "offered", "tip"],
      cutDetails: (whole, interrupted, second) => {
        const sample = (play: typeof whole, side: "left" | "right") => {
          const state = play.reader.read({ second, side });
          const arm = play.pose("named", state);
          const tip = arm("tip");
          const far = arm("far");
          const top = play.pose("cube-named", state)("top");
          const normal = AutoMovieGeometryQuaternion.rotateVector(top.rotation, { x: 0, y: 1, z: 0 });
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
  });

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
