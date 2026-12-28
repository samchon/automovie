import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionGesture } from "./AutoMovieMotionGesture";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const lift = { body: "sign", of: "lift" };

describe("Signs that a body gives in the air", (): void => {
  test("ends, joints and what points meet at each stroke, stay together and leave together", (): void => {
    const [first, second, back]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.5 }, { x: 0.2, y: 1, z: 0.5 }, { x: 0.1, y: 0.8, z: 0.4 }];
    const place = (target: IAutoMovieVector3) => ({ end: onPart("arm", "tip"), target: worldAt(target), stance: UNSTATED });
    const played = playActs({
      seconds: 3.5, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "sign", length: 0.4, at: { x: 1.2, y: 0, z: 0 } }),
        placeReacher({ id: "eye", length: 0.2, at: { x: -1.2, y: 0, z: 0.2 } }),
      ],
      statements: [AutoMovieMotionGesture.gesture({
        id: "signs", from: STAGE_START, stance: UNSTATED,
        strokes: [
          {
            arrives: 1, lasts: 0.8, places: [place(first)], shape: [{ coordinate: lift, value: 70 }],
            shakes: [{ on: [{ type: "coordinate", coordinate: { body: "sign", of: "bend" }, factor: 1 }], ramp: 0, law: { type: "wave", period: 0.8, sines: [{ amplitude: 5, phase: 0 }] } }],
          },
          { arrives: 0.6, lasts: 0, places: [place(second)], shape: [{ coordinate: lift, value: 50 }], shakes: [] },
        ],
        aims: [{ frame: onPart("eye", "tip"), axis: { x: 0, y: 1, z: 0 }, toward: onPart("arm", "tip"), within: 2, arrives: 0.9 }],
        returns: [{ ...place(back), arrives: 0.6 }],
      })],
    });
    for (const [name, time] of [["stroke0", 1], ["left0", 1.8], ["stroke1", 2.4], ["left1", 2.4], ["end", 3]] as const) assertNear(played.second(`signs/${name}`), time, name);
    for (const time of [1, 1.4, 1.8]) {
      assertNear(distanceOf(played.frame("arm", "tip", time, "left").position, first), 0, `first place at ${time}`);
      assertNear(played.value("sign", "lift", time), 70, `first shape at ${time}`, 0.51);
    }
    assertNear(distanceOf(played.frame("arm", "tip", 2.4).position, second), 0, "second place");
    assertNear(played.value("sign", "lift", 2.4), 50, "second shape", 0.51);
    assertNear(distanceOf(played.frame("arm", "tip", 3).position, back), 0, "back");
    // Over the rest value of -80 degrees, a quarter and three quarters of a wave after the stroke.
    assertNear(played.value("sign", "bend", 1.2), -75, "shake up", 0.05);
    assertNear(played.value("sign", "bend", 1.6), -85, "shake down", 0.05);
    const sign = played.motion.bodies.findIndex(({ id }) => id === "sign");
    const bend = played.motion.bodies[sign]!.rig.coordinates.findIndex(({ of }) => of === "bend");
    for (const second of [1, 1.8]) for (const side of ["left", "right"] as const) {
      const arm = played.reader.read({ second, side, rates: true }).bodies[sign]!;
      assert.equal(arm.type, "present");
      assertNear(arm.values[bend]!, -80, `shake level at ${second} ${side}`, 1e-9);
      assertNear(arm.rates![bend]!, 10 * Math.PI / 0.8, `shake rate at ${second} ${side}`, 1e-8);
    }
    for (const time of [0.9, 1.5, 2.4]) {
      const { position, rotation: { x, y, z, w } } = played.frame("eye", "tip", time, "left");
      const { position: target } = played.frame("arm", "tip", time, "left");
      const axis = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)] as const;
      const way = [target.x - position.x, target.y - position.y, target.z - position.z] as const;
      const angle: number = (AutoMovieGeometryMath.acos((axis[0] * way[0] + axis[1] * way[1] + axis[2] * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
      assert.ok(angle <= 2.5, `${angle} degrees at ${time}`);
    }
  });

  test("a stroke of joints alone comes and passes without a place", (): void => {
    const nods = (value: number) => ({ arrives: 0.4, lasts: 0, places: [], shape: [{ coordinate: lift, value }], shakes: [] });
    const played = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "sign", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionGesture.gesture({
        id: "nods", from: STAGE_START, stance: UNSTATED, aims: [], returns: [], strokes: [nods(20), nods(40)],
      })],
    });
    assertNear(played.second("nods/end"), 0.8, "end");
    for (const [time, value] of [[0.4, 20], [0.8, 40]] as const) assertNear(played.value("sign", "lift", time), value, `nod at ${time}`, 0.51);
  });

  test("gesture observes a stated stance with bearings", (): void => {
    const target: IAutoMovieVector3 = { x: 0.1, y: 0.9, z: 0.5 };
    const played = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionGesture.gesture({
        id: "held", from: STAGE_START,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] },
        aims: [], returns: [],
        strokes: [{ arrives: 0.6, lasts: 0.3, places: [{ end: onPart("arm", "tip"), target: worldAt(target), stance: UNSTATED }], shape: [], shakes: [] }],
      })],
    });
    assertRootBearing(played, "held", "arm", 0);
    assertNear(played.second("held/stroke0"), 0.6, "stroke0");
    assertNear(distanceOf(played.frame("arm", "tip", 0.75).position, target), 0, "target met with stated stance");
  });
});
