import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { rateAt } from "../../../internal/test/staging/rateAt";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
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
    for (const body of ["arm", "sign", "eye"]) assertActJoins(played, body, ["tip"], ["signs/stroke0", "signs/left0", "signs/stroke1", "signs/end"]);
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

  test.each([undefined, 0, 0.2])("a stroke of joints alone stops or passes with overlap %s", (overlap): void => {
    const approach = overlap === undefined ? {} : { overlap };
    const nods = (value: number) => ({ arrives: 0.4, lasts: 0, places: [], shape: [{ coordinate: lift, value }], shakes: [] });
    const played = playActs({
      seconds: 1.8, bodies: [placeReacher({ id: "sign", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionGesture.gesture({
        id: "nods", from: STAGE_START, stance: UNSTATED, aims: [], returns: [], strokes: [nods(20), { ...nods(40), ...approach }, { ...nods(60), ...approach }],
      })],
    });
    assertNear(played.second("nods/end"), 1.2, "end");
    for (const [time, value] of [[0.4, 20], [0.8, 40], [1.2, 60]] as const) assertNear(played.value("sign", "lift", time), value, `nod at ${time}`, 0.51);
    // The first stroke reverses direction. Only the second can be passed in motion.
    assertActJoins(played, "sign", [null, "tip"], ["nods/stroke0", "nods/stroke1", "nods/end"]);
    const joint = played.motion.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "lift");
    for (const side of ["left", "right"] as const) {
      // A one-sided difference includes acceleration even when the instantaneous rate vanishes.
      const reversal = played.reader.read({ second: played.second("nods/stroke0"), side, rates: true }).bodies[0]!;
      assert.equal(reversal.type, "present");
      assertNear(reversal.rates![joint]!, 0, `reversal from the ${side}`, 1e-8);
      const rate = rateAt(played, "sign", "lift", 0.8, side);
      if (overlap === 0.2) assert.ok(rate > 10, `it passes from the ${side} at ${rate} degrees per second`);
      else assertNear(rate, 0, `it stops from the ${side} without overlap`, 1e-8);
    }
  });

  test("a place can stop its hand while the other passes through the same stroke", (): void => {
    const arms = [["moving", 0], ["stopping", 2]] as const;
    const target = (base: number, x: number) => ({ x: base + x, y: 0.9, z: 0.5 });
    const stroke = (x: number, lasts: number): AutoMovieMotionGesture.IStroke => ({
      arrives: 0.5, lasts, shape: [], shakes: [], overlap: 0.2,
      places: arms.map(([body, base]) => ({
        end: onPart(body, "tip"), target: worldAt(target(base, x)), stance: UNSTATED,
        ...(body === "stopping" ? { approach: { overlap: 0 } } : {}),
      })),
    });
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: arms.map(([id, x]) => placeReacher({ id, length: 0.5, at: { x, y: 0, z: 0 } })),
      statements: [AutoMovieMotionGesture.gesture({
        id: "draw", from: STAGE_START, stance: UNSTATED, aims: [], returns: [],
        strokes: [stroke(0.1, 0), stroke(0.2, 0.2), stroke(0.3, 0)],
      })],
    });
    for (const [body, base] of arms) {
      assertActJoins(played, body, ["tip"], ["draw/stroke0", "draw/stroke1", "draw/left1", "draw/stroke2"]);
      for (const [second, x] of [[0.5, 0.1], [1, 0.2], [1.2, 0.2], [1.7, 0.3]] as const) {
        for (const side of ["left", "right"] as const) {
          const where = `${body} at ${second} from the ${side}`;
          assertNear(distanceOf(played.frame(body, "tip", second, side).position, target(base, x)), 0, where);
          const speed = velocityAt(played, body, "tip", second, side);
          if (body === "moving" && second === 0.5) assert.ok(speed.x > 0.001, `${where} moves at ${speed.x} m/s`);
          else assertNear(AutoMovieGeometryMath.hypot(speed.x, speed.y, speed.z), 0, where);
        }
      }
    }
  });

  test("a body on its base keeps its balance and its stated joints through a gesture", (): void => {
    const base = armBase("waves");
    const target: IAutoMovieVector3 = { x: 0.1, y: 0.9, z: 0.5 };
    const back: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.45 };
    const played = playActs({
      seconds: 2, bodies: [
        base.mount(placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } })), base.floor,
        placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionGesture.gesture({
        id: "waves", from: STAGE_START, aims: [],
        stance: {
          ...UNSTATED, balanced: base.balanced, bearings: [base.bearing],
          joints: [{ body: "member", ramp: 0.6, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "bend", value: -60 }] }] }],
        },
        strokes: [{ arrives: 0.6, lasts: 0.3, places: [{ end: onPart("one", "tip"), target: worldAt(target), stance: UNSTATED }], shape: [], shakes: [] }],
        returns: [{ end: onPart("one", "tip"), target: worldAt(back), arrives: 0.6, stance: UNSTATED }],
      })],
    });
    base.check(played);
    assertNear(played.value("member", "bend", 0.6), -60, "the joint of the stance at the first stroke", 0.5);
    for (const second of [0.6, 0.75, 0.9]) assertNear(distanceOf(played.frame("one", "tip", second, "left").position, target), 0, `it stands there at ${second}`);
    assertNear(distanceOf(played.frame("one", "tip", 1.5).position, back), 0, "it is back");
    for (const body of ["one", "member"]) assertActJoins(played, body, [null, "tip"], ["waves/stroke0", "waves/left0", "waves/end"]);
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
