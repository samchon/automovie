import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readHeldKnots } from "../../../internal/test/staging/readHeldKnots";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { answersOf } from "../../../internal/test/staging/answersOf";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertOutlastingBearing } from "../../../internal/test/staging/assertOutlastingBearing";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { rateAt } from "../../../internal/test/staging/rateAt";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionFingerActs } from "./AutoMovieMotionFingerActs";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const tip = onPart("arm", "tip");
const REST = { turn: 0, lift: 40, bend: -80 } as const;
const arm = placeReacher({ id: "arm", length: 0.45, at: ORIGIN, values: REST });
const other = placeReacher({ id: "other", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180, values: REST });
const HELD: IAutoMovieVector3 = reacherTip(0.45, REST);
const table = placeBox({ id: "table", half: { x: 0.4, y: 0.25, z: 0.2 }, mass: null, at: { x: 0, y: 0.25, z: 0.6 } });
const onTable = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: LEVEL } });
/** A piece of 2 cm that hangs below the tip of a post at a depth. */
const piece = (id: string, z: number) => placeBox({ id, half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: { x: 0, y: HELD.y - 0.01, z } });

/** A leaf of 0.2 m on a spine along Z. */
const BOOK: IAutoMovieRig = {
  type: "rig", id: "book",
  links: [{ id: "spine", mass: null, solids: [] }, { id: "leaf", mass: { mass: 0.01, centre: { x: 0.1, y: 0, z: 0 }, moments: { x: 1e-5, y: 4e-5, z: 4e-5 }, products: ORIGIN }, solids: [] }],
  joints: [{
    id: "hinge", parent: "spine", child: "leaf", frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 180 }, rest: 0 }] },
  }],
  sites: [{ id: "edge", surface: { type: "point" }, on: { type: "link", id: "leaf", frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: LEVEL } } }],
};

describe("Fine work on small places and light things", (): void => {
  test.each([false, true])("a held pad is brought near and tapped where it then is, bearing %s", (bearing): void => {
    const pad = placeBox({ id: "pad", half: { x: 0.04, y: 0.01, z: 0.07 }, mass: 0.2, at: { x: 0, y: HELD.y + 0.01, z: 1.2 - HELD.z } });
    const near: IAutoMovieVector3 = { x: 0.05, y: 0.75, z: 0.62 };
    const tap = (when: number) => ({ on: onPart("pad", "top"), when, lasts: 0.1 });
    const played = playActs({
      seconds: 3, gravity: 0, bodies: [arm, other, pad],
      statements: [
        AutoMovieMotionContact.hold({ id: "keeps", from: STAGE_START, a: onPart("other", "tip"), b: onPart("pad", "bottom"), hold: { ...keptFrom(STAGE_START) }, lead: 1, lasts: null, stance: UNSTATED }),
        AutoMovieMotionFingerActs.text({
          id: "types", from: STAGE_START, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED, voices: [{ id: "thumb", end: tip, hold: OPEN, force: null, clear: 0.02, sites: [tap(1), tap(0.3)] }],
          places: [{ end: onPart("pad", "middle"), target: worldAt(near), arrives: 0.8, stance: UNSTATED }],
          returns: [{ end: tip, target: worldAt({ x: 0, y: 0.9, z: 0.4 }), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    if (bearing) assertRootBearing(played, "types", "arm", 0);
    assertNear(played.second("types/typed"), 1.5, "typed");
    for (const body of ["arm", "pad"])
      assertActJoins(played, body, [body === "pad" ? "top" : "tip"], ["contact0", "leave0", "contact1", "leave1"].map((name) => `types/way/taps/way/thumb/${name}`));
    assertNear(played.second("types/end"), 2, "end");
    for (const second of [0.8, 1.2, 1.5]) assertNear(distanceOf(played.frame("pad", "middle", second).position, near), 0, `the pad stays at ${second}`);
    for (const second of [1.02, 1.08, 1.42, 1.48]) assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("pad", "top", second).position), 0, `tap at ${second}`);
  });

  test.each([false, true])("a leaf is turned by its edge and stays turned, bearing %s", (bearing): void => {
    const played = playActs({
      seconds: 3, gravity: 0,
      bodies: [arm, { id: "book", rig: BOOK, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.6, z: 0.6 }, rotation: LEVEL }, values: [{ of: "hinge", value: 0 }] } }],
      statements: [AutoMovieMotionFingerActs.turnPage({
        id: "turns", from: STAGE_START, grip: { a: tip, b: onPart("book", "edge"), hold: OPEN }, hinge: { body: "book", of: "hinge" }, lies: 0, angle: 170,
        arrives: 0.8, turns: 0.9, pace: { type: "eased" }, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED, returns: { end: tip, target: worldAt({ x: 0, y: 0.9, z: 0.45 }), arrives: 0.6, stance: UNSTATED },
      })],
    });
    for (const [name, second] of [["held", 0.8], ["turned", 1.7], ["end", 2.3]] as const) assertNear(played.second(`turns/${name}`), second, name);
    if (bearing) assertRootBearing(played, "turns", "arm", 0);
    for (const body of ["arm", "book"])
      assertActJoins(played, body, [body === "arm" ? "tip" : "edge"], ["turns/held", "turns/turned", "turns/end"]);
    assertNear(played.value("book", "hinge", 0.8), 0, "it lies", 0.5);
    assertNear(played.value("book", "hinge", 1.7), 170, "it is turned", 0.5);
    for (const second of [0.8, 1.1, 1.4, 1.7]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("book", "edge", second, "left").position), 0, `edge at ${second}`);
  });

  test.each([false, true])("a card lands on its mark, and pieces land one after another, bearing %s", (bearing): void => {
    const deals = (body: string, card: string, x: number): AutoMovieMotionFingerActs.ICountMoney.IPiece => ({
      grip: { a: onPart(body, "tip"), b: onPart(card, "top"), hold: OPEN }, place: { a: onTable(x), b: onPart(card, "bottom"), clear: 0.02 },
      arrives: 0.7, releases: 0.1, opens: null, stays: null, stance: bearing && body === "arm" ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED,
      returns: { end: onPart(body, "tip"), target: worldAt({ x, y: 0.7, z: 0.6 }), arrives: 0.4, stance: UNSTATED },
    });
    const bodies = [arm, other, table, piece("one", HELD.z), piece("two", 1.2 - HELD.z)];
    const waits = AutoMovieMotionContact.hold({
      id: "waits", from: STAGE_START, a: onPart("other", "tip"), b: onPart("two", "top"), hold: OPEN, lasts: { type: "instant", id: "counts/counted1" }, stance: UNSTATED,
    });
    const counted = playActs({
      seconds: 3, bodies, statements: [waits, AutoMovieMotionFingerActs.countMoney({ id: "counts", from: STAGE_START, pieces: [deals("arm", "one", 0.1), { ...deals("other", "two", -0.1), grip: null }] })],
    });
    if (bearing) assertRootBearing(counted, "counts/piece0", "arm", 0);
    const transfer = "counts/piece0/end";
    assert.equal(counted.second(transfer), counted.second("counts/piece1/begin"));
    assertNear(counted.second(transfer), 1.2, "the next approach starts after the return");
    for (const body of ["arm", "other", "one", "two"])
      assertActJoins(counted, body, [null], ["counts/counted0", transfer, "counts/counted1", "counts/end"]);
    readHeldKnots(counted, "arm", "tip", ["counts/counted0", "counts/piece0/end", "close"]);
    readHeldKnots(counted, "one", null, ["counts/counted0", "counts/piece0/end", "close"]);
    for (const [name, second] of [["counted0", 0.8], ["counted1", 2], ["end", 2.4]] as const) assertNear(counted.second(`counts/${name}`), second, name);
    const dealt = playActs({
      seconds: 2, bodies: [arm, table, piece("one", HELD.z)], statements: [AutoMovieMotionHandling.putDown({ ...deals("arm", "one", 0.1), id: "deals", from: STAGE_START })],
    });
    assertNear(dealt.second("deals/end"), 1.2, "the card is dealt");
    for (const [played, card, x, second] of [[counted, "one", 0.1, 0.8], [counted, "one", 0.1, 3], [counted, "two", -0.1, 2], [counted, "two", -0.1, 3], [dealt, "one", 0.1, 2]] as const) {
      assertNear(distanceOf(played.frame(card, null, second).position, { x, y: 0.51, z: 0.6 }), 0, `${card} at ${second}`);
    }
  });

  test.each([false, true])("a held thing slides in its holder, and another holder takes it over, bearing %s", (bearing): void => {
    const onto: AutoMovieMotionHandling.IRest = { a: onTable(0.1), b: onPart("one", "bottom"), clear: 0.02 };
    const lying = placeBox({ id: "one", half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: { x: 0.1, y: 0.51, z: 0.6 } });
    const turned = { type: "offset" as const, from: onto.b, by: { position: ORIGIN, rotation: turnedBy("z", 180) } };
    const played = playActs({
      seconds: 3, bodies: [arm, table, lying],
      statements: [
        AutoMovieMotionFingerActs.regrasp({
          id: "slides", from: STAGE_START, arrives: 0.8, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] } : UNSTATED,
          move: {
            type: "slides", grip: { a: onPart("table", "top"), b: turned }, hold: { x: { type: "open" } },
            way: { points: [{ place: { x: -0.05, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
          },
        }),
        AutoMovieMotionFingerActs.regrasp({
          id: "changes", from: { type: "instant", id: "slides/end" }, arrives: 0.7, stance: UNSTATED,
          move: { type: "changes", from: { a: { type: "offset", from: onPart("table", "top"), by: { position: { x: -0.05, y: 0, z: 0 }, rotation: LEVEL } }, b: turned }, to: { a: tip, b: onPart("one", "top"), hold: OPEN }, overlap: 0.2, holds: null, closes: null },
        }),
      ],
    });
    if (bearing) assertRootBearing(played, "slides", "arm", 0);
    assertNear(played.second("slides/regrasped"), 0.8, "it has slid");
    assertNear(played.second("changes/regrasped"), 1.5, "the other one has it");
    assertNear(played.second("changes/end"), 1.7, "the first one has let go");
    for (const body of ["arm", "one"])
      assertActJoins(played, body, [body === "arm" ? "tip" : "top"], ["slides/regrasped", "changes/regrasped", "changes/end"]);
    for (const second of [0.8, 1.2, 1.7]) assertNear(distanceOf(played.frame("one", null, second, "left").position, { x: -0.05, y: 0.51, z: 0.6 }), 0, `place at ${second}`);
    for (const second of [1.5, 1.7, 2.4, 3]) assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("one", "top", second).position), 0, `new grip at ${second}`);
  });

  test.each([null, 2])("two ends tap their own places with the force %s, and the act ends with the last tap when none of them goes back", (force): void => {
    const types = AutoMovieMotionFingerActs.text({
      id: "types", from: STAGE_START, stance: UNSTATED,
      voices: [
        { id: "left", end: tip, hold: OPEN, force, clear: 0.02, sites: [{ on: onTable(0.1), when: 0.6, lasts: 0.1 }] },
        { id: "right", end: onPart("other", "tip"), hold: OPEN, force, clear: 0.02, sites: [{ on: onTable(-0.1), when: 0.8, lasts: 0.1 }] },
      ],
      places: [], returns: [],
    });
    for (const voice of ["left", "right"])
      assert.deepEqual(findStatement(types, `way/taps/way/${voice}/way/touch0`, "relation").load, force === null ? undefined : { type: "force", normal: force });
    const played = playActs({ seconds: 2, gravity: 0, bodies: [arm, other, table], statements: [types] });
    for (const [voice, body] of [["left", "arm"], ["right", "other"]] as const)
      assertActJoins(played, body, ["tip"], ["contact0", "leave0"].map((name) => `types/way/taps/way/${voice}/${name}`));
    assertNear(played.second("types/typed"), 0.9, "typed");
    assertNear(played.second("types/end"), 0.9, "end");
    assertNear(distanceOf(played.frame("arm", "tip", 0.65).position, { x: 0.1, y: 0.5, z: 0.6 }), 0, "first end taps");
    assertNear(distanceOf(played.frame("other", "tip", 0.85).position, { x: -0.1, y: 0.5, z: 0.6 }), 0, "second end taps");
  });

  test.each([
    { pace: { type: "even", ramp: 0.1 } }, { pace: { type: "eased", peak: 1 / 3 } },
  ] as const)("a leaf is turned at the pace $pace, and the act ends with it when the end does not go back", ({ pace }): void => {
    const played = playActs({
      seconds: 2.2, gravity: 0,
      bodies: [arm, { id: "book", rig: BOOK, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0.6, z: 0.6 }, rotation: LEVEL }, values: [{ of: "hinge", value: 15 }] } }],
      statements: [AutoMovieMotionFingerActs.turnPage({
        id: "turns", from: STAGE_START, grip: { a: tip, b: onPart("book", "edge"), hold: OPEN }, hinge: { body: "book", of: "hinge" }, lies: 15, angle: 120,
        arrives: 0.6, turns: 0.8, pace, stance: UNSTATED, returns: null,
      })],
    });
    for (const second of [0, 0.3, 0.6]) assertNear(played.value("book", "hinge", second), 15, `it lies at ${second}`, 0.01);
    for (const side of ["left", "right"] as const) assertNear(rateAt(played, "book", "hinge", 0.6, side), 0, `rate as the edge is held from the ${side}`, 0.5);
    const passes = [0.15, 0.2, 0.4, 0.6, 0.65].map((later) => [later, played.value("book", "hinge", 0.6 + later)] as const);
    const detail = `degrees on the way: ${JSON.stringify([passes, answersOf(played, "turns/way/turns/way/drives")])}`;
    // 105 degrees in 0.8 s with two ramps of 0.1 s, each of which costs half its time. An eased turn is 6 degrees behind at 0.2 s.
    if (pace.type === "even") for (const [later, value] of passes) assertNear(value, 15 + (105 / 0.7) * (later - 0.05), detail, 0.5);
    // Its greatest speed comes early, so it is beyond the middle at half of its time.
    else assert.ok(passes[2]![1] > 15 + 105 / 2 + 5, detail);
    assertNear(played.second("turns/turned"), 1.4, "turned");
    assertNear(played.second("turns/end"), 1.4, "end");
    assertNear(played.value("book", "hinge", 1.4), 120, "it is turned", 0.5);
  });

  test("a drawn end calls off every piece at one moment, and each piece begins at the end of the one before", (): void => {
    const until = { ...STAGE_START, offset: drawnAbout(1.5) };
    const deals = (id: string): AutoMovieMotionFingerActs.ICountMoney.IPiece => ({
      grip: { a: tip, b: onPart(id, "top") }, place: { a: onPart("table", "top"), b: onPart(id, "bottom"), clear: 0.02 },
      arrives: 0.7, releases: 0.1, opens: null, stays: null, stance: UNSTATED, returns: null,
    });
    const counts = AutoMovieMotionFingerActs.countMoney({ id: "counts", from: STAGE_START, until, pieces: [deals("one"), deals("two"), deals("three")] });
    const name = "@FingerActs/cut.offset";
    assert.deepEqual(sharedDraws(counts), new Map([[1.5, name]]));
    for (const [index, begin] of ["@FingerActs/begin", "@FingerActs/piece0/end", "@FingerActs/piece1/end"].entries()) {
      assert.deepEqual(findStatement(counts, `piece${index}/way`, "group").until, { ...STAGE_START, offset: { type: "shared", id: name, number: until.offset } });
      assert.deepEqual(findStatement(counts, `piece${index}/begin`, "instant").bounds, [{ after: at(begin), least: 0, most: 0 }]);
    }
  });

  test("a cut calls off the taps and the return, and the bearing of the act outlasts it", (): void => {
    const back: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.45 };
    const played = playActs({
      seconds: 1.6, gravity: 0, bodies: [arm, table],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 1.2 } },
        AutoMovieMotionFingerActs.text({
          id: "types", from: STAGE_START, until: { type: "instant", id: "cut" },
          stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
          voices: [{ id: "index", end: tip, hold: OPEN, force: null, clear: 0.02, sites: [{ on: onTable(0.1), when: 0.6, lasts: 0.3 }] }],
          places: [], returns: [{ end: tip, target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    for (const [name, second] of [["typed", 0.9], ["end", 1.4]] as const) assertNear(played.second(`types/${name}`), second, name);
    assertMovingCut(played, "arm", "tip", 1.2);
    assertOutlastingBearing(played, "types", "arm", 0);
    assert.ok(distanceOf(played.frame("arm", "tip", 1.4).position, back) > 0.001, "the return was interrupted");
  });

  test("a cut calls off every piece, and the bearing of each piece still holds for its planned time", (): void => {
    // The bar ends in a round cap at its tip. A cut frees each piece, so none may lie in that cap.
    const clear = 0.025;
    const below = (id: string, z: number) => placeBox({ id, half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: { x: 0, y: HELD.y - 0.01 - clear, z } });
    const deals = (body: string, z: number, card: string, x: number): AutoMovieMotionFingerActs.ICountMoney.IPiece => ({
      grip: { a: onPart(body, "tip"), b: { type: "offset", from: onPart(card, "top"), by: { position: { x: 0, y: clear, z: 0 }, rotation: LEVEL } }, hold: OPEN }, place: { a: onTable(x), b: onPart(card, "bottom"), clear: 0.02 },
      arrives: 0.7, releases: 0.1, opens: null, stays: null,
      stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart(body), on: worldAt({ x: 0, y: 0, z }) }] },
      returns: { end: onPart(body, "tip"), target: worldAt({ x, y: 0.7, z: 0.6 }), arrives: 0.4, stance: UNSTATED },
    });
    const played = playActs({
      seconds: 2.6, gravity: 0, bodies: [arm, other, table, below("one", HELD.z), below("two", 1.2 - HELD.z)],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 1 } },
        AutoMovieMotionFingerActs.countMoney({
          id: "counts", from: STAGE_START, until: { type: "instant", id: "cut" }, pieces: [deals("arm", 0, "one", 0.1), deals("other", 1.2, "two", -0.1)],
        }),
      ],
    });
    // The second piece is called off before it begins. Its planned times still bound its bearing.
    for (const [name, second] of [["piece0/end", 1.2], ["piece1/begin", 1.2], ["piece1/end", 2.4], ["end", 2.4]] as const)
      assertNear(played.second(`counts/${name}`), second, name);
    assertMovingCut(played, "arm", "tip", 1);
    assertOutlastingBearing(played, "counts/piece0", "arm", 0);
    assertOutlastingBearing(played, "counts/piece1", "other", 0, 1.2);
    assertNear(distanceOf(played.frame("one", null, 2.4).position, { x: 0.1, y: 0.51, z: 0.6 }), 0, "the first piece stays on its mark");
    assert.ok(distanceOf(played.frame("two", null, 2.4).position, { x: -0.1, y: 0.51, z: 0.6 }) > 0.1, "the second piece is not laid down");
  });

  test("a piece is counted as its member opens, and it stays on its mark for a stated time", (): void => {
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 3, y: 0, z: 0 }, values: { bend: -45 } });
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [arm, table, piece("one", HELD.z), member],
      statements: [AutoMovieMotionFingerActs.countMoney({
        id: "counts", from: STAGE_START, pieces: [{
          grip: { a: tip, b: onPart("one", "top"), hold: OPEN }, place: { a: onTable(0.1), b: onPart("one", "bottom"), clear: 0.02 },
          arrives: 0.7, releases: 0.2, stays: 0.6, stance: UNSTATED,
          opens: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -30 }], arrives: 0.2 },
          returns: { end: tip, target: worldAt({ x: 0.1, y: 0.7, z: 0.6 }), arrives: 0.4, stance: UNSTATED },
        }],
      })],
    });
    // It stays 0.6 s from when it is let go.
    for (const [name, second] of [["counted0", 0.9], ["piece0/way/places/end", 1.5], ["end", 1.3]] as const) assertNear(played.second(`counts/${name}`), second, name);
    assertNear(played.value("member", "bend", 0.7), -45, "closed until it lies there", 0.6);
    assertNear(played.value("member", "bend", 0.9), -30, "open as it is counted", 0.6);
    for (const second of [0.7, 0.9, 1.5]) assertNear(distanceOf(played.frame("one", null, second, "left").position, { x: 0.1, y: 0.51, z: 0.6 }), 0, `it lies there at ${second}`);
    for (const body of ["arm", "one", "member"]) assertActJoins(played, body, [null], ["counts/piece0/contact", "counts/counted0", "counts/end", "counts/piece0/way/places/end"]);
  });

  test.each(["the act", "another statement"])("another holder takes a thing over from %s for a stated time while a member closes", (first): void => {
    const lying = placeBox({ id: "one", half: { x: 0.03, y: 0.01, z: 0.03 }, mass: 0.01, at: { x: 0, y: 0.515, z: 0.6 } });
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 2, y: 0, z: 0 } });
    const topClear = { type: "offset" as const, from: onPart("one", "top"), by: { position: { x: 0, y: 0.025, z: 0 }, rotation: LEVEL } };
    const restAt = { type: "offset" as const, from: onTable(0), by: { position: { x: 0, y: 0.005, z: 0 }, rotation: LEVEL } };
    const turned = { type: "offset" as const, from: onPart("one", "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } };
    const keeps = { a: restAt, b: turned };
    const played = playActs({
      seconds: 2.2, gravity: 0, bodies: [arm, table, lying, member],
      statements: [...(first === "the act" ? [] : [AutoMovieMotionContact.hold({
        ...keeps, id: "keeps", from: STAGE_START, lasts: { type: "instant", id: "changes/end" }, stance: UNSTATED,
      })]), AutoMovieMotionFingerActs.regrasp({
        id: "changes", from: STAGE_START, arrives: 0.6, stance: UNSTATED,
        move: {
          type: "changes",
          from: first === "the act" ? keeps : null,
          to: { a: tip, b: topClear, hold: OPEN },
          overlap: 0.2, holds: 0.6,
          closes: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -45 }], arrives: 0.15 },
        },
      })],
    });
    assertNear(played.second("changes/regrasped"), 0.6, "regrasped");
    assertNear(played.second("changes/end"), 0.8, "end after overlap");
    for (const body of ["arm", "one"]) assertActJoins(played, body, [null], ["changes/regrasped", "changes/end"]);
    for (const second of [0, 0.3, 0.6, 0.8]) assertNear(distanceOf(played.frame("one", null, second, "left").position, { x: 0, y: 0.515, z: 0.6 }), 0, `the first one has it at ${second}`);
    assertNear(played.value("member", "bend", 0.85), -45, "closing member reached", 0.6);
    for (const second of [0.6, 0.9, 1.35]) {
      assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("one", "top", second, "left").position), 0.025, `held during finite holds at ${second}`);
    }
  });
});
