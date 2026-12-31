import { AutoMovieGeometryMath } from "@automovie/geometry";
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
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionFace } from "./AutoMovieMotionFace";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SLIDES: IAutoMovieDirections = { ...OPEN, x: { type: "open" }, z: { type: "open" } };
const arm = (id: Who) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) });
const tables = () => PAIR.map((who) => placeBox({ id: `table of ${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: placed(who, { x: 0, y: 0.3, z: 0.65 }) }));

describe("Face tasks under a manner", (): void => {
  test("a manner draws when a thing is shown, how long it stays and when it goes back", (): void => {
    const [place, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.5 }, { x: 0.1, y: 0.8, z: 0.4 }];
    checkVaried({
      seconds: 3, gravity: 0, body: arm,
      props: PAIR.flatMap((who) => [
        placeReacher({ id: `helps-${who}`, length: 0.5, at: placed(who, { x: 0, y: 0, z: 1.1 }), facing: 180 }),
        placeReacher({ id: `eye-${who}`, length: 0.2, at: placed(who, { x: -0.9, y: 0, z: 0.2 }) }),
      ]),
      numbers: { arrives: span(0.8, "begin", "shown"), lasts: span(0.6, "shown", "leaves"), returns: span(0.6, "leaves", "end") },
      cut: ["begin", "shown", "tip"],
      act: (who, { arrives, lasts, returns }, stop) => [AutoMovieMotionFace.present({
        ...stop, id: actOf(who), from: STAGE_START, arrives, lasts, stance: UNSTATED, works: [],
        helps: [{ a: onPart(who, "tip"), b: onPart(`helps-${who}`, "tip"), hold: OPEN }],
        aims: [{ frame: onPart(`eye-${who}`, "tip"), axis: { x: 0, y: 1, z: 0 }, toward: onPart(who, "tip"), within: 2, arrives: 0.6 }],
        shows: { type: "placed", end: onPart(who, "tip"), target: worldAt(placed(who, place)) },
        returns: [{ end: onPart(who, "tip"), target: worldAt(placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      holds: (played, who) => {
        const shown = secondOf(played, who, "shown");
        const leaves = secondOf(played, who, "leaves");
        for (const body of [who, `helps-${who}`, `eye-${who}`])
          assertActJoins(played, body, ["tip"], ["shown", "leaves", "end"].map((name) => `${actOf(who)}/${name}`));
        for (const second of [0.6, shown, (shown + leaves) / 2, leaves]) {
          const target = played.frame(who, "tip", second, "left").position;
          if (second >= shown)
            assertNear(distanceOf(played.frame(`helps-${who}`, "tip", second, "left").position, target), 0, `second end of ${who} at ${second}`);
          const { position, rotation: { x, y, z, w } } = played.frame(`eye-${who}`, "tip", second, "left");
          const dx = target.x - position.x, dy = target.y - position.y, dz = target.z - position.z;
          const dot = 2 * (x * y - z * w) * dx + (1 - 2 * (x * x + z * z)) * dy + 2 * (y * z + x * w) * dz;
          assert.ok(dot >= AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(2.5)) * AutoMovieGeometryMath.hypot(dx, dy, dz), `aim of ${who} at ${second}`);
        }
        for (const moment of ["shown", "leaves"])
          assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, moment), "left").position, placed(who, place)), 0, `${who} holds at ${moment}`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "end"), "left").position, placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("a manner draws the beats of striking a match, and it slides, lights and goes back all the same", (): void => {
    const [lit, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.5 }, { x: 0.1, y: 0.8, z: 0.4 }];
    checkVaried({
      seconds: 4, body: arm,
      props: [...tables(), ...PAIR.map((who) => placeReacher({ id: `other-${who}`, length: 0.5, at: placed(who, { x: 0.6, y: 0, z: 0 }) }))],
      numbers: { arrives: span(0.8, "begin", "contact"), takes: span(0.3, "contact", "struck"), carries: span(0.6, "struck", "lit"), burns: span(0.5, "lit", "leaves"), returns: span(0.6, "out", "end") },
      cut: ["contact", "struck", "tip"],
      act: (who, { arrives, takes, carries, burns, returns }, stop) => [AutoMovieMotionFace.strikeMatch({
        ...stop, id: actOf(who), from: STAGE_START, arrives, takes, burns, stance: UNSTATED,
        holds: [{ end: onPart(`other-${who}`, "tip"), target: worldAt(placed(who, { x: 0.5, y: 0.8, z: 0.5 })), stance: UNSTATED }],
        shakes: {
          on: [{ type: "frame", frame: onPart(who, "tip"), in: { type: "world" }, move: { x: 1, y: 0, z: 0 } }], ramp: 0.1, lasts: 0.4,
          law: { type: "wave", period: 0.2, sines: [{ amplitude: 0.02, phase: 0 }] },
        },
        strikes: {
          a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), hold: SLIDES,
          way: { points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
        },
        carries: { end: onPart(who, "tip"), target: worldAt(placed(who, lit)), arrives: carries, stance: UNSTATED },
        returns: [{ end: onPart(who, "tip"), target: worldAt(placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "contact"), "left").position, placed(who, { x: -0.1, y: 0.6, z: 0.65 })), 0, `${who} contacts strip`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "struck"), "left").position, placed(who, { x: 0, y: 0.6, z: 0.65 })), 0, `${who} finishes strike`);
        const contact = secondOf(played, who, "contact");
        const struck = secondOf(played, who, "struck");
        const leaves = secondOf(played, who, "leaves");
        for (const second of [contact, (contact + struck) / 2, struck])
          assertNear(distanceOf(played.frame(`other-${who}`, "tip", second, "left").position, placed(who, { x: 0.5, y: 0.8, z: 0.5 })), 0, `other end of ${who} at ${second}`);
        assertNear(secondOf(played, who, "out") - leaves, 0.4, "two cycles after the burn");
        for (const [offset, x] of [[0.15, -0.02], [0.25, 0.02]] as const)
          assertNear(played.frame(who, "tip", leaves + offset).position.x, placed(who, lit).x + x, `shake of ${who} at ${offset}`);
        assertActJoins(played, who, ["tip"], ["contact", "struck", "lit", "leaves", "out", "end"].map((name) => `${actOf(who)}/${name}`));
        for (const moment of ["lit", "leaves"])
          assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, moment), "left").position, placed(who, lit)), 0, `${who} holds lit at ${moment}`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "end"), "left").position, placed(who, back)), 0, `${who} returns`);
      },
    });
  });
});
