import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { facing } from "../../../internal/statement/facing";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionWorkout } from "./AutoMovieMotionWorkout";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SPREAD = { distance: 0.001, angle: 1 };

describe("A set of repetitions", (): void => {
  test("a body goes down and up along a rail on ends that keep their places", (): void => {
    const root = (y: number) => ({ frame: onPart("body"), in: { type: "world" } as const, place: { y }, spread: SPREAD });
    const played = playActs({
      seconds: 3.4,
      bodies: [
        placeBox({ id: "ground", half: { x: 1, y: 0.05, z: 1 }, mass: null, at: { x: 0, y: -0.05, z: 0 } }),
        placeBox({ id: "rail", half: { x: 0.015, y: 0.3, z: 0.015 }, mass: null, at: { x: 0.135, y: 0.58, z: 0 } }),
        placeWalker({ id: "body", legs: 2, height: 0.52, speed: 0 }),
      ],
      statements: [AutoMovieMotionWorkout.workout({
        id: "squats", from: STAGE_START, returns: [],
        holds: [{ a: onPart("rail", "middle"), b: onPart("body", "flank0"), hold: { ...OPEN, x: { type: "held", value: -0.035 }, y: { type: "open" } } }],
        set: {
          period: { least: 1, most: 1 }, count: 3,
          parts: [{
            id: "body", phase: 0, contacts: [], joints: [],
            positions: [{ name: "low", share: 0.5, root: root(0.44), named: [], bends: [] }, { name: "high", share: 1, root: root(0.52), named: [], bends: [] }],
          }],
        },
        stance: {
          ...UNSTATED,
          bearings: ["foot0", "foot1"].map((foot) => ({
            type: "on" as const,
            end: onPart("body", foot),
            on: onPart("ground", "top"),
            hold: { ...keptFrom(STAGE_START), ...OPEN },
            since: STAGE_START,
            until: { type: "instant", id: "squats/end" },
          })),
        },
      })],
    });
    for (const [name, second] of [["starts", 0], ["worked", 3], ["end", 3]] as const) assertNear(played.second(`squats/${name}`), second, name);
    for (const pass of [0, 1, 2]) {
      assertNear(played.second(`squats/way/set/way/low${pass}`), pass + 0.5, `low of pass ${pass}`);
      assertNear(played.frame("body", null, pass + 0.5).position.y, 0.44, `root is low in pass ${pass}`, 0.002001);
      assertNear(played.frame("body", null, pass + 1).position.y, 0.52, `root is high after pass ${pass}`, 0.002001);
    }
    for (const second of [0, 0.3, 0.5, 1.2, 2.5, 3]) {
      const [flank, ...feet] = ["flank0", "foot0", "foot1"].map((site) => played.frame("body", site, second).position);
      assertNear(AutoMovieGeometryMath.hypot(flank!.x - 0.1, flank!.z), 0, `the rail at ${second}`);
      feet.forEach((foot, index) => assertNear(distanceOf(foot, { x: index === 0 ? 0.1 : -0.1, y: 0, z: 0 }), 0, `foot ${index} at ${second}`));
    }
  });

  test("a weight is taken at the start, raised in every pass and let go at the end", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
    const bottom = (y: number) => ({ frame: onPart("weight", "bottom"), in: { type: "world" } as const, place: { x: 0, y, z: 0.65 }, spread: SPREAD });
    const lies = { a: onPart("weight", "bottom"), b: facing(onPart("table", "top")), lead: 0, stance: UNSTATED } as const;
    const played = playActs({
      seconds: 3.4,
      bodies: [
        placeBox({ id: "table", half: { x: 0.3, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } }),
        placeBox({ id: "weight", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 0.64, z: 0.65 } }),
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
      ],
      statements: [
        AutoMovieMotionContact.hold({ ...lies, id: "lies", from: STAGE_START, lasts: { type: "instant", id: "lifts/starts" } }),
        AutoMovieMotionWorkout.workout({
          id: "lifts", from: STAGE_START, arrives: 0.6, stance: UNSTATED,
          holds: [{ a: onPart("arm", "tip"), b: onPart("weight", "top"), hold: OPEN }],
          set: {
            period: { least: 1, most: 1 }, count: 2,
            parts: [{
              id: "weight", phase: 0, contacts: [], joints: [],
              positions: [{ name: "high", share: 0.4, until: 0.5, root: null, named: [bottom(0.8)], bends: [] }, { name: "low", share: 1, root: null, named: [bottom(0.6)], bends: [] }],
            }],
          },
          returns: [{ end: onPart("arm", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
        }),
        AutoMovieMotionContact.hold({ ...lies, id: "lies again", from: { type: "instant", id: "lifts/worked" }, lasts: null }),
      ],
    });
    for (const [name, second] of [["starts", 0.6], ["worked", 2.6], ["end", 3.1]] as const) assertNear(played.second(`lifts/${name}`), second, name);
    for (const [second, y] of [[0.3, 0.6], [1, 0.8], [1.1, 0.8], [1.6, 0.6], [2, 0.8], [2.6, 0.6], [3.3, 0.6]] as const) {
      assertNear(distanceOf(played.frame("weight", "bottom", second).position, { x: 0, y, z: 0.65 }), 0, `weight at ${second}`, 0.002001);
    }
    for (const second of [0.6, 1.3, 2, 2.5]) assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("weight", "top", second).position), 0, `grip at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 3.1).position, back), 0, "back");
  });
});
