import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";

useStageCompiler();

const PAIR = ["named", "beside"] as const;

const MASS: IAutoMovieRigLink["mass"] = { mass: 0.2, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN };

function gimbal(id: string, parent: string, child: string, position: IAutoMovieVector3, limit: number): IAutoMovieRigJoint {
  return {
    id, parent, child, frame: { position, rotation: LEVEL },
    motion: {
      type: "axes",
      axes: [
        { id: "twist", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -limit, most: limit }, rest: 0 },
        { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -limit, most: limit }, rest: 0 },
      ],
    },
  };
}

/** Minimal rig with neck, head and two eyes whose +Z axes point forward. */
function gazerRig(id: string): IAutoMovieRig {
  return {
    type: "rig", id,
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "neck", mass: MASS, solids: [] },
      { id: "head", mass: MASS, solids: [] },
      { id: "leftEye", mass: MASS, solids: [] },
      { id: "rightEye", mass: MASS, solids: [] },
    ],
    joints: [
      gimbal("neck", "base", "neck", { x: 0, y: 1.4, z: 0 }, 30),
      gimbal("head", "neck", "head", { x: 0, y: 0.1, z: 0 }, 60),
      gimbal("leftEye", "head", "leftEye", { x: -0.03, y: 0.05, z: 0.08 }, 45),
      gimbal("rightEye", "head", "rightEye", { x: 0.03, y: 0.05, z: 0.08 }, 45),
    ],
    sites: [],
  };
}

function gazer(who: checkVaried.Who): IAutoMovieStagingBody {
  return checkVaried.aside(who, {
    id: who, rig: gazerRig(`gazer-${who}`), fixed: true,
    start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
  });
}

/** Degrees by which the +Z axis of a site misses the middle of a target box. */
function missZ(played: IPlayedActs, body: string, part: string, target: string, second: number): number {
  const { position, rotation: { x, y, z, w } } = played.frame(body, part, second);
  const { position: aim } = played.frame(target, "middle", second);
  const dx = aim.x - position.x;
  const dy = aim.y - position.y;
  const dz = aim.z - position.z;
  const zx = 2 * (x * z + y * w);
  const zy = 2 * (y * z - x * w);
  const zz = 1 - 2 * (x * x + y * y);
  const cos = Math.max(-1, Math.min(1, (zx * dx + zy * dy + zz * dz) / AutoMovieGeometryMath.hypot(dx, dy, dz)));
  return (AutoMovieGeometryMath.acos(cos) * 180) / Math.PI;
}

describe("Attention under a manner", (): void => {
  test("eyes varies its arrival and hold times under a manner while keeping both eyes on target", (): void => {
    checkVaried({
      seconds: 1.8, gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `target-${who}`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: checkVaried.placed(who, { x: 0.5, y: 1.7, z: 2 }) })),
      body: gazer,
      act: (who, { arrives, lasts }) => [AutoMovieMotionAttention.eyes({
        id: checkVaried.actOf(who), from: STAGE_START, body: who, toward: onPart(`target-${who}`, "middle"), arrives, lasts,
      })],
      numbers: {
        arrives: checkVaried.span(0.4, "begin", "arrival"),
        lasts: checkVaried.span(0.6, "arrival", "end"),
      },
      holds: (played, who) => {
        const arrival: number = checkVaried.secondOf(played, who, "arrival");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const eye of ["leftEye", "rightEye"] as const) {
          for (const second of [arrival, end]) {
            assert.ok(missZ(played, who, eye, `target-${who}`, second) <= 1.5, `${who} ${eye} at ${second}`);
          }
        }
      },
    });
  });
});
