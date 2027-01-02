import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionTravel } from "./AutoMovieMotionTravel";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const PAIR = ["named", "beside"] as const;
const box = (id: string, who: checkVaried.Who, x: number, z: number) =>
  placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: placed(who, { x, y: 0.1, z }) });
const joins = (played: Required<IPlayedActs>, body: string, who: checkVaried.Who, ...moments: readonly string[]): void =>
  assertJoined(played, body, [null], moments.map((moment) => `${actOf(who)}/${moment}`));

/** A body that leads another one, going 0.8 m ahead in 2 s and on when the other act ends. */
const leads = (who: checkVaried.Who) => AutoMovieMotionTravel.go({
  id: `${who} leads`, from: STAGE_START, body: `leader of ${who}`, frame: onPart(`leader of ${who}`),
  marks: [{ at: 0 }, { at: 2, z: 0.8 }], faces: "keyed", lasts: null,
});

describe("AutoMovieMotionTravel under a manner", (): void => {
  test("two travellers keep their bodies through both seeds, their replays and both table rows", () => {
    const made: string[] = [];
    const seen: string[] = [];
    checkVaried({
      seconds: 2, gravity: 0,
      body: (id) => {
        made.push(id);
        return box(id, id, 0, 0);
      },
      numbers: { lasts: span(1.2, "begin", "end") },
      act: (who, { lasts }) => [AutoMovieMotionTravel.go({
        id: actOf(who), from: STAGE_START, body: who, frame: onPart(who),
        marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "along", lasts,
      })],
      holds: (played, who) => {
        seen.push(who);
        assertNear(distanceOf(played.frame(who, null, 1).position, placed(who, { x: 0, y: 0.1, z: 1 })), 0, who);
        joins(played, who, who, "begin", "end");
      },
    });
    assert.deepEqual(seen, Array.from({ length: 6 }, () => PAIR).flat());
    assert.deepEqual(made, PAIR);
  });

  test("a manner varies how long and how far aside a follower does the same as its leader, later by its delay", (): void => {
    const LATER = 0.2;
    const delay = (played: Required<IPlayedActs>, who: checkVaried.Who): number => {
      const path = `${actOf(who)}/way/follows1`;
      const frame = played.motion.relations.find(({ statement }) => statement.path.join("/") === path)?.a;
      assert.ok(frame?.type === "derived" && frame.rule.type === "offset", path);
      const leader = frame.of[0];
      assert.ok(leader?.type === "derived" && leader.rule.type === "delayed", path);
      return leader.rule.seconds;
    };
    checkVaried({
      seconds: 2.2,
      gravity: 0,
      props: PAIR.flatMap((who) => [box(`leader of ${who}`, who, 0, 0), box(`behind ${who}`, who, -0.5, 0)]),
      body: (id) => box(id, id, 0.5, 0),
      numbers: {
        lasts: span(1.2, "begin", "end"),
        later: { mean: 0.25, spread: 0.1, error: 0.001, read: delay },
        aside: {
          mean: 0.5, spread: 0.05, error: 0.0021,
          read: (played, who) => played.frame(who, null, 0.5).position.x - played.frame(`leader of ${who}`, null, 0.5).position.x,
        },
      },
      act: (who, { lasts, aside, later }) => [
        AutoMovieMotionTravel.follow({
          id: actOf(who), from: STAGE_START, leader: onPart(`leader of ${who}`), lasts,
          members: [
            { frame: onPart(who), later: LATER, aside: { x: aside } },
            { frame: onPart(`behind ${who}`), later, aside: { x: -0.5 } },
          ],
        }),
        leads(who),
      ],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const second of [LATER, end / 2, end])
          assertNear(played.frame(who, null, second, "left").position.z, played.frame(`leader of ${who}`, null, second - LATER, "left").position.z, `${who} is where its leader was at ${second}`);
        const lag = delay(played, who);
        for (const second of [lag, end / 2, end]) {
          const then = played.frame(`leader of ${who}`, null, second - lag, "left").position;
          const now = played.frame(`behind ${who}`, null, second, "left").position;
          assertNear(distanceOf(now, { ...then, x: then.x - 0.5 }), 0, `second follower of ${who} at ${second}`);
        }
        joins(played, `behind ${who}`, who, "end");
        joins(played, who, who, "end");
      },
    });
  });

  test("a manner varies how long a body is towed behind its tractor", (): void => {
    checkVaried({
      seconds: 2.2,
      gravity: 0,
      props: PAIR.map((who) => box(`leader of ${who}`, who, 0, 0.5)),
      body: (id) => box(id, id, 0, 0),
      numbers: { lasts: span(1.2, "begin", "end") },
      act: (who, { lasts }) => [
        AutoMovieMotionTravel.tow({
          id: actOf(who), from: STAGE_START,
          by: { type: "offset", from: onPart(`leader of ${who}`), by: { position: { x: 0, y: 0, z: -0.5 }, rotation: LEVEL } },
          at: onPart(who),
          hold: { turnY: { type: "open" } },
          lasts,
        }),
        leads(who),
      ],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const second of [end / 2, end]) {
          const tractor = played.frame(`leader of ${who}`, null, second, "left").position;
          assertNear(distanceOf(played.frame(who, null, second, "left").position, { ...tractor, z: tractor.z - 0.5 }), 0, `${who} towed at ${second}`, 0.005);
        }
        joins(played, who, who, "end");
        // While attached up to `end`, the towed body matches its tractor's velocity; once released it rests without momentum drift.
        const { x: across, z: speed } = velocityOf(played, `leader of ${who}`, end - 0.01);
        const towed = velocityOf(played, who, end - 0.01);
        assertNear(towed.x, across, `${who} tracks tractor across before release`, 0.005);
        assertNear(towed.z, speed, `${who} tracks tractor ahead before release`, 0.005);
        const released = velocityOf(played, who, end);
        assertNear(released.x, 0, `${who} rests across after release`, 0.005);
        assertNear(released.z, 0, `${who} rests ahead after release`, 0.005);
      },
    });
  });
});

/** Metres per second of a root just behind a moment. */
function velocityOf(played: Required<IPlayedActs>, body: string, second: number): { readonly x: number; readonly z: number } {
  const [from, to] = [second, second + 0.01].map((when) => played.frame(body, null, when).position) as [ReturnType<typeof played.frame>["position"], ReturnType<typeof played.frame>["position"]];
  return { x: (to.x - from.x) / 0.01, z: (to.z - from.z) / 0.01 };
}
