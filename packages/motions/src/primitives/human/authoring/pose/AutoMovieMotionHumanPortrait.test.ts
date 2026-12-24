import assert from "node:assert/strict";
import { test } from "vitest";

import {
  actingBends, actingDuring, actingEvent, actingMoves, actingPast,
} from "../../../../executable/cases/feature/actingCase";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanPortrait as Portrait } from "./AutoMovieMotionHumanPortrait";

const WINDOW = { start: "start", reached: "posed", leave: "leave", end: "end" } as const;
const LENS = { type: "root", entity: "camera" } as const;

test("the hips go over the bearing foot and the spine bends the same way", () => {
  for (const [over, azimuth, bend] of [["left", 90, -6], ["right", -90, 6]] as const) {
    const [hips, spine] = Portrait.contrapposto({ ...WINDOW, over, share: 0.5, line: 6 });
    assert.ok(hips?.type === "trunkLean" && spine?.type === "add");
    assert.deepEqual(hips.props.toward, { type: "heading", azimuth });
    assert.deepEqual(hips.props.shift, { shares: { hipHalfWidth: 0.5 } });
    assert.equal(hips.props.angle, undefined);
    assert.deepEqual(spine.props.angles.spine, [0, bend, 0]);
  }
});

test("the chest is turned from the line to the lens, not from where the body faces", () => {
  const { props } = Portrait.turn({ ...WINDOW, lens: LENS, degrees: 40 });
  assert.equal(props.share, "hips");
  assert.ok(props.by.type === "target" && props.by.target.type === "proportional");
  const { of } = props.by.target;
  assert.ok(of.type === "proportional");
  assert.equal(of.toward, LENS);
  assert.equal(of.yaw, 40);
});

test("the face is on the lens with the chin and the tilt that are asked for", () => {
  assert.deepEqual(Portrait.face({ ...WINDOW, lens: LENS }).map(({ type }) => type), ["lookAt"]);
  const [look, chin, tilt] = Portrait.face({ ...WINDOW, lens: LENS, chin: 5, tilt: { toward: "right", degrees: 10 } });
  assert.ok(look?.type === "lookAt" && chin?.type === "add" && tilt?.type === "lookTilt");
  assert.equal(look.props.target, LENS);
  assert.equal(look.props.end, "leave");
  assert.deepEqual(chin.props.angles.head, [5, 0, 0]);
  assert.deepEqual([tilt.props.toward, tilt.props.roll], ["right", 10]);
});

test("a body shows itself to a lens: over one foot, a shoulder first, the eyes on it, light beside the waist", () => {
  const point = { x: 0, y: 1.5, z: 3 };
  const lens = { type: "world", transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
  for (const [body, over, degrees] of [["m-average", "left", 40], ["f-small", "right", -40]] as const) {
    const sign: number = over === "left" ? 1 : -1;
    const [near, far] = over === "left" ? ["Right", "Left"] as const : ["Left", "Right"] as const;
    assert.deepEqual(playHumanOperand({
      name: `portrait-${body}`, performers: [{ subject: "a", body }],
      phases: { phases: [
        { name: "come", length: 1, fixed: true, event: false }, { name: "posed", length: 1, fixed: true },
        { name: "leave", length: 1, fixed: true },
      ] },
      declare: () => [
        ...Portrait.contrapposto({ ...WINDOW, over, share: 0.5, line: 6 }),
        Portrait.turn({ ...WINDOW, lens, degrees }),
        ...Portrait.face({ ...WINDOW, lens }),
        Portrait.daylight({ ...WINDOW, side: over, degrees: 15 }),
      ],
      promises: [
        // The hips go over the bearing foot by a share of their own breadth.
        {
          type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("posed"),
          along: { x: sign, y: 0, z: 0 }, minimum: 0.02,
        },
        actingBends("spine", "abduction", "posed", -6 * sign),
        // Turned off the line to its left, a body shows its right shoulder first.
        actingPast(`upperArm${near}`, "ahead", `upperArm${far}`, actingDuring("posed", "leave"), 0.1),
        { type: "aim", bone: "leftEye", at: { type: "world", point }, during: actingDuring("posed", "leave"), maximum: 5 },
        actingMoves(over === "left" ? "palmLeft" : "palmRight", "start", "posed", { minimum: 0.05 }),
        actingMoves("soleLeft", "start", "end", { maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE }),
        actingMoves("palmLeft", "start", "end", { maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE }),
      ],
    }), [], body);
  }
});

/** A pose that comes, stands and goes in a second each. */
const HELD = { phases: [
  { name: "come", length: 1, fixed: true, event: false }, { name: "posed", length: 1, fixed: true },
  { name: "leave", length: 1, fixed: true },
] };

test("hips a dozen half-widths beside the feet are refused for that way, not for want of a solver", () => {
  assert.deepEqual(playHumanOperand({
    name: "portrait-off-the-feet", phases: HELD,
    declare: () => Portrait.contrapposto({ ...WINDOW, over: "left", share: 12, line: 6 }),
    promises: [{ type: "refuse", axis: "shift" }],
  }), []);
});

test("an arm let out past its joint is refused, and one let out a little is not", () => {
  const out = (degrees: number) => playHumanOperand.refusals({
    name: "portrait-past-the-shoulder", phases: HELD,
    declare: () => [Portrait.daylight({ ...WINDOW, side: "left", degrees })],
  });
  assert.match(out(300)[0] ?? "played", / range /);
  assert.deepEqual(out(15), []);
});

test("one arm is let out, and a pose that is kept has no way back", () => {
  const passing = Portrait.daylight({ ...WINDOW, side: "right", degrees: 12 });
  assert.deepEqual(passing.props.angles, { rightUpperArm: [0, 12, 0] });
  assert.deepEqual(passing.props.fall, { start: "leave", end: "end" });
  const kept = Portrait.daylight({ ...WINDOW, leave: "end", side: "left", degrees: 12 });
  assert.equal(kept.props.fall, undefined);
});
