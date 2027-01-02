import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExchange } from "./AutoMovieMotionExchange";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.6 };
const POSE = { turn: 20, lift: 40, bend: -80 } as const;
const START: IAutoMovieVector3 = reacherTip(0.45, POSE);
const PAIR = ["named", "beside"] as const;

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
