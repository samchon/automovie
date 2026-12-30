import type { IAutoMovieDirections } from "@automovie/interface";
import { describe, test } from "vitest";

import { ZERO } from "../../internal/statement/ZERO";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../internal/test/staging/assertActJoins";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeRider } from "../../internal/test/staging/placeRider";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { tilted } from "../../internal/whole-body/tilted";
import { AutoMovieMotionMount } from "./AutoMovieMotionMount";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

const SEAT_HOLD: IAutoMovieDirections = { ...tilted(50), x: bounded(0.06), y: ZERO, z: bounded(0.06), turnY: bounded(20) };
const FOOT_HOLD: IAutoMovieDirections = { ...tilted(15), x: bounded(0.06), y: ZERO, z: bounded(0.06), turnY: bounded(30) };

describe("Mount templates under a manner", (): void => {
  test("a rider steps up, sits on both rests and steps down to the ground", () => {
    const on = onPart("bench", "top");
    const bench = placeBox({ id: "bench", half: { x: 0.04, y: 0.37, z: 0.22 }, mass: null, at: { x: -0.28, y: 0.37, z: -0.05 } });
    const rests = (["left", "right"] as const).map((side) => placeBox({
      id: `${side}Step`, half: { x: 0.06, y: 0.02, z: 0.12 }, mass: null,
      at: { x: -0.28 + (side === "left" ? 0.22 : -0.22), y: 0.14, z: -0.05 },
    }));
    const astride = {
      body: "named", on, side: "left", clears: 0.02, mount: "bench", seatHold: SEAT_HOLD,
      holds: [{ a: shifted(on, { x: 0.24, y: 0.22, z: 0.26 }), b: onPart("named", "leftPalm"), hold: OPEN }],
      step: { a: onPart("leftStep", "top"), b: onPart("named", "leftSole"), hold: FOOT_HOLD },
      rests: { a: onPart("rightStep", "top"), b: onPart("named", "rightSole"), hold: FOOT_HOLD },
      passes: { behind: { out: 0.35, up: 0.25, ahead: -0.55 }, over: { out: -0.3, up: 0.25, ahead: -0.45 } },
    } as const;
    const played = playActs({
      seconds: 9.5, bodies: [ground, bench, ...rests, placeRider("named")],
      statements: [
        AutoMovieMotionMount.mount({
          ...astride, id: "on", from: STAGE_START, until: { type: "instant", id: "off/begin" },
          times: { holds: 0.8, steps: 0.8, rises: 0.8, behind: 0.416, over: 0.32, planted: 0.416, seated: 0.448 },
        }),
        AutoMovieMotionMount.dismount({
          ...astride, id: "off", from: { type: "instant", id: "on/end", offset: 0.3 }, onto: ["ground"], footHold: FOOT_HOLD,
          landing: { out: 0.42, otherAhead: -0.12, sideAhead: 0.12, hipsAhead: 0 },
          times: { rises: 1, over: 0.6, behind: 0.48, down: 0.72, lands: 0.6, stands: 0.6 },
        }),
      ],
    });
    assertActJoins(played, "named", [null, "seat", "leftPalm", "leftSole", "rightSole"], [
      "on/holds", "on/steps", "on/rises", "on/behind", "on/over", "on/planted", "on/seated",
      "off/begin", "off/rises", "off/over", "off/behind", "off/down", "off/lands", "off/stands",
    ]);
    const height = (part: string, beat: string, y: number) =>
      assertNear(played.frame("named", part, played.second(beat), "left").position.y, y, `${part} at ${beat}`, 0.001);
    for (const beat of ["on/seated", "off/begin"]) {
      height("seat", beat, 0.74);
      height("leftSole", beat, 0.16);
      height("rightSole", beat, 0.16);
    }
    height("leftSole", "on/steps", 0.16);
    height("rightSole", "on/planted", 0.16);
    height("rightSole", "off/down", 0);
    height("leftSole", "off/lands", 0);
    for (const foot of ["leftSole", "rightSole"]) height(foot, "off/stands", 0);
  });

  test("mount varies its beat durations under a manner while bringing the rider astride the bench", (): void => {
    const benchTop: number = 0.74;
    const benchX: number = -0.28;
    const bench = (who: Who) => placeBox({ id: `bench-${who}`, half: { x: 0.04, y: benchTop / 2, z: 0.22 }, mass: null, at: placed(who, { x: benchX, y: benchTop / 2, z: -0.05 }) });
    const passes = { behind: { out: 0.35, up: 0.25, ahead: -0.55 }, over: { out: -0.3, up: 0.25, ahead: -0.45 } } as const;
    checkVaried({
      seconds: 3.4,
      props: [ground, ...PAIR.map(bench)],
      body: (who) => placeRider(who),
      cut: ["behind", "over", "rightSole"],
      act: (who, { holds, behind, over, planted, seated }, stop) => [AutoMovieMotionMount.mount({
        ...stop, id: actOf(who), from: STAGE_START, body: who, on: onPart(`bench-${who}`, "top"), side: "left",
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
        assertActJoins(played, who, [null, "seat", "leftSole", "rightSole", "leftPalm"],
          ["holds", "behind", "over", "planted", "seated"].map((beat) => `${actOf(who)}/${beat}`));
        assertNear(played.frame(who, "seat", seated, "left").position.y, benchTop, `${who} seated height`);
        assertNear(played.frame(who, "rightSole", seated, "left").position.y, 0, `${who} right sole on ground`);
        assertNear(played.frame(who, "leftSole", end, "left").position.y, 0, `${who} left sole on ground`);
      },
    });
  });

  test("dismount varies its beat durations under a manner while bringing the rider back to standing", (): void => {
    const benchTop: number = 0.74;
    const bench = (who: Who) => placeBox({ id: `bench-${who}`, half: { x: 0.04, y: benchTop / 2, z: 0.22 }, mass: null, at: placed(who, { x: 0, y: benchTop / 2, z: -0.05 }) });
    const passes = { behind: { out: 0.35, up: 0.25, ahead: -0.55 }, over: { out: -0.3, up: 0.25, ahead: -0.45 } } as const;
    checkVaried({
      seconds: 3.4,
      props: [ground, ...PAIR.map(bench)],
      body: (who) => placeRider(who, "astride"),
      cut: ["over", "behind", "rightSole"],
      act: (who, { rises, over, behind, down, stands }, stop) => [AutoMovieMotionMount.dismount({
        ...stop, id: actOf(who), from: STAGE_START, body: who, on: onPart(`bench-${who}`, "top"), side: "left",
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
        assertActJoins(played, who, [null, "seat", "leftSole", "rightSole", "leftPalm"],
          ["rises", "over", "behind", "down", "stands"].map((beat) => `${actOf(who)}/${beat}`));
        assertNear(played.frame(who, "rightSole", down, "left").position.y, 0, `${who} right sole lands`);
        assertNear(played.frame(who, "leftSole", stands, "left").position.y, 0, `${who} left sole stays`);
      },
    });
  });
});
