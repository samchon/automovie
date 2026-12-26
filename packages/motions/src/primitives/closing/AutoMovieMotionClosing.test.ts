import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { turnedBy } from "../../internal/statement/turnedBy";
import { AutoMovieMotionClosing } from "./AutoMovieMotionClosing";
import { readClosingGap } from "../../internal/test/staging/readClosingGap";
import { usePoseCounts } from "../../internal/test/staging/usePoseCounts";

const poseWork = usePoseCounts();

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
    const prepared = poseWork();
    assert.ok(prepared.executed > 0, JSON.stringify(prepared));
    assert.equal(prepared.active, 0);
    assert.equal(prepared.depth, 1, "a jaw pose must not recursively execute another pose");
    assertNear(played.second("grips/closed"), 1, "closed");
    assertNear(played.value("vice", "left", 0.4), 0.09, "left open");
    assertNear(played.value("vice", "right", 0.4), 0.07, "right open");
    for (const second of [1, 1.5, 2]) assertNear(played.value("vice", "left", second), half, `left at ${second}`, 0.0021);
    for (const second of [1.2, 1.5, 2]) assertNear(played.value("vice", "right", second), half, `right at ${second}`, 0.0021);
    assert.ok(played.value("vice", "right", 1) > half + 0.001, "the second one is still on its way");
    for (let step = 0; step <= 100; step++) for (const { id } of SIDES) assert.ok(played.value("vice", id, step / 50) >= half - 0.0021, `${id} goes in at ${step / 50}`);
    assert.deepEqual(poseWork(), prepared, "playing both jaws asks for no further pose");
  });

  test("jaws begin to open before the hold is over and stand open at its end", (): void => {
    const half: number = 0.03;
    const played = playActs({
      seconds: 2.5,
      bodies: [
        { id: "vice", rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", from: { ...STAGE_START, offset: 0.2 }, on: { bodies: ["block"] }, arrives: 0.3, closes: 0.5, depth: 0.001, lasts: 1,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 }],
        members: [member("left", 0), member("right", 0.2)],
        parts: {
          begins: 0.4, solid: 0.2,
          bends: [{ coordinate: { body: "vice", of: "left" }, value: 0.06, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.09, spread: 0.001 }],
        },
      })],
    });
    assert.equal(poseWork().depth, 1);
    assertNear(played.second("grips/end"), 2, "end");
    for (const { id } of SIDES) {
      for (const second of [0, 0.1, 0.2]) assertNear(played.value("vice", id, second), 0.08, `${id} rests before the act at ${second}`);
      for (const second of [1.3, 1.6]) assertNear(played.value("vice", id, second), half, `${id} is closed at ${second}`, 0.0021);
      assert.ok(played.value("vice", id, 1.8) > half + 0.003, `${id} is on its way`);
    }
    assertNear(played.value("vice", "left", 2), 0.06, "left open again");
    assertNear(played.value("vice", "right", 2), 0.09, "right open again");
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

  test("a member too short to reach names itself in a finding while stopping at its nearest limit", (): void => {
    const shortVice: IAutoMovieRig = {
      ...VICE,
      id: "shortVice",
      joints: SIDES.map(({ id, sign }): IAutoMovieRigJoint => ({
        id, parent: "bed", child: `${id}Jaw`, frame: { position: ORIGIN, rotation: STILL },
        motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: sign, y: 0, z: 0 }, range: { least: 0.04, most: 0.1 }, rest: 0.08 }] },
      })),
    };
    const { played, errors } = drawActs({
      seconds: 2,
      bodies: [
        { id: "vice", rig: shortVice, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: 0.01, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.3, closes: 0.5, depth: 0.001, lasts: null,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.09, spread: 0.001 }],
        members: [member("left", 0), member("right", 0)], parts: null,
      })],
    });
    const missed = played.report.statements.filter(({ statement, answers }) =>
      statement.path.join("/").startsWith("grips/way/close") && answers.some(({ outcome }) => outcome.type !== "met"),
    );
    assert.ok(errors.length > 0 || missed.length > 0, "short member must produce a finding");
    assert.ok(missed.length > 0, "report must name the unmet member goal");
    assert.equal(poseWork().depth, 1);
    assert.ok(poseWork().reused > 0, "unreachable holds also share identical requests");
    assertNear(played.value("vice", "left", 1.2), 0.04, "left stops at nearest limit", 0.002);
  });

  test("a turning-joint multi-joint member closes onto a block and respects until", (): void => {
    const block = placeBox({ id: "block", half: { x: 0.08, y: 0.08, z: 0.08 }, mass: null, at: { x: 0, y: 0.72, z: 0.72 } });
    const closeAct = (until?: { readonly type: "instant"; readonly id: string; readonly offset: number }) => AutoMovieMotionClosing.close({
      id: "clamps", from: STAGE_START, ...(until === undefined ? {} : { until }), on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.002, lasts: null,
      opens: [{ coordinate: { body: "arm", of: "lift" }, value: 55, spread: 0.5 }, { coordinate: { body: "arm", of: "bend" }, value: -60, spread: 0.5 }],
      members: [{ solid: { body: "arm", part: "far" }, by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }], later: 0, spread: 0.002 }],
      parts: null,
    });
    const full = playActs({ seconds: 1.6, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), block], statements: [closeAct()] });
    assertNear(full.second("clamps/closed"), 1, "closed");
    assert.ok(full.value("arm", "lift", 1.2) < 50, "turning joints closed downward onto block");
    const beforeCut = poseWork();

    const cut = playActs({ seconds: 1.6, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), block], statements: [closeAct({ type: "instant", id: "start", offset: 0.45 })] });
    assert.ok(Math.abs(cut.value("arm", "lift", 1.2) - full.value("arm", "lift", 1.2)) > 2, "until stops closing before contact");
    assert.equal(poseWork().depth, 1);
    assert.ok(poseWork().reused > beforeCut.reused, "cutting a movement retains shared pose work");
    const paths = [full, cut].map((played, i) => {
      const gap = readClosingGap(played, "arm", ["far"], "block");
      checkTurningGap(played, gap, i === 0 ? 1.6 : 0.45);
      return [gap(0, 0.4, 24), gap(0.4, 0.45, 3), gap(0.45, 1, 33), gap(1, 1.6, 36)];
    });
    for (const [i, path] of paths.entries()) {
      const held = i === 0 ? path : path.slice(0, 2);
      assert.ok(held.every((span) => span.shown.shown.least >= -0.002), JSON.stringify(held));
    }
  });

  test("a turning member already open reaches the same block without crossing it", (): void => {
    const member = { body: "arm", part: "far" };
    const opens = { lift: 55, bend: -60 };
    const played = playActs({
      seconds: 1.6,
      bodies: [
        placeReacher({ id: member.body, length: 0.5, at: ORIGIN, values: opens }),
        placeBox({ id: "block", half: { x: 0.08, y: 0.08, z: 0.08 }, mass: null, at: { x: 0, y: 0.72, z: 0.72 } }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "clamps", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.002, lasts: null,
        opens: [{ coordinate: { body: member.body, of: "lift" }, value: opens.lift, spread: 0.5 }, { coordinate: { body: member.body, of: "bend" }, value: opens.bend, spread: 0.5 }],
        members: [{ solid: member, by: [{ body: member.body, of: "lift" }, { body: member.body, of: "bend" }], later: 0, spread: 0.002 }],
        parts: null,
      })],
    });
    assertNear(played.second("clamps/open"), 0.4, "open");
    assertNear(played.second("clamps/closed"), 1, "closed");
    const gap = readClosingGap(played, member.body, [member.part], "block");
    const spans = [gap(0, 0.4, 24), gap(0.4, 1, 36), gap(1, 1.6, 36)];
    assert.ok(spans[0]!.first.least > 0);
    assert.ok(spans[1]!.last.least <= 0.002);
    assert.ok(spans.every((span) => span.shown.shown.least >= -0.002), JSON.stringify(spans));
  });

  test("the side of a turning approach follows its declared opening and clearance", (): void => {
    const results = [];
    for (const start of [{ lift: 40, bend: -80 }, { lift: 55, bend: -60 }]) {
      const bodies = [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: start }),
        placeBox({ id: "block", half: { x: 0.08, y: 0.08, z: 0.08 }, mass: null, at: { x: 0, y: 0.72, z: 0.72 } }),
      ];
      const initial = playActs({ seconds: 1.6, bodies, statements: [] });
      const before = readClosingGap(initial, "arm", ["far"], "block")(0, 0.4, 1).first.least;
      const opens = [
        { coordinate: { body: "arm", of: "lift" }, value: 55, spread: 0.5 },
        { coordinate: { body: "arm", of: "bend" }, value: -60, spread: 0.5 },
      ] as const;
      const played = playActs({
        bodies, seconds: 1.6, statements: [AutoMovieMotionClosing.close({
          id: "clamps", from: STAGE_START, on: { bodies: ["block"] },
          arrives: 0.4, closes: 0.6, depth: 0.002, lasts: null, opens,
          members: [{ solid: { body: "arm", part: "far" }, by: [opens[0].coordinate, opens[1].coordinate],
            later: 0, spread: 0.002 }], parts: null,
        })],
      });
      const distance = readClosingGap(played, "arm", ["far"], "block");
      checkTurningGap(played, distance, 1.6);
      const path = [distance(0, 0.4, 24), distance(0.4, 1, 36), distance(1, 1.6, 36)];
      const angles = [0, 0.4, 1, 1.6].map((at) =>
        opens.map(({ coordinate }) => played.value("arm", coordinate.of, at, undefined, at === 1.6 ? "left" : "right")));
      results.push({ start, before, angles, least: path.map(({ shown }) => shown.shown.least),
        placed: path[0]!.first.least, open: path[1]!.first.least, contact: path[1]!.last.least });
    }
    for (const { start, before, angles, least, placed, open, contact } of results) {
      if (before > 0) {
        assert.deepEqual(angles[0], [start.lift, start.bend], JSON.stringify(results));
        assertNear(placed, before, "initial clearance", 1e-9);
      }
      assert.ok(open > 0 && contact <= 0.002 && least.every((value) => value >= -0.002), JSON.stringify(results));
    }
  });

  test("thread supports finite lasts, lasts: 0, multiple members, articulated digits, and reports out-of-reach gaps", (): void => {
    const post = (id: string, x: number, z: number = 0.7) => placeBox({ id, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: null, at: { x, y: 0.7, z } });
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

    const zero = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), post("one", -0.05), post("two", 0.15)],
      statements: [AutoMovieMotionClosing.thread({
        id: "instant", from: STAGE_START, arrives: 0.7, lasts: 0,
        members: [{ frame: onPart("arm", "tip"), gap: [onPart("one", "middle"), onPart("two", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })), hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } }],
      })],
    });
    assertNear(zero.second("instant/end"), 0.7, "zero lasts ends at arrival");
    assertNear(distanceOf(zero.frame("arm", "tip", 0.7).position, { x: 0.05, y: 0.7, z: 0.7 }), 0, "zero lasts reaches gap");

    // A lightweight articulated two-joint digit rig threading a gap between two posts.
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
      sites: [{ id: "pad", surface: { type: "point" }, on: { type: "link", id: "distal", frame: { position: { x: 0, y: 0, z: 0.08 }, rotation: turnedBy("x", 0) } } }],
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

    const unreachable = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), post("far1", -0.05, 3), post("far2", 0.15, 3)],
      statements: [AutoMovieMotionClosing.thread({
        id: "far", from: STAGE_START, arrives: 0.6, lasts: 0.3,
        members: [{ frame: onPart("arm", "tip"), gap: [onPart("far1", "middle"), onPart("far2", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })), hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } }],
      })],
    });
    assert.ok(
      unreachable.errors.length > 0 || unreachable.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")),
      "out-of-reach gap must report a finding",
    );
    assert.ok(unreachable.played.frame("arm", "tip", 0.75).position.z > 0.9, "arm reaches toward the unreachable gap");
  });
});

/** Bound the played far capsule against the stationary block between readings. */
function checkTurningGap(
  { motion }: IPlayedActs,
  gap: ReturnType<typeof readClosingGap>,
  end: number,
): void {
  const cuts = new Set([0, end]);
  for (const body of motion.bodies) {
    for (const placement of body.placements) {
      assert.ok(placement.type === "free");
      for (const curve of [placement.place, placement.attitude])
        assert.equal(Cubic.stagedCurveVaries(motion.curves[curve]!, 0), false);
      cuts.add(placement.interval.start);
      cuts.add(placement.interval.end);
    }
  }
  const arm = motion.bodies.find(({ id }) => id === "arm")!;
  const turns = Array.from(arm.coordinates, (index, i) => {
    const { of, unit } = arm.rig.coordinates[i]!;
    assert.equal(unit, "deg");
    assert.ok(of === "turn" || of === "lift" || of === "bend");
    const curve = motion.curves[index];
    if (index < 0) return null;
    assert.ok(curve?.kind === "scalar" && !curve.repeats);
    for (const knot of curve.times) cuts.add(knot);
    // The two bars are 0.5 m each, including the rounded cap. Every point
    // is within one bar of the bend and two bars of the lift and post axes.
    return { curve, radius: of === "bend" ? 0.5 : 1 };
  });
  const up = (value: number): number =>
    value + Math.max(Number.MIN_VALUE, Math.abs(value) * Number.EPSILON);
  const knots = [...cuts].filter((time) => time >= 0 && time <= end).sort((a, b) => a - b);
  for (let i = 1; i < knots.length; ++i) {
    const a = knots[i - 1]!;
    const b = knots[i]!;
    let speed = 0;
    for (const turn of turns) {
      if (!turn) continue;
      const { times, coefficients } = turn.curve;
      const { piece, outside } = Cubic.locateCurvePiece(times, a, "right");
      if (outside) continue;
      // The Bernstein hull of the quadratic derivative includes both
      // endpoints and every interior extremum of the actual cubic's rate.
      const width = up(times[piece + 1]! - times[piece]!);
      const rate = Cubic.cubicHullBounds(coefficients, 4 * piece, width).maxAbsRate;
      speed = up(speed + up(turn.radius * up(rate * up(Math.PI / 180))));
    }
    const check = (from: number, to: number): void => {
      // Each endpoint covers half the interval. The distance to the fixed
      // block can drop by at most speed times the time from the nearer end.
      // At a knot the adjacent checks read its left and right limits.
      const { first, last } = gap(from, to, 1);
      const room = Math.min(first.least, last.least) + 0.002;
      const travel = up(speed * up(to - from)) / 2;
      if (-up(-room) >= travel) return;
      // Unresolved at the staging's time resolution is a failure.
      assert.ok(room >= 0 && to - from > 0.001, JSON.stringify({ from, to, first, last, travel }));
      const mid = from + (to - from) / 2;
      check(from, mid);
      check(mid, to);
    };
    check(a, b);
  }
}
