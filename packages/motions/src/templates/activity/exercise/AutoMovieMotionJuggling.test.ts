import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { REACHER_HEIGHT } from "../../../internal/test/staging/REACHER_HEIGHT";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionJuggling } from "./AutoMovieMotionJuggling";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const ballTop = { type: "offset" as const, from: onPart("ball", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: STILL } };

describe("Things that are thrown and caught", (): void => {
  test("a thing flies from end to end and back in every pass, as high as its time in the air asks for", (): void => {
    // Both bars of an arm rise and fall by 40 degrees, so its tip is as high as the joint that lifts it.
    const place = (x: number): IAutoMovieVector3 => ({ x, y: REACHER_HEIGHT, z: AutoMovieGeometryMath.cos((40 * Math.PI) / 180) });
    const holds = (arm: string) => ({ a: onPart(arm, "tip"), b: ballTop, hold: OPEN, lead: 1 });
    const stays = (arm: string, x: number) => ({ end: onPart(arm, "tip"), target: worldAt(place(x)), share: 0, until: 1, sets: null });
    const played = playActs({
      seconds: 3.3,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0.3, y: 0, z: 0 } }), placeReacher({ id: "other", length: 0.5, at: { x: -0.3, y: 0, z: 0 } }),
        placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: { ...place(0.3), y: REACHER_HEIGHT - 0.05 } }),
      ],
      statements: [AutoMovieMotionJuggling.juggle({
        id: "juggles", from: STAGE_START, prepares: 0.4, lasts: 0.3, stance: UNSTATED, before: [holds("one")], after: [holds("one")],
        pattern: {
          places: [stays("one", 0.3), stays("other", -0.3)], period: { least: 1.2, most: 1.2 }, count: 2,
          touches: [{ ...holds("one"), from: 0, to: 0.25, sets: null }, { ...holds("other"), from: 0.5, to: 0.75, sets: null }],
        },
      })],
    });
    for (const [name, second] of [["thrown", 0.4], ["caught", 2.8], ["end", 3.1]] as const) assertNear(played.second(`juggles/${name}`), second, name);
    const ball = (second: number): IAutoMovieVector3 => played.frame("ball", "top", second).position;
    const heldAt = (x: number): IAutoMovieVector3 => ({ ...place(x), y: REACHER_HEIGHT - 0.02 });
    for (const second of [0, 0.2, 2.9, 3.05]) assertNear(distanceOf(ball(second), heldAt(0.3)), 0, `it is held at ${second}`);
    // Weight alone: a flight of 0.3 s between equal heights rises by g t² / 8.
    const rise: number = (9.81 * (0.3 * 0.3)) / 8;
    for (const begin of [0.4, 1.6]) {
      for (const [later, x] of [[0.1, 0.3], [0.3, 0.3], [0.6, -0.3], [0.8, -0.3]] as const) assertNear(distanceOf(ball(begin + later), heldAt(x)), 0, `it is held at ${begin + later}`);
      for (const later of [0.45, 1.05]) assertNear(distanceOf(ball(begin + later), { ...place(0), y: REACHER_HEIGHT - 0.02 + rise }), 0, `it flies at ${begin + later}`, 0.003);
    }
  });

  test("covers after: [], lasts: null, stated stance, and ends of two bodies", (): void => {
    const place = (x: number): IAutoMovieVector3 => ({ x, y: REACHER_HEIGHT, z: AutoMovieGeometryMath.cos((40 * Math.PI) / 180) });
    const holds = (arm: string) => ({ a: onPart(arm, "tip"), b: ballTop, hold: OPEN, lead: 1 });
    const stays = (arm: string, x: number) => ({ end: onPart(arm, "tip"), target: worldAt(place(x)), share: 0, until: 1, sets: null });
    const played = playActs({
      seconds: 3,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0.3, y: 0, z: 0 } }),
        placeReacher({ id: "other", length: 0.5, at: { x: -0.3, y: 0, z: 0 } }),
        placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: { ...place(0.3), y: REACHER_HEIGHT - 0.05 } }),
      ],
      statements: [AutoMovieMotionJuggling.juggle({
        id: "juggles", from: STAGE_START, prepares: 0.3, lasts: null,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("one"), on: worldAt({ x: 0.3, y: 0, z: 0 }) }] },
        before: [holds("one")], after: [],
        pattern: {
          places: [stays("one", 0.3), stays("other", -0.3)], period: { least: 1.2, most: 1.2 }, count: 2,
          touches: [{ ...holds("one"), from: 0, to: 0.25, sets: null }, { ...holds("other"), from: 0.5, to: 0.75, sets: null }],
        },
      })],
    });
    assertRootBearing(played, "juggles", "one", 0.3);
    assertNear(played.second("juggles/thrown"), 0.3, "thrown");
    assertNear(played.second("juggles/caught"), 2.7, "caught");
    // Both distinct bodies catch and hold the ball during the pattern; after `caught`, `after: []` leaves the ball free.
    assertNear(distanceOf(played.frame("one", "tip", 0.4).position, played.frame("ball", "top", 0.4).position), 0.02, "first body holds");
    assertNear(distanceOf(played.frame("other", "tip", 1).position, played.frame("ball", "top", 1).position), 0.02, "second body catches");
    assert.ok(played.frame("ball", "top", 2.95).position.y < REACHER_HEIGHT - 0.1, "after: [] lets ball fall after caught");
  });
});
