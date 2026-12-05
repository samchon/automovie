import type {
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieCheckLegality,
  IAutoMovieMotionHumanKickboxingRing,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieSchedule,
  IAutoMovieScheduleEntry,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";
import { of as kickboxingRingOf } from "../../../../../packages/motions/src/internal/kickboxing/kickboxing-ring/of";
import { prepareCorner as kickboxingRingPrepareCorner } from "../../../../../packages/motions/src/internal/kickboxing/kickboxing-ring/prepareCorner";
import { prepareClamp as kickboxingRingPrepareClamp } from "../../../../../packages/motions/src/internal/kickboxing/kickboxing-ring/prepareClamp";
import { prepareInside as kickboxingRingPrepareInside } from "../../../../../packages/motions/src/internal/kickboxing/kickboxing-ring/prepareInside";
import { foul as kickboxingRulesFoul } from "../../../../../packages/motions/src/internal/kickboxing/kickboxing-rules/foul";
import { rules as kickboxingRulesRules } from "../../../../../packages/motions/src/internal/kickboxing/kickboxing-rules/rules";
import { corner as knockdownCountCorner } from "../../../../../packages/motions/src/internal/kickboxing/knockdown-count/corner";
import { number as knockdownCountNumber } from "../../../../../packages/motions/src/internal/kickboxing/knockdown-count/number";
import { TEN as KNOCKDOWN_COUNT_TEN } from "../../../../../packages/motions/src/internal/kickboxing/knockdown-count/TEN";

/**
 * The kickboxing ring and its rules (GLORY Official Rules V2.2).
 *
 * Scenarios:
 *
 * 1. `KickboxingRing` reads the placed ring's canvas at (10, 1, 0), its 6 m size
 *    and its 90 degree heading, and refuses ropes 6 m apart one way and 6.4 m
 *    the other.
 * 2. On a 6 m ring at (1, 0.5, 2) turned 90 degrees, the blue corner 0.5 m inside
 *    the ropes goes from the ring's `(+2.5, +2.5)` to world `(+2.5, -2.5)` from
 *    the centre.
 * 3. On a 6 m ring at the origin: a point 5 m out along +X clamps to 2.5 m with a
 *    0.5 m margin, at the floor's height; turned 45 degrees, a point 3.5 m
 *    along +X lies inside, one 4.5 m out does not.
 * 4. A punch to the jaw is legal and to the nape a foul (§5.07 A.2); a push kick
 *    at the thigh is a foul and a round kick legal (A.4).
 * 5. A knee touching another strike breaks the single clinch knee (A.11), alone it
 *    keeps it; a punch at the downed `b` before `b`'s next action breaks the
 *    downed rule, one after it does not.
 * 6. A fighter fallen near neutral A sends the other to neutral B (5.05.B.2), and
 *    the ten-count started at 3 s says ten at 13 s (5.05.B).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines virtual ring placement, corner and boundary queries, scripted rule verdicts and reset cues.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a transformed ring and malformed ropes, evaluates corners in two orientations and submits declared motion and reset cases to the rule helpers.
 * @evidence contracts/development/testing.md#independent-expectations A quarter turn maps the corner's (2.5, 2.5) offset to world (2.5, −2.5). Fixed scenario labels and a 3–13 s count independently fix verdict and restart timing.
 */
export function test_motions_sport_kickboxing(): void {
  // 1. The placed ring.
  const read: IAutoMovieMotionHumanKickboxingRing.IRing = kickboxingRingOf(
    ring(3),
  );
  TestValidator.predicate(
    "the placed ring",
    vclose(read.centre, { x: 10, y: 1, z: 0 }, 1e-12) &&
      nclose(read.size, 6, 1e-12) &&
      nclose(read.yaw, 90, 1e-9) &&
      throwsError(() => kickboxingRingOf(ring(3.4))),
  );

  // 2. A corner.
  const corner = kickboxingRingPrepareCorner(
    { centre: { x: 1, y: 0.5, z: 2 }, size: 6, yaw: 90 },
    0.5,
  );
  TestValidator.predicate(
    "the turned corner inside the ropes",
    vclose(corner("blue"), { x: 3.5, y: 0.5, z: -0.5 }, 1e-12),
  );

  // 3. Inside the ropes.
  const square: IAutoMovieMotionHumanKickboxingRing.IRing = {
    centre: { x: 0, y: 0.4, z: 0 },
    size: 6,
    yaw: 0,
  };
  const clamp = kickboxingRingPrepareClamp(square, 0.5);
  const inside = kickboxingRingPrepareInside({ ...square, yaw: 45 });
  TestValidator.predicate(
    "clamped and inside",
    vclose(
      clamp({ x: 5, y: 0, z: 1 }),
      { x: 2.5, y: 0.4, z: 1 },
      1e-12,
    ) &&
      inside({ x: 3.5, y: 0, z: 0 }) &&
      !inside({ x: 4.5, y: 0, z: 0 }),
  );

  // 4. Fouls.
  function at(region: AutoMovieHumanoidRegion): { at: IAutoMovieMotionTarget } {
    return {
      at: { kind: "person", subject: "b", region },
    };
  }
  TestValidator.equals(
    "legal and foul targets",
    [
      kickboxingRulesFoul("punch", at("jawLeft")),
      kickboxingRulesFoul("punch", at("nape")),
      kickboxingRulesFoul("kick", {
        ...at("thighOuterLeft"),
        technique: "push",
      }),
      kickboxingRulesFoul("kick", {
        ...at("thighOuterLeft"),
        technique: "round",
      }),
    ],
    [
      null,
      "a strike at the nape is a foul",
      "a linear kick at the thighOuterLeft is a foul",
      null,
    ],
  );

  // 5. The schedule rules.
  function rule(id: string): IAutoMovieCheckLegality.IRule {
    return kickboxingRulesRules.find(
      (r: IAutoMovieCheckLegality.IRule): boolean => r.id === id,
    )!;
  }
  const knee: IAutoMovieScheduleEntry = entry(1, "a", "knee", 1, 2);
  const clinch: IAutoMovieSchedule = {
    end: 4,
    entries: [entry(0, "a", "punch", 0, 1), knee],
  };
  const early: IAutoMovieScheduleEntry = entry(
    2,
    "a",
    "punch",
    2,
    3,
    at("jawLeft"),
  );
  const late: IAutoMovieScheduleEntry = entry(
    3,
    "a",
    "punch",
    5,
    6,
    at("jawLeft"),
  );
  const fight: IAutoMovieSchedule = {
    end: 6,
    entries: [
      entry(0, "b", "knockdown", 1, 2),
      entry(1, "b", "stand", 4, 5),
      early,
      late,
    ],
  };
  TestValidator.equals(
    "a single knee, and no strike while down",
    [
      rule("single-clinch-knee").check(knee, clinch),
      rule("single-clinch-knee").check(knee, { end: 4, entries: [knee] }),
      rule("no-attack-on-a-downed-opponent").check(early, fight),
      rule("no-attack-on-a-downed-opponent").check(late, fight),
    ],
    [
      "knee 1 is not a single clinch knee",
      null,
      "entry 2 strikes b, who is down since 1.00 s",
      null,
    ],
  );

  // 6. The knockdown count.
  TestValidator.predicate(
    "the farther neutral corner and the ten",
    vclose(
      knockdownCountCorner(
        { centre: { x: 0, y: 0, z: 0 }, size: 6, yaw: 0 },
        { x: 2, y: 0, z: -2 },
        0.5,
      ),
      { x: -2.5, y: 0, z: 2.5 },
      1e-12,
    ) && knockdownCountNumber(3, KNOCKDOWN_COUNT_TEN) === 13,
  );
}

/** A contact point of a ring prop, in its own frame. */
function point(id: string, at: IAutoMovieVector3): IAutoMovieAffordance {
  return {
    id,
    kind: "surface",
    frame: {
      translation: at,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}

/**
 * A 6 m ring prop as `AutoMovieArchetypeRing.create` declares it, placed at
 * (10, 0, 0) and turned 90 degrees: its canvas at 1 m, its top ropes `east`
 * metres out east and 3 m out on the other sides, its posts' tops at the
 * corners.
 */
function ring(east: number): IAutoMovieMotionHumanProp {
  return {
    subject: "ring",
    frame: {
      position: { x: 10, y: 0, z: 0 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
    points: {},
    affordances: [
      point("canvas", { x: 0, y: 1, z: 0 }),
      point("northRope", { x: 0, y: 2, z: 3 }),
      point("southRope", { x: 0, y: 2, z: -3 }),
      point("eastRope", { x: east, y: 2, z: 0 }),
      point("westRope", { x: -3, y: 2, z: 0 }),
      point("corner1", { x: 3, y: 2.2, z: 3 }),
      point("corner2", { x: -3, y: 2.2, z: 3 }),
      point("corner3", { x: -3, y: 2.2, z: -3 }),
      point("corner4", { x: 3, y: 2.2, z: -3 }),
    ],
  };
}

/** A schedule entry of one action. */
function entry(
  index: number,
  subject: string,
  capability: string,
  start: number,
  end: number,
  params?: object,
): IAutoMovieScheduleEntry {
  return {
    index,
    subject,
    start,
    end,
    intent: {
      subject,
      capability,
      ...(params === undefined ? {} : { parameters: { params } }),
    },
  };
}
