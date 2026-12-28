import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionTravel } from "./AutoMovieMotionTravel";

useStageCompiler();

const PAIR = ["named", "beside"] as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const SECOND = 0.001001;
const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 4);

describe("AutoMovieMotionTravel under a manner", (): void => {
  test("two travellers keep their bodies through three draws and both table rows", () => {
    const made: string[] = [];
    const seen: string[] = [];
    checkVaried({
      seconds: 2, gravity: 0,
      body: (id) => {
        made.push(id);
        return placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: xOf(id), y: 0.1, z: 0 } });
      },
      numbers: { lasts: checkVaried.span(1.2, "begin", "end") },
      act: (who, { lasts }) => [AutoMovieMotionTravel.go({
        id: checkVaried.actOf(who), from: STAGE_START, body: who, frame: onPart(who),
        marks: [{ at: 0 }, { at: 1, z: 1 }], faces: "along", lasts,
      })],
      holds: (played, who) => {
        seen.push(who);
        assertNear(distanceOf(played.frame(who, null, 1).position, { x: xOf(who), y: 0.1, z: 1 }), 0, who);
      },
    });
    assert.deepEqual(seen, Array.from({ length: 5 }, () => PAIR).flat());
    assert.deepEqual(made, PAIR);
  });

  test("a manner draws how long a follower tracks its leader", (): void => {
    checkManner({
      seconds: 2.2,
      gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `leader of ${who}`, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: xOf(who), y: 0.1, z: 0 } })),
      body: (id) => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: xOf(id) + 0.5, y: 0.1, z: 0 } }),
      drawn: { lasts: { mean: 1.2, spread: 0.25, error: SECOND } },
      act: (who, { lasts }) => [
        AutoMovieMotionTravel.follow({
          id: `${who} follows`, from: STAGE_START, leader: onPart(`leader of ${who}`), lasts,
          members: [{ frame: onPart(who), later: 0, aside: { x: 0.5 } }],
        }),
        AutoMovieMotionTravel.go({
          id: `${who} leads`, from: STAGE_START, body: `leader of ${who}`, frame: onPart(`leader of ${who}`),
          marks: [{ at: 0 }, { at: 2, z: 0.8 }], faces: "keyed", lasts: null,
        }),
      ],
      read: (played, who) => ({ lasts: played.second(`${who} follows/end`) }),
      holds: (played, who) => {
        const end = played.second(`${who} follows/end`);
        for (const second of [end / 2, end]) {
          const leader = played.frame(`leader of ${who}`, null, second, "left").position;
          assertNear(distanceOf(played.frame(who, null, second, "left").position, { ...leader, x: leader.x + 0.5 }), 0, `${who} follows at ${second}`);
        }
      },
    });
  });

  test("a manner draws how long a body is towed behind its tractor", (): void => {
    checkManner({
      seconds: 2.2,
      gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `tractor of ${who}`, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: xOf(who), y: 0.1, z: 0.5 } })),
      body: (id) => placeBox({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { x: xOf(id), y: 0.1, z: 0 } }),
      drawn: { lasts: { mean: 1.2, spread: 0.25, error: SECOND } },
      act: (who, { lasts }) => [
        AutoMovieMotionTravel.tow({
          id: `${who} tows`, from: STAGE_START,
          by: { type: "offset", from: onPart(`tractor of ${who}`), by: { position: { x: 0, y: 0, z: -0.5 }, rotation: STILL } },
          at: onPart(who),
          hold: { turnY: { type: "open" } },
          lasts,
        }),
        AutoMovieMotionTravel.go({
          id: `${who} pulls`, from: STAGE_START, body: `tractor of ${who}`, frame: onPart(`tractor of ${who}`),
          marks: [{ at: 0 }, { at: 2, z: 0.8 }], faces: "keyed", lasts: null,
        }),
      ],
      read: (played, who) => ({ lasts: played.second(`${who} tows/end`) }),
      holds: (played, who) => {
        const end = played.second(`${who} tows/end`);
        for (const second of [end / 2, end]) {
          const tractor = played.frame(`tractor of ${who}`, null, second, "left").position;
          assertNear(distanceOf(played.frame(who, null, second, "left").position, { ...tractor, z: tractor.z - 0.5 }), 0, `${who} towed at ${second}`, 0.005);
        }
      },
    });
  });
});
