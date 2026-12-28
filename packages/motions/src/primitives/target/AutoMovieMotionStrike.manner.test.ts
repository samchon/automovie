import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

useStageCompiler();

const PAIR = ["named", "beside"] as const;
const SECOND = 0.001001;
const small: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const alone = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;
const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 4);
const beside = (who: checkManner.Who, { x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: xOf(who) + x, y, z });
const arm = (id: checkManner.Who) => placeReacher({ id, length: 0.5, at: beside(id, ORIGIN) });
const away = (who: checkManner.Who) => placeBox({ id: `pad of ${who}`, half: small, mass: null, at: beside(who, { x: 0, y: 1, z: 5 }) });

const TIMES = {
  preparation: { mean: 0.5, spread: 0.1, error: SECOND },
  delivery: { mean: 0.4, spread: 0.08, error: SECOND },
  finish: { mean: 0.4, spread: 0.08, error: SECOND },
};

describe("AutoMovieMotionStrike under a manner", (): void => {
  test("a manner draws the phases of strike, and the end meets its turning point and target", (): void => {
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    checkManner({
      seconds: 2,
      props: PAIR.map(away),
      body: arm,
      drawn: TIMES,
      act: (who, { preparation, delivery, finish }) => [AutoMovieMotionStrike.strike({
        id: `${who} strikes`, from: STAGE_START, end: onPart(who, "tip"), target: worldAt(beside(who, target)), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: { bodies: [who], only: [{ body: who, part: "far" }] }, b: { bodies: [`pad of ${who}`] } },
        law: { type: "pass" }, preparation, delivery, finish, ...alone,
      })],
      read: (played, who) => {
        const [turn, contact, end] = ["turn", "contact", "end"].map((name) => played.second(`${who} strikes/${name}`)) as [number, number, number];
        return { preparation: turn, delivery: contact - turn, finish: end - contact };
      },
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", played.second(`${who} strikes/turn`)).position, beside(who, { x: 0, y: 0.75, z: 0.45 })), 0, `${who} turn`);
        assertNear(distanceOf(played.frame(who, "tip", played.second(`${who} strikes/contact`)).position, beside(who, target)), 0, `${who} target`);
      },
    });
  });

  test("a manner draws the phases of swing, and the club stays in its grip and meets the target", (): void => {
    const restTip = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    checkManner({
      seconds: 2,
      props: [
        ...PAIR.map(away),
        ...PAIR.map((who) => placeBox({ id: `club of ${who}`, half: small, mass: 0.5, at: beside(who, restTip) })),
      ],
      body: arm,
      drawn: TIMES,
      act: (who, { preparation, delivery, finish }) => [AutoMovieMotionStrike.swing({
        id: `${who} swings`, from: STAGE_START, end: onPart(`club of ${who}`, "middle"), target: worldAt(beside(who, target)), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.2 } },
        between: { a: { bodies: [`club of ${who}`] }, b: { bodies: [`pad of ${who}`] } },
        law: { type: "pass" }, preparation, delivery, finish, ...alone, holds: null,
        grips: [{ a: onPart(who, "tip"), b: onPart(`club of ${who}`, "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
      read: (played, who) => {
        const [turn, contact, end] = ["turn", "contact", "end"].map((name) => played.second(`${who} swings/${name}`)) as [number, number, number];
        return { preparation: turn, delivery: contact - turn, finish: end - contact };
      },
      holds: (played, who) => {
        const contact = played.second(`${who} swings/contact`);
        assertNear(distanceOf(played.frame(`club of ${who}`, "middle", contact).position, beside(who, target)), 0, `${who} club target`);
        for (const second of [0, played.second(`${who} swings/turn`), contact, played.second(`${who} swings/end`)])
          assertNear(distanceOf(played.frame(`club of ${who}`, "middle", second).position, played.frame(who, "tip", second).position), 0, `${who} grip at ${second}`);
      },
    });
  });

  test("a manner draws the timing of launch, and the thrown ball reaches its target on a parabola", (): void => {
    const restTip = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const releasePlace: IAutoMovieVector3 = { x: 0, y: 0.75, z: 0.65 };
    const target: IAutoMovieVector3 = { x: 0.1, y: 0.5, z: 2 };
    checkManner({
      seconds: 2.4,
      props: PAIR.map((who) => placeBox({ id: `ball of ${who}`, half: small, mass: 0.2, at: beside(who, restTip) })),
      body: arm,
      drawn: {
        preparation: { mean: 0.5, spread: 0.1, error: SECOND },
        delivery: { mean: 0.4, spread: 0.08, error: SECOND },
        arrives: { mean: 0.55, spread: 0.1, error: SECOND },
      },
      act: (who, { preparation, delivery, arrives }) => [AutoMovieMotionStrike.launch({
        id: `${who} throws`, from: STAGE_START, thrown: onPart(`ball of ${who}`, "middle"),
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.15 }, release: worldAt(beside(who, releasePlace)) },
        grips: [{ a: onPart(who, "tip"), b: onPart(`ball of ${who}`, "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        leaves: { type: "place", target: worldAt(beside(who, target)), arrives },
        preparation, delivery, finish: 0.3, ...alone,
      })],
      read: (played, who) => {
        const [turn, release, arrival] = ["turn", "release", "arrival"].map((name) => played.second(`${who} throws/${name}`)) as [number, number, number];
        return { preparation: turn, delivery: release - turn, arrives: arrival - release };
      },
      holds: (played, who) => {
        const [release, arrival] = [played.second(`${who} throws/release`), played.second(`${who} throws/arrival`)];
        const from = played.frame(`ball of ${who}`, "middle", release).position;
        assertNear(distanceOf(from, played.frame(who, "tip", release).position), 0, `${who} in grip at release`);
        assertNear(distanceOf(played.frame(`ball of ${who}`, "middle", arrival).position, beside(who, target)), 0, `${who} target`);
        const flight = arrival - release;
        const half = played.frame(`ball of ${who}`, "middle", (release + arrival) / 2).position;
        assertNear(half.y, (from.y + target.y) / 2 + (9.81 * flight * flight) / 8, `${who} parabola height`);
      },
    });
  });

  test("a manner draws the flight time of send, and the sent ball reaches its place", (): void => {
    const start: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 1.5 };
    checkManner({
      seconds: 1.5,
      gravity: 0,
      body: (id) => placeBox({ id, half: small, mass: 0.2, at: beside(id, start) }),
      drawn: { arrives: { mean: 0.5, spread: 0.12, error: SECOND } },
      act: (who, { arrives }) => [
        AutoMovieMotionStrike.send({
          id: `${who} flies`, from: { ...STAGE_START, offset: 0.3 }, thing: onPart(who, "middle"),
          leaves: { type: "place", target: worldAt(beside(who, target)), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, arrives },
        }),
        AutoMovieMotionContact.hold({
          id: `${who} waits`, from: STAGE_START, a: worldAt(beside(who, start)), b: onPart(who, "middle"),
          lasts: { type: "instant", id: `${who} flies/begin` }, stance: UNSTATED,
        }),
      ],
      read: (played, who) => ({ arrives: played.second(`${who} flies/end`) - played.second(`${who} flies/begin`) }),
      holds: (played, who) => {
        const [begin, end] = [played.second(`${who} flies/begin`), played.second(`${who} flies/end`)];
        assertNear(distanceOf(played.frame(who, "middle", begin).position, beside(who, start)), 0, `${who} starts at rest`);
        assertNear(distanceOf(played.frame(who, "middle", end).position, beside(who, target)), 0, `${who} reaches target`);
      },
    });
  });

  test("a manner draws the timing of the branch chosen by outcomes for the named act alone", (): void => {
    const endPlace: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.85 };
    checkManner({
      seconds: 2.2,
      props: [
        ...PAIR.map(away),
        ...PAIR.map((who) => placeReacher({ id: `arm of ${who}`, length: 0.5, at: beside(who, ORIGIN) })),
      ],
      body: (id) => placeReacher({ id, length: 0.3, at: beside(id, { x: 1.5, y: 0, z: 0 }) }),
      drawn: { arrives: { mean: 0.5, spread: 0.12, error: SECOND } },
      act: (who, { arrives }) => [
        AutoMovieMotionStrike.outcomes({
          id: `${who} hit`, after: STAGE_START, latest: { type: "instant", id: `${who} goes/arrival` },
          cases: [{
            id: "touched", a: { bodies: [`arm of ${who}`], only: [{ body: `arm of ${who}`, part: "far" }] }, b: { bodies: [`pad of ${who}`] },
            statements: [AutoMovieMotionPosture.show({ id: "up", from: { type: "instant", id: `${who} hit/met` }, bends: [{ coordinate: { body: who, of: "bend" }, value: -20 }], arrives, lasts: 0 })],
          }],
          otherwise: [AutoMovieMotionPosture.show({ id: "down", from: { type: "instant", id: `${who} hit/met` }, bends: [{ coordinate: { body: who, of: "bend" }, value: -140 }], arrives, lasts: 0 })],
        }),
        AutoMovieMotionReach.bring({
          id: `${who} goes`, from: STAGE_START, until: { type: "instant", id: `${who} hit/met` },
          end: onPart(`arm of ${who}`, "tip"), target: worldAt(beside(who, endPlace)), arrives: 0.6, stance: UNSTATED,
        }),
      ],
      read: (played, who) => ({ arrives: played.second(`${who} hit/end`) - played.second(`${who} hit/met`) }),
      holds: (played, who) => {
        assertNear(played.second(`${who} hit/met`), 0.6, `${who} misses at planned latest`);
        assertNear(played.value(who, "bend", played.second(`${who} hit/end`)), -140, `${who} takes otherwise branch`, 0.51);
      },
    });
  });
});
