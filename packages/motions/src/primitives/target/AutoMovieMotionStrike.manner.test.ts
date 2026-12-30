import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertThrown } from "../../internal/test/staging/assertThrown";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const PAIR = ["named", "beside"] as const;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const small: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const alone = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;
const arm = (id: checkVaried.Who) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) });
const away = (who: checkVaried.Who) => placeBox({ id: `pad of ${who}`, half: small, mass: null, at: placed(who, { x: 0, y: 1, z: 5 }) });

/** Where the tip of the arm rests. */
const REST: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });

const TIMES = { preparation: span(0.5, "begin", "turn"), delivery: span(0.4, "turn", "contact"), finish: span(0.4, "contact", "end") };

const joins = (played: Required<IPlayedActs>, who: checkVaried.Who, ...moments: readonly string[]): void =>
  assertJoined(played, who, ["tip"], moments.map((moment) => `${actOf(who)}/${moment}`));

/** Nothing strikes the thing at the moment, so what holds or leads it changes and its velocity goes on. */
function goesOn(played: Required<IPlayedActs>, thing: string, second: number): void {
  const index = played.motion.bodies.findIndex(({ id }) => id === thing);
  const [before, behind] = (["left", "right"] as const).map((side) => {
    const body = played.reader.read({ second, side, rates: true }).bodies[index];
    assert.ok(body?.type === "present" && body.velocities);
    return body.velocities;
  });
  for (const axis of [0, 1, 2, 3, 4, 5])
    assertNear(behind![axis]!, before![axis]!, `velocity ${axis} of ${thing} at ${second}`, axis < 3 ? 0.01 : 0.5);
}

describe("AutoMovieMotionStrike under a manner", (): void => {
  test("a manner varies the phases of strike, and the end meets its turning point and target", (): void => {
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    checkVaried({
      seconds: 2,
      gravity: 0,
      props: [
        ...PAIR.map(away),
        ...PAIR.map((who) => placeBox({ id: `base of ${who}`, at: placed(who, { ...REST, x: -1 }), mass: 1, half: small })),
        ...PAIR.map((who) => placeReacher({ id: `support of ${who}`, at: placed(who, { ...ORIGIN, x: -1 }), length: 0.5 })),
        ...PAIR.map((who) => placeReacher({ id: `other arm of ${who}`, at: placed(who, { ...ORIGIN, x: -2 }), length: 0.4 })),
      ],
      body: arm,
      numbers: {
        ...TIMES,
        advance: {
          mean: 0.65, spread: 0.025, error: 0.001,
          read: (played, who) => played.frame(`base of ${who}`, null, secondOf(played, who, "contact")).position.z,
        },
        height: {
          mean: 0.8, spread: 0.05, error: 0.001,
          read: (played, who) => played.frame(`other arm of ${who}`, "tip", secondOf(played, who, "contact")).position.y,
        },
      },
      act: (who, { preparation, delivery, finish, advance, height }) => [AutoMovieMotionStrike.strike({
        id: actOf(who), from: STAGE_START, end: onPart(who, "tip"), target: worldAt(placed(who, target)), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: { bodies: [who], only: [{ body: who, part: "far" }] }, b: { bodies: [`pad of ${who}`] } },
        law: { type: "pass" }, preparation, delivery, finish, ...alone,
        bearings: [{ type: "on", on: onPart(`support of ${who}`, "tip"), end: onPart(`base of ${who}`, "middle"), hold: OPEN, since: STAGE_START, until: null }],
        root: { frame: onPart(`base of ${who}`), in: worldAt(ORIGIN), place: { z: advance }, spread: { distance: 0.001, angle: 0.5 } },
        named: [{ frame: onPart(`other arm of ${who}`, "tip"), in: worldAt(ORIGIN), place: { y: height }, spread: { distance: 0.001, angle: 0.5 } }],
      })],
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "turn")).position, placed(who, { x: 0, y: 0.75, z: 0.45 })), 0, `${who} turn`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "contact")).position, placed(who, target)), 0, `${who} target`);
        joins(played, who, "turn", "contact", "end");
      },
    });
  });

  test("a manner varies the phases of swing, and the club stays in its grip and meets the target", (): void => {
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const grip = (who: string, hand: string, x: number): IAutoMovieMotionJoin => ({
      a: onPart(hand, "tip"),
      b: { type: "offset", from: onPart(`club of ${who}`, "top"), by: { position: { x, y: 0.02, z: 0 }, rotation: LEVEL } },
      hold: OPEN,
    });
    checkVaried({
      seconds: 2,
      props: [
        ...PAIR.map(away),
        ...PAIR.map((who) => placeReacher({ id: `second grip of ${who}`, length: 0.5, at: placed(who, { ...ORIGIN, x: 0.1 }) })),
        ...PAIR.map((who) => placeBox({ id: `club of ${who}`, half: { ...small, x: 0.13 }, mass: 0.5, at: placed(who, { ...REST, y: REST.y - 0.05 }) })),
      ],
      body: arm,
      numbers: TIMES,
      act: (who, { preparation, delivery, finish }) => [AutoMovieMotionStrike.swing({
        id: actOf(who), from: STAGE_START, end: onPart(`club of ${who}`, "middle"), target: worldAt(placed(who, target)), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.2 } },
        between: { a: { bodies: [`club of ${who}`] }, b: { bodies: [`pad of ${who}`] } },
        // The hand lets the club go when it is at rest behind the blow.
        law: { type: "pass" }, preparation, delivery, finish, ...alone, holds: at(`${actOf(who)}/end`),
        // It hangs 2 cm below the tip, so nothing overlaps when it is let go.
        grips: [grip(who, who, 0), grip(who, `second grip of ${who}`, 0.1)],
      })],
      holds: (played, who) => {
        const [turn, contact, end] = ["turn", "contact", "end"].map((name) => secondOf(played, who, name)) as [number, number, number];
        assertNear(distanceOf(played.frame(`club of ${who}`, "middle", contact).position, placed(who, target)), 0, `${who} club target`);
        for (const second of [0, turn, contact, end]) {
          assertNear(distanceOf(played.frame(`club of ${who}`, "middle", second).position, played.frame(who, "tip", second).position), 0.05, `${who} grip at ${second}`);
          const other = played.frame(`second grip of ${who}`, "tip", second).position;
          assertNear(distanceOf(other, played.frame(who, "tip", second).position), 0.1, `${who} grip separation at ${second}`);
          assertNear(distanceOf(other, played.frame(`club of ${who}`, "middle", second).position), Math.hypot(0.1, 0.05), `${who} second grip at ${second}`);
        }
        assert.ok(distanceOf(played.frame(`club of ${who}`, "middle", 2).position, played.frame(who, "tip", 2).position) > 0.1, `the club of ${who} falls when it is let go`);
        joins(played, who, "turn", "contact", "end");
        for (const second of [turn, contact, end]) goesOn(played, `club of ${who}`, second);
      },
    });
  });

  test("a manner varies the timing of launch, and the thrown ball reaches its target on a parabola", (): void => {
    const target: IAutoMovieVector3 = { x: 0.1, y: 0.5, z: 2 };
    checkVaried({
      seconds: 2.4,
      props: PAIR.map((who) => placeBox({ id: `ball of ${who}`, half: small, mass: 0.2, at: placed(who, REST) })),
      body: arm,
      numbers: {
        preparation: TIMES.preparation, delivery: span(0.4, "turn", "release"), finish: span(0.3, "release", "end"), arrives: span(0.55, "release", "arrival"),
      },
      act: (who, { preparation, delivery, finish, arrives }) => [AutoMovieMotionStrike.launch({
        id: actOf(who), from: STAGE_START, thrown: onPart(`ball of ${who}`, "middle"),
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.15 }, release: worldAt(placed(who, { x: 0, y: 0.75, z: 0.65 })) },
        grips: [{ a: onPart(who, "tip"), b: onPart(`ball of ${who}`, "middle"), hold: OPEN }],
        leaves: { type: "place", target: worldAt(placed(who, target)), arrives },
        preparation, delivery, finish, ...alone,
      })],
      holds: (played, who) => {
        const [release, arrival] = [secondOf(played, who, "release"), secondOf(played, who, "arrival")];
        const from = played.frame(`ball of ${who}`, "middle", release).position;
        assertNear(distanceOf(from, played.frame(who, "tip", release).position), 0, `${who} in grip at release`);
        assertNear(distanceOf(played.frame(`ball of ${who}`, "middle", arrival).position, placed(who, target)), 0, `${who} target`);
        const flight = arrival - release;
        const half = played.frame(`ball of ${who}`, "middle", (release + arrival) / 2).position;
        assertNear(half.y, (from.y + target.y) / 2 + (9.81 * flight * flight) / 8, `${who} parabola height`);
        joins(played, who, "turn", "release", "end");
        goesOn(played, `ball of ${who}`, secondOf(played, who, "turn"));
        assertThrown(played, who, `ball of ${who}`, release, 0.01);
      },
    });
  });

  test("a thing thrown to a place has the speed of its hand when it is let go", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [arm("named"), placeBox({ id: "ball", half: small, mass: 0.2, at: placed("named", REST) })],
      statements: [AutoMovieMotionStrike.launch({
        id: "throws", from: STAGE_START, thrown: onPart("ball", "middle"),
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.15 }, release: worldAt(placed("named", { x: 0, y: 0.75, z: 0.65 })) },
        grips: [{ a: onPart("named", "tip"), b: onPart("ball", "middle"), hold: OPEN }],
        leaves: { type: "place", target: worldAt(placed("named", { x: 0.1, y: 0.5, z: 2 })), arrives: 0.55 },
        preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
      })],
    });
    const release = played.second("throws/release");
    const from = played.frame("ball", "middle", release, "left").position;
    assertNear(distanceOf(from, placed("named", { x: 0, y: 0.75, z: 0.65 })), 0, "release place");
    assertNear(distanceOf(played.frame("ball", "middle", played.second("throws/arrival")).position, placed("named", { x: 0.1, y: 0.5, z: 2 })), 0, "target");
    assertThrown(played, "named", "ball", release, 0.01);
  });

  test("a manner varies the flight time of send, and the sent ball reaches its place", (): void => {
    const start: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 1.5 };
    checkVaried({
      seconds: 1.5,
      gravity: 0,
      body: (id) => placeBox({ id, half: small, mass: 0.2, at: placed(id, start) }),
      numbers: { arrives: span(0.5, "begin", "end") },
      act: (who, { arrives }) => [
        AutoMovieMotionStrike.send({
          id: actOf(who), from: { ...STAGE_START, offset: 0.3 }, thing: onPart(who, "middle"),
          leaves: { type: "place", target: worldAt(placed(who, target)), hold: OPEN, arrives },
        }),
        AutoMovieMotionContact.hold({
          id: `${who} waits`, from: STAGE_START, a: worldAt(placed(who, start)), b: onPart(who, "middle"),
          lasts: at(`${actOf(who)}/begin`), stance: UNSTATED,
        }),
      ],
      holds: (played, who) => {
        const [begin, end] = [secondOf(played, who, "begin"), secondOf(played, who, "end")];
        assertNear(distanceOf(played.frame(who, "middle", begin).position, placed(who, start)), 0, `${who} starts at rest`);
        assertNear(distanceOf(played.frame(who, "middle", end).position, placed(who, target)), 0, `${who} reaches target`);
        // Without weight it leaves at once with its whole speed and keeps it past the target.
        const index = played.motion.bodies.findIndex(({ id }) => id === who);
        for (const [second, side, speed] of [[begin, "left", 0], [begin, "right", 0.8 / (end - begin)], [end, "right", 0.8 / (end - begin)]] as const) {
          const body = played.reader.read({ second, side, rates: true }).bodies[index];
          assert.ok(body?.type === "present" && body.velocities);
          assertNear(body.velocities[0]!, 0, "no lateral velocity", 0.001);
          assertNear(body.velocities[1]!, 0, "no vertical velocity", 0.001);
          assertNear(body.velocities[2]!, speed, `speed of ${who} on the ${side} of ${second}`, 0.01);
        }
        assertJoined(played, who, [null], [`${actOf(who)}/end`]);
      },
    });
  });

  test("a manner varies the timing of the branch chosen by outcomes for the named act alone", (): void => {
    const endPlace: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.85 };
    checkVaried({
      seconds: 2.2,
      props: [
        ...PAIR.map(away),
        ...PAIR.map((who) => placeReacher({ id: `arm of ${who}`, length: 0.5, at: placed(who, ORIGIN) })),
      ],
      body: (id) => placeReacher({ id, length: 0.3, at: placed(id, { x: 1.5, y: 0, z: 0 }) }),
      numbers: { arrives: span(0.5, "met", "end") },
      act: (who, { arrives }) => {
        const met = at(`${actOf(who)}/met`);
        const bends = (value: number) => [{ coordinate: { body: who, of: "bend" }, value }] as const;
        return [
          AutoMovieMotionStrike.outcomes({
            id: actOf(who), after: STAGE_START, latest: at(`${who} goes/arrival`),
            cases: [{
              id: "touched", a: { bodies: [`arm of ${who}`], only: [{ body: `arm of ${who}`, part: "far" }] }, b: { bodies: [`pad of ${who}`] },
              statements: [AutoMovieMotionPosture.show({ id: "up", from: met, bends: bends(-20), arrives, lasts: 0 })],
            }],
            otherwise: [AutoMovieMotionPosture.show({ id: "down", from: met, bends: bends(-140), arrives, lasts: 0 })],
          }),
          AutoMovieMotionReach.bring({
            id: `${who} goes`, from: STAGE_START, until: met,
            end: onPart(`arm of ${who}`, "tip"), target: worldAt(placed(who, endPlace)), arrives: 0.6, stance: UNSTATED,
          }),
        ];
      },
      holds: (played, who) => {
        assertNear(secondOf(played, who, "met"), 0.6, `${who} misses at planned latest`);
        assertNear(played.value(who, "bend", secondOf(played, who, "end")), -140, `${who} takes otherwise branch`, 0.51);
        joins(played, who, "met", "end");
        assertJoined(played, `arm of ${who}`, ["tip"], [`${actOf(who)}/met`]);
      },
    });
  });
});
