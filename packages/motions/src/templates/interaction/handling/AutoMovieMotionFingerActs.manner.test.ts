import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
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
      cut: ["begin", "way/taps/way/index/contact0", "tip"],
      act: (who, { taps, holds, returns }, stop) => [AutoMovieMotionFingerActs.text({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, stance: UNSTATED, places: [],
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
        const id = checkVaried.actOf(who);
        assertActJoins(played, who, ["tip"], [id + "/way/taps/way/index/contact0", id + "/typed", id + "/end"]);
        assert.equal(played.second(id + "/way/taps/way/index/leave0"), typed);
        assert.equal(played.second(id + "/way/returns0/begin"), typed);
        for (const second of [contact, (contact + typed) / 2, typed])
          assertNear(distanceOf(played.frame(who, "tip", second).position, checkVaried.placed(who, { x: 0.1, y: 0.5, z: 0.6 })), 0, `${who} taps at ${second}`);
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
      cut: ["held", "turned", "tip"],
      act: (who, { arrives, turns, angle, returns }, stop) => [AutoMovieMotionFingerActs.turnPage({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        grip: { a: onPart(who, "tip"), b: onPart(`book-${who}`, "edge"), hold: OPEN },
        hinge: { body: `book-${who}`, of: "hinge" }, lies: 0, angle, arrives, turns, pace: { type: "eased" }, stance: UNSTATED,
        returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED },
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "held"),
        turns: checkVaried.span(0.8, "held", "turned"),
        angle: { mean: 140, spread: 20, error: 0.5, read: (played, who) => played.value(`book-${who}`, "hinge", checkVaried.secondOf(played, who, "turned")) },
        returns: checkVaried.span(0.5, "turned", "end"),
      },
      holds: (played, who) => {
        const held: number = checkVaried.secondOf(played, who, "held");
        const turned: number = checkVaried.secondOf(played, who, "turned");
        const end: number = checkVaried.secondOf(played, who, "end");
        const beats = ["held", "turned", "end"].map((name) => checkVaried.actOf(who) + "/" + name);
        assertActJoins(played, who, ["tip"], beats);
        assertActJoins(played, `book-${who}`, ["edge"], beats);
        assertNear(played.value(`book-${who}`, "hinge", held), 0, `${who} lies flat`, 0.5);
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
        placeBox({ id: `one-${who}`, half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: checkVaried.placed(who, { x: 0, y: HELD.y - 0.01 - 0.025, z: HELD.z }) }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: REST })),
      // Each piece owns its cut, so its authored bearings outlast it.
      cut: ["begin", "piece0/contact", "tip", 0.5, ["piece0"]],
      act: (who, { arrives, releases, returns }, stop) => [AutoMovieMotionFingerActs.countMoney({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        pieces: [{
          // The bar ends in a round cap at its tip. A cut frees the piece, so it hangs clear of that cap.
          grip: {
            a: onPart(who, "tip"),
            b: { type: "offset", from: onPart(`one-${who}`, "top"), by: { position: { x: 0, y: 0.025, z: 0 }, rotation: LEVEL } },
            hold: OPEN,
          },
          place: { a: onTable(who, 0.1), b: onPart(`one-${who}`, "bottom"), clear: 0.02 },
          arrives, releases, opens: null, stays: null, stance: UNSTATED,
          returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, { x: 0.1, y: 0.7, z: 0.6 })), arrives: returns, stance: UNSTATED },
        }],
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "piece0/contact"),
        releases: checkVaried.span(0.2, "piece0/contact", "counted0"),
        returns: checkVaried.span(0.4, "counted0", "end"),
      },
      holds: (played, who) => {
        const counted: number = checkVaried.secondOf(played, who, "counted0");
        const end: number = checkVaried.secondOf(played, who, "end");
        const beats = ["piece0/contact", "counted0", "end"].map((name) => checkVaried.actOf(who) + "/" + name);
        assertActJoins(played, who, ["tip"], beats);
        assertActJoins(played, `one-${who}`, ["top", "bottom"], beats);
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
      cut: ["begin", "regrasped", "tip"],
      act: (who, { arrives, overlap }, stop) => [AutoMovieMotionFingerActs.regrasp({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives, stance: UNSTATED,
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
        const id = checkVaried.actOf(who);
        const beats = [id + "/regrasped", id + "/end"];
        assertActJoins(played, who, ["tip"], beats);
        assertActJoins(played, `one-${who}`, ["top", "bottom"], beats);
        const prefix = id + "/way/changes/way/";
        const grips = (second: number, side: "left" | "right") =>
          Array.from(played.reader.read({ second, side }).relations, (index) =>
            played.motion.relations[index]!.statement.path.join("/"))
            .filter((path) => path.startsWith(prefix)).sort();
        const given = prefix + "given", taken = prefix + "taken";
        assert.deepEqual(grips(regrasped, "left"), [given]);
        assert.deepEqual(grips(regrasped, "right"), [given, taken]);
        assert.deepEqual(grips(end, "left"), [given, taken]);
        assert.deepEqual(grips(end, "right"), [taken]);
        assert.deepEqual(grips(1.6, "left"), [taken]);
        for (const second of [regrasped, end, 1.6]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`one-${who}`, "top", second, "left").position), 0.025, `${who} holds at ${second}`);
        }
      },
    });
  });
});
