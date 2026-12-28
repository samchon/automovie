import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieStagingBody } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ZERO } from "../../internal/statement/ZERO";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { placeAthlete } from "../../internal/test/staging/placeAthlete";
import { placeBox } from "../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { tilted } from "../../internal/whole-body/tilted";
import { AutoMovieMotionMount } from "./AutoMovieMotionMount";

useStageCompiler();

const { actOf, aside, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

const SEAT_HOLD: IAutoMovieDirections = { ...tilted(50), x: bounded(0.06), y: ZERO, z: bounded(0.06), turnY: bounded(20) };
const FOOT_HOLD: IAutoMovieDirections = { ...tilted(15), x: bounded(0.06), y: ZERO, z: bounded(0.06), turnY: bounded(30) };

/** Athlete with floor/seat sites and right-leg capsules for mount clearance; unused right arm omitted. */
function rider(who: Who, start?: { readonly x: number; readonly y: number; readonly spread: number }): IAutoMovieStagingBody {
  const base = placeAthlete(who, "m-average", "floor");
  if (base.rig.type !== "rig") throw new Error("expected inline rig");
  const drop = (name: string): boolean => /^(rightUpperArm|rightLowerArm|rightHand|rightPalm|rightKnuckles|neck|head)/.test(name);
  const legSolids = new Set(["rightUpperLeg", "rightLowerLeg", "rightFoot"]);
  const links = base.rig.links.filter(({ id }) => !drop(id)).map((link) => legSolids.has(link.id) ? {
    ...link,
    solids: [{ kind: "capsule" as const, id: `${link.id}Hull`, material: "skin", radius: 0.012, halfLength: 0.06, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: LEVEL } }],
  } : link);
  let nextStart = base.start!;
  if (start !== undefined) {
    const legDrop: number = (start.y - 0.062) / AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(start.spread));
    const bent: number = (AutoMovieGeometryMath.acos(legDrop / (2 * 0.42 * (1750 / 1695))) * 180) / Math.PI;
    nextStart = {
      ...nextStart,
      place: { position: { x: start.x, y: start.y, z: 0 }, rotation: LEVEL },
      values: (["left", "right"] as const).flatMap((side) => {
        const out = side === "left" ? 1 : -1;
        return [
          { of: `${side}UpperLeg`, axis: "abduction", value: out * start.spread },
          { of: `${side}UpperLeg`, axis: "flexion", value: bent },
          { of: `${side}LowerLeg`, value: 2 * bent },
          { of: `${side}Foot`, axis: "inversion", value: -out * start.spread },
          { of: `${side}Foot`, axis: "flexion", value: bent },
        ];
      }),
    };
  }
  return aside(who, {
    ...base,
    start: nextStart,
    rig: {
      ...base.rig,
      channels: [],
      symmetries: [],
      links,
      joints: (base.rig.joints ?? []).filter(({ child }) => !drop(child)),
      sites: (base.rig.sites ?? []).filter(({ id }) => !drop(id)),
    },
  });
}

describe("Mount templates under a manner", (): void => {
  test("mount varies its beat durations under a manner while bringing the rider astride the bench", (): void => {
    const benchTop: number = 0.74;
    const benchX: number = -0.28;
    const bench = (who: Who) => placeBox({ id: `bench-${who}`, half: { x: 0.04, y: benchTop / 2, z: 0.22 }, mass: null, at: placed(who, { x: benchX, y: benchTop / 2, z: -0.05 }) });
    const passes = { behind: { out: 0.35, up: 0.25, ahead: -0.55 }, over: { out: -0.3, up: 0.25, ahead: -0.45 } } as const;
    checkVaried({
      seconds: 3.4,
      props: [ground, ...PAIR.map(bench)],
      body: (who) => rider(who),
      act: (who, { holds, behind, over, planted, seated }) => [AutoMovieMotionMount.mount({
        id: actOf(who), from: STAGE_START, body: who, on: onPart(`bench-${who}`, "top"), side: "left",
        holds: [{ a: shifted(onPart(`bench-${who}`, "top"), { x: 0.24, y: 0.22, z: 0.26 }), b: onPart(who, "leftPalm"), hold: OPEN }],
        step: null,
        rests: { a: { type: "projected", from: shifted(onPart(`bench-${who}`, "top"), { x: -0.26, z: 0 }), onto: ["ground"] }, b: onPart(who, "rightSole"), hold: FOOT_HOLD },
        passes, clears: 0.02, mount: `bench-${who}`, seatHold: SEAT_HOLD,
        times: { holds, behind, over, planted, seated },
      })],
      numbers: {
        holds: span(0.8, "begin", "holds"),
        behind: span(0.45, "holds", "behind"),
        over: span(0.4, "behind", "over"),
        planted: span(0.45, "over", "planted"),
        seated: span(0.45, "planted", "seated"),
      },
      holds: (played, who) => {
        const seated: number = secondOf(played, who, "seated");
        const end: number = secondOf(played, who, "end");
        assertNear(played.frame(who, "seat", seated, "left").position.y, benchTop, `${who} seated height`);
        assertNear(played.frame(who, "rightSole", seated, "left").position.y, 0, `${who} right sole on ground`);
        assertNear(played.frame(who, "leftSole", end, "left").position.y, 0, `${who} left sole on ground`);
      },
    });
  });

  test("dismount varies its beat durations under a manner while bringing the rider back to standing", (): void => {
    const benchTop: number = 0.74;
    const spread: number = 10;
    const bench = (who: Who) => placeBox({ id: `bench-${who}`, half: { x: 0.04, y: benchTop / 2, z: 0.22 }, mass: null, at: placed(who, { x: 0, y: benchTop / 2, z: -0.05 }) });
    const passes = { behind: { out: 0.35, up: 0.25, ahead: -0.55 }, over: { out: -0.3, up: 0.25, ahead: -0.45 } } as const;
    checkVaried({
      seconds: 3.4,
      props: [ground, ...PAIR.map(bench)],
      body: (who) => rider(who, { x: 0, y: benchTop + 0.093, spread }),
      act: (who, { rises, over, behind, down, stands }) => [AutoMovieMotionMount.dismount({
        id: actOf(who), from: STAGE_START, body: who, on: onPart(`bench-${who}`, "top"), side: "left",
        holds: [{ a: shifted(onPart(`bench-${who}`, "top"), { x: 0.24, y: 0.22, z: 0.26 }), b: onPart(who, "leftPalm"), hold: OPEN }],
        step: null,
        rests: { a: { type: "projected", from: shifted(onPart(`bench-${who}`, "top"), { x: -0.24, z: 0 }), onto: ["ground"] }, b: onPart(who, "rightSole"), hold: FOOT_HOLD },
        passes, clears: 0.02, mount: `bench-${who}`, seatHold: SEAT_HOLD, footHold: FOOT_HOLD,
        onto: ["ground"],
        landing: { out: 0.32, otherAhead: -0.08, hipsAhead: 0 },
        times: { rises, over, behind, down, stands },
      })],
      numbers: {
        rises: span(0.45, "begin", "rises"),
        over: span(0.45, "rises", "over"),
        behind: span(0.4, "over", "behind"),
        down: span(0.5, "behind", "down"),
        stands: span(0.45, "down", "stands"),
      },
      holds: (played, who) => {
        const down: number = secondOf(played, who, "down");
        const stands: number = secondOf(played, who, "stands");
        assertNear(played.frame(who, "rightSole", down, "left").position.y, 0, `${who} right sole lands`);
        assertNear(played.frame(who, "leftSole", stands, "left").position.y, 0, `${who} left sole stays`);
      },
    });
  });
});
