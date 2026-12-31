import { AutoMovieGeometryTolerance } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { at } from "../../internal/statement/at";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { compileActs } from "../../internal/test/staging/compileActs";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { listMissed } from "../../internal/test/staging/listMissed";
import { onPart } from "../../internal/statement/onPart";
import { sum } from "../../internal/statement/sum";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { AutoMovieMotionClosing } from "./AutoMovieMotionClosing";
import { readClosingGap } from "../../internal/test/staging/readClosingGap";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

// The jaw moves along X. Its face is 20 mm from the back of the solid.
const JAW_ERROR = 0.005 * 0.02;
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const SIDES = [{ id: "left", sign: 1 }, { id: "right", sign: -1 }] as const;

/** Two jaws that slide toward each other. The value of each is the distance of its face from the middle. */
const VICE: IAutoMovieRig = {
  type: "rig", id: "vice",
  links: [{ id: "bed", mass: null, solids: [] }, ...SIDES.map(({ id, sign }): IAutoMovieRigLink => ({
    id: `${id}Jaw`, mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN },
    solids: [{ kind: "box", id: `${id}Hull`, material: "steel", halfExtents: { x: 0.01, y: 0.03, z: 0.03 }, transform: { position: { x: 0.01 * sign, y: 0, z: 0 }, rotation: STILL } }],
  }))],
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  joints: SIDES.map(({ id, sign }): IAutoMovieRigJoint => ({
    id, parent: "bed", child: `${id}Jaw`, frame: { position: ORIGIN, rotation: STILL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: sign, y: 0, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0.08 }] },
  })),
};

describe("Members that close and members that stand between others", (): void => {
  const member = (id: string, later: number) => ({ solid: { body: "vice", part: `${id}Jaw` }, by: [{ body: "vice", of: id }] as const, later, spread: 0.001 });

  // The hold is never over, so a way to open says nothing about it.
  const never: AutoMovieMotionClosing.IClose.IParting = { begins: 0.4, solid: 0.2, bends: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }] };
  test.each([8, 16])("a fixed hold must fit every delay and the opening of %i members", (count) => {
    const block = placeBox({ id: "block", half: { x: 0.03, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN });
    for (const begins of [0, 0.25, 1.25]) {
      for (const later of [0, 0.75, 1, 1.25, 0]) {
        let reads = 0;
        const grip = AutoMovieMotionClosing.close({
          id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0, closes: 0, depth: 0.001, lasts: at("close"),
          opens: never.bends, parts: begins === 0 ? null : { ...never, begins },
          members: Array.from({ length: count }, (_, i) => ({
            ...member(String(i), 0), get later() { ++reads; return i % 2 === 0 ? 0 : later; },
          })),
        });
        assert.equal(reads, count);
        // Compile the actual hold clock without movement. Mechanical limits cannot move either end.
        const clock = { ...grip, statements: grip.statements.filter((one) => one.type === "instant") };
        const result = compileActs({ seconds: 1, bodies: [block], statements: [clock] });
        assert.equal(result.success, later + begins <= 1, JSON.stringify({ later, begins, errors: result.success ? [] : result.errors }));
        if (!result.success) assert.ok(result.errors.some(({ reason, path }) => /grips/.test(reason + path)), JSON.stringify(result.errors));
        const bounds = findStatement(grip, "end", "instant").bounds!;
        assert.ok(bounds.length <= 3, "equal delays share a bound");
      }
    }
  });

  test.each([0, 1, 8, 16])("prepare one solid set per closing member only when used, %i members", (count) => {
    for (const body of ["vice", "other", "vice"]) {
      let reads = 0;
      const members = Array.from({ length: count }, (_, i) => ({
        ...member(String(i), 0),
        get solid() { ++reads; return { body, part: `jaw${i}` }; },
      }));
      const bend = { coordinate: { body, of: "left" }, value: 0.07 };
      const group = AutoMovieMotionClosing.close({
        id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.001, lasts: 1,
        opens: [bend], members, stands: [bend], parts: never,
      });
      assert.equal(reads, count);
      const way = findStatement(group, "way", "group");
      assert.deepEqual(way.statements.map(({ id }) => id), [
        ...(count === 0 ? [] : ["solid", "apart"]), ...members.map((_, i) => `enters${i}`),
        "opens0", ...members.map((_, i) => `closes${i}`), "stands0", "parts0",
      ]);
      if (count === 0) continue;
      const solid = findStatement(group, "way/solid", "meeting");
      assert.equal(findStatement(group, "way/apart", "meeting").a, solid.a);
      assert.deepEqual(solid.a.only, members.map((_, i) => ({ body, part: `jaw${i}` })));
      for (let i = 0; i < count; ++i) {
        const read = (id: string) => {
          const { aim } = findStatement(group, `way/${id}${i}`, "goal");
          assert.ok(aim.type === "measure" && aim.measure.type === "clearance");
          return aim.measure.a;
        };
        const entry = read("enters");
        assert.deepEqual(entry, { bodies: [body], only: [{ body, part: `jaw${i}` }] });
        assert.equal(read("closes"), entry);
        if (count === 1) assert.equal(entry, solid.a);
      }
    }
  });

  test.each<[number, AutoMovieMotionClosing.IClose.IParting | null]>([[0.02, null], [0.045, never]])("each jaw stops at a block of %d m, the second one later", (half, parts): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        { id: "vice", rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.001, lasts: null,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 }],
        members: [member("left", 0), member("right", 0.2)], parts,
      })],
    });
    assertNear(played.second("grips/closed"), 1, "closed");
    assertNear(played.value("vice", "left", 0.4), 0.09, "left open");
    assertNear(played.value("vice", "right", 0.4), 0.07, "right open");
    for (const second of [1, 1.5, 2]) assertNear(played.value("vice", "left", second), half, `left at ${second}`, JAW_ERROR);
    for (const second of [1.2, 1.5, 2]) assertNear(played.value("vice", "right", second), half, `right at ${second}`, JAW_ERROR);
    assert.ok(played.value("vice", "right", 1) > half + 0.001, "the second one is still on its way");
    for (let step = 0; step <= 100; step++) for (const { id } of SIDES) assert.ok(played.value("vice", id, step / 50) >= half - JAW_ERROR, `${id} goes in at ${step / 50}`);
  });

  test.each([0, sum(0.3, { value: 0.3, factor: -1 }), 0.5, { type: "drawn", law: "even", mean: 0.4, deviation: 0.1, per: "occurrence", seed: 7 }] as const)(
    "a jaw and a stated bend close for %j seconds on one clock", (lasts): void => {
      const group = AutoMovieMotionClosing.close({
        id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.001, lasts,
        opens: [
          { coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 },
          { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 },
        ],
        members: [member("left", 0)], stands: [{ coordinate: { body: "vice", of: "right" }, value: 0.03, spread: 0.001 }], parts: null,
      });
      for (const id of ["closes0", "stands0"])
        assert.equal(findStatement(group, `way/${id}`, "goal").when.type, lasts === 0 ? "moment" : "interval");
      const played = playActs({
        seconds: 2,
        bodies: [
          { id: "vice", rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
          placeBox({ id: "block", half: { x: 0.03, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
        ],
        statements: [group],
      });
      const end = played.second("grips/end");
      // A sum that comes to nothing has to end where the literal 0 does.
      if (typeof lasts === "number") assertNear(end, 1 + lasts, "end");
      else if (lasts.type === "sum") assertNear(end, 1, "end of a worked out 0 s");
      else assertNear(end, 1.4, "drawn end", 0.1);
      for (const second of [1, end]) for (const side of ["left", "right"] as const) {
        assertNear(played.value("vice", "left", second, "along", side), 0.03, `left ${second} ${side}`, JAW_ERROR);
        assertNear(played.value("vice", "right", second, "along", side), 0.03, `right ${second} ${side}`);
      }
    },
  );

  test("the members alone give way to the thing until the hold is over, and each to the other behind it", (): void => {
    const group = AutoMovieMotionClosing.close({
      id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.001, lasts: 1,
      opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }], members: [member("left", 0)], parts: never,
    });
    const [solid, apart] = ["way/solid", "way/apart"].map((path) => findStatement(group, path, "meeting"));
    assert.deepEqual(solid!.law, { type: "solid", depth: 0.001, moves: "a" });
    assert.deepEqual(apart!.law, { type: "solid", depth: 0.001 });
    assert.deepEqual(solid!.during.to, apart!.during.from);
    const entry = findStatement(group, "way/enters0", "goal");
    assert.ok(entry.when.type === "moment");
    assert.deepEqual(entry.approach?.from, entry.when.at);
    // The joints of a member close it, and the thing does not come to it.
    for (const path of ["way/enters0", "way/closes0"]) {
      const { by, roots } = findStatement(group, path, "goal");
      assert.deepEqual([by, roots], [[{ body: "vice", of: "left" }], []], path);
    }
  });

  test.each([[0, 0.06], [0.2, 0.06], [0, 0.03], [0.2, 0.03]] as const)("jaws begin to open before the hold is over with %d seconds of contact behind it and the left jaw at %d", (solid, left): void => {
    const half: number = 0.03;
    const played = playActs({
      seconds: 2.5, report: ["near"],
      bodies: [
        { id: "vice", rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", from: { ...STAGE_START, offset: 0.2 }, on: { bodies: ["block"] }, arrives: 0.3, closes: 0.5, depth: 0.001, lasts: 1,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 }],
        members: [member("left", 0), member("right", 0.2)],
        parts: {
          begins: 0.4, solid,
          bends: [{ coordinate: { body: "vice", of: "left" }, value: left, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.09, spread: 0.001 }],
        },
      })],
    });
    assertNear(played.second("grips/end"), 2, "end");
    const after = played.report.pairs.filter(({ meeting }) => meeting?.path.join("/") === "grips/way/apart");
    // A solid pair is listed while the left jaw stays against the block.
    assert.deepEqual(after.map(({ answer }) => answer.interval), solid > 0 && left === half ? [{ start: 2, end: 2.2 }] : [], JSON.stringify(played.report.pairs));
    for (const { id } of SIDES) {
      for (const second of [0, 0.1, 0.2]) assertNear(played.value("vice", id, second), 0.08, `${id} rests before the act at ${second}`);
      for (const second of [1.3, 1.6]) assertNear(played.value("vice", id, second), half, `${id} is closed at ${second}`, JAW_ERROR);
      if (id === "right" || left === 0.06) assert.ok(played.value("vice", id, 1.8) > half + 0.003, `${id} is on its way`);
      else assertNear(played.value("vice", id, 1.8), half, "the left jaw stays against the block");
    }
    assertNear(played.value("vice", "left", 2), left, "left at its stated place");
    assertNear(played.value("vice", "right", 2), 0.09, "right open again");
  });

  test.each([0.0001, 0.001])("two delayed jaws stop at their own contacts with %d m of allowed penetration", (depth) => {
    const half = 0.03;
    const played = playActs({
      seconds: 2,
      bodies: [
        { id: "vice", rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth, lasts: null,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 }],
        members: [member("left", 0.1), member("right", 0.4)], parts: null,
      })],
    });
    for (const [index, id, contact] of [[0, "left", 1.1], [1, "right", 1.4]] as const) {
      assert.ok(played.value("vice", id, contact - 0.2) > half + JAW_ERROR);
      for (const side of ["left", "right"] as const) {
        assertNear(played.value("vice", id, contact, "along", side), half, "jaw face", JAW_ERROR);
        const state = played.reader.read({ second: contact, side, rates: true }).bodies[0];
        assert.ok(state?.type === "present" && state.rates);
        assertNear(state.rates[index]!, 0, "jaw stops", 0.001);
      }
      for (let i = 0; i <= 100; i++) assert.ok(played.value("vice", id, i / 50) >= half - depth);
    }
  });

  test("a member stands in the middle of its gap and goes with it", (): void => {
    const post = (id: string, x: number) => placeBox({ id, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: 1, at: { x, y: 0.7, z: 0.7 }, velocity: { x: 0, y: 0, z: 0.05 } });
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), post("one", -0.05), post("two", 0.15)],
      statements: [AutoMovieMotionClosing.thread({
        id: "threads", from: STAGE_START, arrives: 1, lasts: null,
        members: [{
          frame: onPart("arm", "tip"), gap: [onPart("one", "middle"), onPart("two", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })),
          // The turns are absent, which leaves them open.
          hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } },
        }],
      })],
    });
    for (const second of [1, 1.5, 2]) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, { x: 0.05, y: 0.7, z: 0.7 + 0.05 * second }), 0, `gap at ${second}`);
    }
  });

  test.each([0.001, 0.035])("a member too short to reach stops at its nearest limit with a spread of %d", (spread): void => {
    const shortVice: IAutoMovieRig = {
      ...VICE,
      id: "shortVice",
      joints: SIDES.map(({ id, sign }): IAutoMovieRigJoint => ({
        id, parent: "bed", child: `${id}Jaw`, frame: { position: ORIGIN, rotation: STILL },
        motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: sign, y: 0, z: 0 }, range: { least: 0.04, most: 0.1 }, rest: 0.08 }] },
      })),
    };
    const { played } = drawActs({
      seconds: 2,
      bodies: [
        { id: "vice", rig: shortVice, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: 0.01, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.3, closes: 0.5, depth: 0.001, lasts: null,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.09, spread: 0.001 }],
        members: [{ ...member("left", 0), spread }, member("right", 0)], parts: null,
      })],
    });
    // The 40 mm jaw stop leaves a 30 mm gap on either side of the block.
    const answer = played.report.statements.find(({ statement }) => statement.path.join("/") === "grips/way/closes0");
    assert.ok(answer && answer.answers.length > 0);
    if (spread === 0.001) assert.ok(listMissed(played).includes("grips/way/closes0"));
    else assert.ok(answer.answers.every(({ outcome }) => outcome.type === "met"));
    assert.ok(listMissed(played).includes("grips/way/closes1"));
    assertNear(played.value("vice", "left", 1.2), 0.04, "left stops at nearest limit", JAW_ERROR);
    if (spread === 0.001) {
      const outcome = answer.answers[0]!.outcome;
      assert.ok(outcome.type === "nearest" || outcome.type === "impossible");
      assert.equal(outcome.remains.unit, "m");
      assertNear(outcome.remains.value, 0.03, "gap from jaw stop to block", JAW_ERROR);
    }
  });

  /** An arm that rests in a block, opens to above it and turns two joints to close on it. */
  const clamps = (until?: AutoMovieMotionClosing.IClose["until"]): IPlayedActs => {
    const [lift, bend] = [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }];
    return playActs({
      seconds: 1.6,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "block", half: { x: 0.08, y: 0.08, z: 0.08 }, mass: null, at: { x: 0, y: 0.72, z: 0.72 } })],
      statements: [AutoMovieMotionClosing.close({
        id: "clamps", from: STAGE_START, ...(until === undefined ? {} : { until }), on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.002, lasts: null,
        opens: [{ coordinate: lift, value: 55, spread: 0.5 }, { coordinate: bend, value: -60, spread: 0.5 }],
        members: [{ solid: { body: "arm", part: "far" }, by: [lift, bend], later: 0, spread: 0.002 }], parts: null,
      })],
    });
  };

  test("a member that turns closes on a block from the side to which it opens", (): void => {
    const played = clamps();
    assertNear(played.second("clamps/open"), 0.4, "open");
    assertNear(played.second("clamps/closed"), 1, "closed");
    const gap = readClosingGap(played, "arm", ["far"], "block");
    const spans = [gap(0, 0.4, 24), gap(0.4, 1, 36), gap(1, 1.6, 36)] as const;
    if (spans[1].first.least > 0.002 && spans[1].last.least <= 0.002
      && spans.every(({ shown }) => shown.shown.least >= -0.002)) return;
    assert.fail(JSON.stringify(spans));
  });

  test("a member that is called off before it touches stays off the block", (): void => {
    const { first, last } = readClosingGap(clamps({ ...STAGE_START, offset: 0.45 }), "arm", ["far"], "block")(0.45, 1.6, 1);
    assert.ok(first.least > 0.002 && last.least > 0.002, JSON.stringify({ first, last }));
  });

  const post = (id: string, x: number, z: number = 0.7) => placeBox({ id, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: null, at: { x, y: 0.7, z } });

  test("two members stand in their gaps for the time that is stated", (): void => {
    const finite = playActs({
      seconds: 2, bodies: [placeReacher({ id: "one", length: 0.5, at: { x: -0.3, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: 0.3, y: 0, z: 0 } }), post("p1", -0.4), post("p2", -0.2), post("p3", 0.2), post("p4", 0.4)],
      statements: [AutoMovieMotionClosing.thread({
        id: "threads", from: STAGE_START, arrives: 0.8, lasts: 0.4,
        members: [
          { frame: onPart("one", "tip"), gap: [onPart("p1", "middle"), onPart("p2", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "one", of })), hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } },
          { frame: onPart("two", "tip"), gap: [onPart("p3", "middle"), onPart("p4", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "two", of })), hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } },
        ],
      })],
    });
    assertNear(finite.second("threads/end"), 1.2, "finite end");
    for (const second of [0.8, 1, 1.2]) {
      assertNear(distanceOf(finite.frame("one", "tip", second).position, { x: -0.3, y: 0.7, z: 0.7 }), 0, `one at ${second}`);
      assertNear(distanceOf(finite.frame("two", "tip", second).position, { x: 0.3, y: 0.7, z: 0.7 }), 0, `two at ${second}`);
    }
  });

  test.each([
    ["states no time", 0],
    ["ends at its own arrival", at("instant/arrival")],
    ["ends at a moment that comes with its arrival", { ...STAGE_START, offset: 0.7 }],
  ] as const)("a member whose stay %s is in its gap at its arrival", (_, lasts): void => {
    const zero = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), post("one", -0.05), post("two", 0.15)],
      statements: [AutoMovieMotionClosing.thread({
        id: "instant", from: STAGE_START, arrives: { ...STAGE_START, offset: 0.7 }, lasts,
        members: [{ frame: onPart("arm", "tip"), gap: [onPart("one", "middle"), onPart("two", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })), hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } }],
      })],
    });
    assertNear(zero.second("instant/arrival"), 0.7, "arrival", 1e-9);
    assertNear(zero.second("instant/end"), 0.7, "it ends at its arrival", 1e-9);
    assertNear(distanceOf(zero.frame("arm", "tip", 0.7).position, { x: 0.05, y: 0.7, z: 0.7 }), 0, "it reaches its gap");
    // The place alone could be met by chance, so the wish itself has to be judged at that moment.
    const wish = zero.report.statements.find(({ statement }) => statement.path.join("/") === "instant/way/gap0");
    assert.ok(wish && wish.answers.length > 0);
    for (const { interval, outcome } of wish.answers) {
      assertNear(interval.start, 0.7, "judged from its arrival", 1e-9);
      assertNear(interval.end, 0.7, "judged at its arrival alone", 1e-9);
      assert.equal(outcome.type, "met");
    }
  });

  test("a digit of two joints stands between two posts", (): void => {
    const digitRig: IAutoMovieRig = {
      type: "rig", id: "hand",
      materials: [{ id: "skin", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "palm", mass: null, solids: [] },
        { id: "proximal", mass: { mass: 0.05, centre: { x: 0, y: 0, z: 0.05 }, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
        { id: "distal", mass: { mass: 0.03, centre: { x: 0, y: 0, z: 0.04 }, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
      ],
      joints: [
        {
          id: "knuckle", parent: "palm", child: "proximal", frame: { position: ORIGIN, rotation: STILL },
          motion: { type: "axes", axes: [
            { id: "abduction", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 45 }, rest: 0 },
            { id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -30, most: 90 }, rest: 10 },
          ] },
        },
        {
          id: "pip", parent: "proximal", child: "distal", frame: { position: { x: 0, y: 0, z: 0.1 }, rotation: STILL },
          motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -90, most: 0 }, rest: -20 }] },
        },
      ],
      sites: [{ id: "pad", surface: { type: "point" }, on: { type: "link", id: "distal", frame: { position: { x: 0, y: 0, z: 0.08 }, rotation: LEVEL } } }],
    };
    const digitPlayed = playActs({
      seconds: 1.5,
      bodies: [
        { id: "hand", rig: digitRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "left", half: { x: 0.01, y: 0.02, z: 0.01 }, mass: null, at: { x: -0.02, y: 0.02, z: 0.15 } }),
        placeBox({ id: "right", half: { x: 0.01, y: 0.02, z: 0.01 }, mass: null, at: { x: 0.04, y: 0.02, z: 0.15 } }),
      ],
      statements: [AutoMovieMotionClosing.thread({
        id: "digit", from: STAGE_START, arrives: 0.6, lasts: 0.3,
        members: [{
          frame: onPart("hand", "pad"), gap: [onPart("left", "middle"), onPart("right", "middle")],
          by: [{ body: "hand", of: "knuckle", axis: "abduction" }, { body: "hand", of: "knuckle", axis: "flexion" }, { body: "hand", of: "pip" }],
          hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } },
        }],
      })],
    });
    assertNear(distanceOf(digitPlayed.frame("hand", "pad", 0.75).position, { x: 0.01, y: 0.02, z: 0.15 }), 0, "digit threads gap");
  });

  test("a gap out of reach is told as missed, and the member stretches toward it", (): void => {
    const { played } = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), post("far1", -0.05, 3), post("far2", 0.15, 3)],
      statements: [AutoMovieMotionClosing.thread({
        id: "far", from: STAGE_START, arrives: 0.6, lasts: 0.3,
        members: [{ frame: onPart("arm", "tip"), gap: [onPart("far1", "middle"), onPart("far2", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })), hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } }],
      })],
    });
    assert.ok(listMissed(played).includes("far/way/gap0"));
    const tip = played.frame("arm", "tip", 0.75).position;
    assert.ok(tip.z > 0.9, "arm reaches toward the unreachable gap");
    const answer = played.report.statements.find(({ statement }) => statement.path.join("/") === "far/way/gap0");
    assert.ok(answer);
    const gaps = answer.answers.flatMap(({ outcome }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.unit === "m"
        ? [outcome.remains.value] : []);
    // Each held direction has its own answer. Compare the greatest miss with the largest component.
    const worst = Math.max(Math.abs(0.05 - tip.x), Math.abs(0.7 - tip.y), Math.abs(3 - tip.z));
    assertNear(Math.max(...gaps), worst, "worst axis of the unreachable gap", 0.001);
  });
});

test("a three-frame gap carries the held orientation of its member", () => {
  // The forearm finishes level, with the tip's own quarter turn about X.
  const target = reacherTip(0.5, { turn: 0, lift: 60, bend: -60 });
  const rotation = rotatedBy("x", 90);
  const mark = (x: number) => ({ type: "offset" as const, from: { type: "world" as const }, by: { position: { ...target, x }, rotation } });
  const zero = { type: "held", value: 0 } as const;
  const played = playActs({
    seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [AutoMovieMotionClosing.thread({
      id: "thread", from: STAGE_START, arrives: 1, lasts: 0.5,
      members: [{
        frame: onPart("arm", "tip"), gap: [mark(-0.12), mark(0.03), mark(0.09)],
        by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })),
        hold: { x: zero, y: zero, z: zero, turnX: zero, turnY: zero, turnZ: zero },
      }],
    })],
  });
  for (const second of [1, 1.25, 1.5]) for (const side of ["left", "right"] as const) {
    const tip = played.frame("arm", "tip", second, side);
    assert.ok(AutoMovieGeometryTolerance.withinPosition(tip.position, target, 0.5));
    assert.ok(AutoMovieGeometryTolerance.withinRotation(tip.rotation, rotation));
  }
});
