import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPropActs } from "./AutoMovieMotionPropActs";

useStageCompiler();

const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;
const PAIR = ["named", "beside"] as const;

describe("Prop acts under a manner", (): void => {
  test("release varies its release and follow-through times under a manner and detaches cleanly without implicit gravity drop", (): void => {
    checkVaried({
      seconds: 0.9,
      props: PAIR.map((who) => placeBox({ id: `shelf-${who}`, half: { x: 0.02, y: 0.02, z: 0.02 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.98, z: 0 }), pull: 10 })),
      body: (who) => checkVaried.aside(who, placeBox({ id: who, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 1.04, z: 0 } })),
      act: (who, { lets, after }) => [AutoMovieMotionPropActs.release({
        id: checkVaried.actOf(who), from: STAGE_START, lets, after, opens: null, stance: UNSTATED,
        grip: {
          a: { type: "offset", from: onPart(`shelf-${who}`, "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } },
          b: { type: "offset", from: onPart(who, "middle"), by: { position: { x: 0, y: 0.04, z: 0 }, rotation: LEVEL } },
          begin: { over: 0 },
        },
      })],
      numbers: {
        lets: checkVaried.span(0.4, "begin", "open"),
        after: checkVaried.span(0.3, "open", "end"),
      },
      holds: (played, who) => {
        const open: number = checkVaried.secondOf(played, who, "open");
        const id = checkVaried.actOf(who);
        assertActJoins(played, who, ["middle"], [id + "/open", id + "/end"]);
        const path = id + "/way/holds/way/holds";
        const grip = played.motion.relations.findIndex(({ statement }) => statement.path.join("/") === path);
        assert.ok(grip >= 0, path);
        const { interval, a, b } = played.motion.relations[grip]!;
        assert.equal(interval.start, 0);
        assert.equal(interval.end, open);
        assert.ok(a.type === "fixed" && b.type === "fixed");
        assert.equal(played.motion.bodies[a.body]?.id, "shelf-" + who);
        assert.equal(played.motion.bodies[b.body]?.id, who);
        assert.ok(played.reader.read({ second: open, side: "left" }).relations.includes(grip));
        assert.ok(!played.reader.read({ second: open, side: "right" }).relations.includes(grip));
        const { y } = played.frame(who, "middle", open).position;
        for (const time of [0.1, 0.2]) {
          assertNear(played.frame(who, "middle", open + time).position.y, y, `${who} stays at release height ${time} s after release`, 0.001);
        }
      },
    });
  });

  test("pushPull varies its approach, press and recovery times under a manner", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.5 };
    checkVaried({
      seconds: 2.6,
      props: PAIR.map((who) => placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.65 }) })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "contact", "tip"],
      act: (who, { arrives, lasts, recovers }, stop) => [AutoMovieMotionPropActs.pushPull({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives, work: { type: "presses", lasts }, stance: UNSTATED, recovers,
        handles: [{ a: onPart(`table-${who}`, "top"), b: onPart(who, "tip"), hold: OPEN, load: { type: "force", normal: 40 } }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: at(checkVaried.actOf(who) + "/end"), stance: UNSTATED }],
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "contact"),
        lasts: checkVaried.span(0.8, "contact", "release"),
        recovers: checkVaried.span(0.5, "release", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const release: number = checkVaried.secondOf(played, who, "release");
        const end: number = checkVaried.secondOf(played, who, "end");
        const id = checkVaried.actOf(who);
        assertActJoins(played, who, ["tip"], [id + "/contact", id + "/release", id + "/end"]);
        assert.equal(played.second(id + "/way/returns0/begin"), release);
        assert.equal(played.second(id + "/way/returns0/arrival"), end);
        for (const second of [contact, (contact + release) / 2, release]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, checkVaried.placed(who, { x: 0, y: 0.6, z: 0.65 })), 0, `${who} presses at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });
});
