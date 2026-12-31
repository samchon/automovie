import type { IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

/** Lean fighter rig: keeps Thumb and Index per hand (mapping Middle/Ring/Little onto Index) and omits unused channels. */
function fighter(who: Who): IAutoMovieStagingBody {
  const base = placeAthlete(who, "m-average", "guard");
  if (base.rig.type !== "rig") throw new Error("expected inline rig");
  const drop = (name: string): boolean => /(Middle|Ring|Little)/.test(name);
  return aside(who, {
    ...base,
    rig: {
      ...base.rig,
      channels: [],
      symmetries: [],
      links: base.rig.links.filter(({ id }) => !drop(id)),
      joints: (base.rig.joints ?? []).filter(({ child }) => !drop(child)),
      sites: (base.rig.sites ?? []).filter(({ id }) => !drop(id)),
    },
  });
}

const FIST_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  (["left", "right"] as const).flatMap((side) =>
    (["Middle", "Ring", "Little"] as const).flatMap((digit) =>
      (["Proximal", "Intermediate", "Distal"] as const).map((seg) => [`${side}${digit}${seg}`, `${side}Index${seg}`] as const),
    ),
  ),
);

const fighterBody = (who: Who): IAutoMovieMotionBody => ({ id: who, names: FIST_NAMES });

const BASE_STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};

const BASE_TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, lowers: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};

describe("Fight templates under a manner", (): void => {
  test("guard varies its stance beat durations under a manner while stepping into guard", (): void => {
    checkVaried({
      seconds: 1.6,
      props: [ground],
      body: fighter,
      cut: ["way/goes/loads", "way/goes/passes", "leftSole"],
      act: (who, { still, loads, passes, guard }, stop) => [AutoMovieMotionFight.guard({
        ...stop, id: actOf(who), from: STAGE_START, body: fighterBody(who), lead: "left", ground: onPart("ground", "top"),
        stance: { ...BASE_STANCE, still, loads, passes, guard },
      })],
      numbers: {
        still: span(0.3, "begin", "way/goes/still"),
        loads: span(0.3, "way/goes/still", "way/goes/loads"),
        passes: span(0.16, "way/goes/loads", "way/goes/passes"),
        guard: span(0.2, "way/goes/passes", "arrival"),
      },
      holds: (played, who) => {
        const arrival: number = secondOf(played, who, "arrival");
        assertActJoins(played, who, [null, "leftPalm", "rightPalm", "leftSole", "rightToePads"],
          ["way/goes/still", "way/goes/loads", "way/goes/passes", "arrival"].map((beat) => `${actOf(who)}/${beat}`));
        assertNear(played.frame(who, "leftSole", arrival, "left").position.y, 0, `${who} lead sole landed`);
        assertNear(played.frame(who, "rightToePads", arrival, "left").position.y, 0, `${who} rear ball on ground`);
        assertNear(played.value(who, "leftIndexProximal", arrival, "flexion"), 85, `${who} left fist closed`, 3.5);
        assertNear(played.value(who, "rightIndexProximal", arrival, "flexion"), 85, `${who} right fist closed`, 3.5);
      },
    });
  });

  test("strike varies its wind, drive and settle times under a manner while throwing a shadow jab", (): void => {
    checkVaried({
      seconds: 2.6,
      props: [ground],
      body: fighter,
      cut: ["turn", "contact", "leftPalm", 0.5, ["goes", "blow"]],
      act: (who, { winds, drives, settles }, stop) => [AutoMovieMotionFight.strike({
        ...stop, id: actOf(who), from: STAGE_START, body: fighterBody(who), lead: "left", ground: onPart("ground", "top"),
        stance: BASE_STANCE,
        blow: { ...AutoMovieMotionFight.BLOWS.jab, drives },
        timing: { ...BASE_TIMING, winds, settles },
        against: null, speed: null,
      })],
      numbers: {
        winds: span(0.35, "guard", "turn"),
        drives: span(0.24, "turn", "contact"),
        settles: span(0.45, "contact", "goes/settles"),
      },
      holds: (played, who) => {
        const guard: number = secondOf(played, who, "guard");
        const contact: number = secondOf(played, who, "contact");
        const end: number = secondOf(played, who, "end");
        for (const name of ["goes/guard", "blow/begin", "way/leftFist/arrival", "way/leftFist/end", "way/leftFist/way/raises0/end"])
          assert.equal(secondOf(played, who, name), guard, who + " " + name);
        const goal = actOf(who) + "/way/leftFist/way/raises0/way/arrives";
        const answer = played.report.statements.find(({ statement }) => statement.path.join("/") === goal);
        assert.ok(answer && answer.answers.length > 0, goal);
        for (const { outcome, interval } of answer.answers) {
          assert.equal(outcome.type, "met", goal);
          assert.equal(interval.start, guard, goal);
          assert.equal(interval.end, guard, goal);
        }
        assertActJoins(played, who, [null, "chest", "leftPalm", "leftSole", "rightToePads"],
          ["guard", "turn", "contact", "goes/settles"].map((beat) => `${actOf(who)}/${beat}`));
        assertNear(played.value(who, "leftLowerArm", contact, "flexion"), 16, "jab elbow", BASE_TIMING.elbowSpread);
        assertNear(played.frame(who, "leftSole", contact, "left").position.y, 0, `${who} lead sole on ground`);
        assertNear(played.frame(who, "rightToePads", contact, "left").position.y, 0, `${who} rear ball on ground`);
        const atGuard: number = played.frame(who, "leftPalm", guard, "left").position.z;
        const atContact: number = played.frame(who, "leftPalm", contact, "left").position.z;
        assertNear(atContact > atGuard + 0.15 ? 1 : 0, 1, `${who} jab extended forward (${atGuard.toFixed(3)} -> ${atContact.toFixed(3)})`);
        assertNear(played.frame(who, "leftSole", end, "left").position.y, 0, `${who} settled on ground`);
      },
    });
  });
});
