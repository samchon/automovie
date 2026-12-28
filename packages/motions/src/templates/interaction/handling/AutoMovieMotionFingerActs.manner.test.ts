import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionFingerActs } from "./AutoMovieMotionFingerActs";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const REST = { turn: 0, lift: 40, bend: -80 } as const;
const HELD: IAutoMovieVector3 = reacherTip(0.45, REST);
const PAIR = ["named", "beside"] as const;
const onTable = (who: checkVaried.Who, x: number) => ({ type: "offset" as const, from: onPart(`table-${who}`, "top"), by: { position: { x, y: 0, z: 0 }, rotation: LEVEL } });

const BOOK: IAutoMovieRig = {
  type: "rig", id: "book",
  links: [{ id: "spine", mass: null, solids: [] }, { id: "leaf", mass: { mass: 0.01, centre: { x: 0.1, y: 0, z: 0 }, moments: { x: 1e-5, y: 4e-5, z: 4e-5 }, products: ORIGIN }, solids: [] }],
  joints: [{
    id: "hinge", parent: "spine", child: "leaf", frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 180 }, rest: 0 }] },
  }],
  sites: [{ id: "edge", surface: { type: "point" }, on: { type: "link", id: "leaf", frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: LEVEL } } }],
};

describe("Finger acts under a manner", (): void => {
  test("text varies its tap, hold and return times under a manner", (): void => {
    const back: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.45 };
    checkVaried({
      seconds: 2.0, gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.25, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.25, z: 0.6 }) })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: REST })),
      act: (who, { taps, holds, returns }) => [AutoMovieMotionFingerActs.text({
        id: checkVaried.actOf(who), from: STAGE_START, stance: UNSTATED, places: [],
        voices: [{ id: "index", end: onPart(who, "tip"), hold: OPEN, force: null, clear: 0.02, sites: [{ on: onTable(who, 0.1), when: taps, lasts: holds }] }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        taps: checkVaried.span(0.6, "begin", "way/taps/way/index/contact0"),
        holds: checkVaried.span(0.3, "way/taps/way/index/contact0", "typed"),
        returns: checkVaried.span(0.4, "typed", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "way/taps/way/index/contact0");
        const typed: number = checkVaried.secondOf(played, who, "typed");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(distanceOf(played.frame(who, "tip", (contact + typed) / 2).position, checkVaried.placed(who, { x: 0.1, y: 0.5, z: 0.6 })), 0, `${who} taps`);
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("turnPage varies its angle and timing under a manner while keeping contact with the leaf edge", (): void => {
    const back: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.45 };
    checkVaried({
      seconds: 2.6, gravity: 0,
      props: PAIR.map((who) => ({
        id: `book-${who}`, rig: { ...BOOK, id: `book-${who}` }, fixed: true,
        start: { in: { type: "world" as const }, place: { position: checkVaried.placed(who, { x: 0, y: 0.6, z: 0.6 }), rotation: LEVEL }, values: [{ of: "hinge", value: 0 }] },
      })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: REST })),
      act: (who, { arrives, turns, angle, returns }) => [AutoMovieMotionFingerActs.turnPage({
        id: checkVaried.actOf(who), from: STAGE_START,
        grip: { a: onPart(who, "tip"), b: onPart(`book-${who}`, "edge"), hold: OPEN },
        hinge: { body: `book-${who}`, of: "hinge" }, angle, arrives, turns, pace: { type: "eased" }, stance: UNSTATED,
        returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED },
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "held"),
        turns: checkVaried.span(0.8, "held", "turned"),
        angle: { mean: 140, spread: 20, error: 0.51, read: (played, who) => played.value(`book-${who}`, "hinge", checkVaried.secondOf(played, who, "turned")) },
        returns: checkVaried.span(0.5, "turned", "end"),
      },
      holds: (played, who) => {
        const held: number = checkVaried.secondOf(played, who, "held");
        const turned: number = checkVaried.secondOf(played, who, "turned");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(played.value(`book-${who}`, "hinge", held), 0, `${who} lies flat`, 0.51);
        for (const second of [held, (held + turned) / 2, turned]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`book-${who}`, "edge", second, "left").position), 0, `${who} edge at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("countMoney varies its placement, release and return times under a manner", (): void => {
    checkVaried({
      seconds: 2.0,
      props: PAIR.flatMap((who) => [
        placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.25, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.25, z: 0.6 }) }),
        placeBox({ id: `one-${who}`, half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: checkVaried.placed(who, { x: 0, y: HELD.y - 0.01, z: HELD.z }) }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: REST })),
      act: (who, { arrives, releases, returns }) => [AutoMovieMotionFingerActs.countMoney({
        id: checkVaried.actOf(who), from: STAGE_START,
        pieces: [{
          grip: { a: onPart(who, "tip"), b: onPart(`one-${who}`, "top"), hold: OPEN },
          place: { a: onTable(who, 0.1), b: onPart(`one-${who}`, "bottom"), clear: 0.02 },
          arrives, releases, opens: null, stays: null, stance: UNSTATED,
          returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, { x: 0.1, y: 0.7, z: 0.6 })), arrives: returns, stance: UNSTATED },
        }],
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "way/piece0/contact"),
        releases: checkVaried.span(0.2, "way/piece0/contact", "counted0"),
        returns: checkVaried.span(0.4, "counted0", "end"),
      },
      holds: (played, who) => {
        const counted: number = checkVaried.secondOf(played, who, "counted0");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [counted, end, 2.0]) {
          assertNear(distanceOf(played.frame(`one-${who}`, null, second).position, checkVaried.placed(who, { x: 0.1, y: 0.51, z: 0.6 })), 0, `${who} piece at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, { x: 0.1, y: 0.7, z: 0.6 })), 0, `${who} returns`);
      },
    });
  });

  test("regrasp varies its arrival and overlap times under a manner while handing over the grip", (): void => {
    checkVaried({
      seconds: 1.6, gravity: 0,
      props: PAIR.flatMap((who) => [
        placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.25, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.25, z: 0.6 }) }),
        placeBox({ id: `one-${who}`, half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: checkVaried.placed(who, { x: 0, y: 0.515, z: 0.6 }) }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: REST })),
      act: (who, { arrives, overlap }) => [AutoMovieMotionFingerActs.regrasp({
        id: checkVaried.actOf(who), from: STAGE_START, arrives, stance: UNSTATED,
        move: {
          type: "changes",
          from: {
            a: { type: "offset", from: onTable(who, 0), by: { position: { x: 0, y: 0.005, z: 0 }, rotation: LEVEL } },
            b: { type: "offset", from: onPart(`one-${who}`, "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } },
          },
          to: {
            a: onPart(who, "tip"),
            b: { type: "offset", from: onPart(`one-${who}`, "top"), by: { position: { x: 0, y: 0.025, z: 0 }, rotation: LEVEL } },
            hold: OPEN,
          },
          overlap, holds: null, closes: null,
        },
      })],
      numbers: {
        arrives: checkVaried.span(0.6, "begin", "regrasped"),
        overlap: checkVaried.span(0.2, "regrasped", "end"),
      },
      holds: (played, who) => {
        const regrasped: number = checkVaried.secondOf(played, who, "regrasped");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [regrasped, end, 1.6]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`one-${who}`, "top", second, "left").position), 0.025, `${who} holds at ${second}`);
        }
      },
    });
  });
});
