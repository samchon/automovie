import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";

useStageCompiler();

const GROUND_TOP = onPart("ground", "top");

const TOES = ["leftToePads", "rightToePads"];
const PALMS = ["leftPalm", "rightPalm"];
const END_SITES: Readonly<Record<AutoMovieMotionFloor.Onto, readonly string[]>> = {
  seat: ["seat", "leftHeel", "rightHeel", ...TOES],
  back: ["seat", "lowerBack", "upperBack", "headBack", "leftHeel", "rightHeel", ...TOES],
  front: ["abdomen", "sternum", ...TOES],
  hands: [...PALMS, ...TOES],
  fours: [...PALMS, "leftKnee", "rightKnee", ...TOES],
};
const TRANSFERS: Readonly<Record<AutoMovieMotionFloor.Onto, readonly string[]>> = {
  seat: ["crouches", "props"],
  back: ["crouches", "props", "seated", "rolls"],
  front: ["folds", "steps", "stepped", "follows", "plank"],
  hands: ["folds", "steps", "stepped", "follows"],
  fours: ["folds", "tips", "steps", "stepped", "follows"],
};

const LAST_BEAT: Readonly<Record<AutoMovieMotionFloor.Onto, string>> = {
  seat: "seated", back: "supine", front: "prone", hands: "plank", fours: "fours",
};

describe("Going down to the floor and rising back up", (): void => {
  test.each(["down", "up"] as const)("interrupting the %s transfer while the hips travel preserves its clock", (phase) => {
    const bodies = [GROUND, placeAthlete("a", "f-average", "floor", "flat")];
    const common = { body: "a", side: "right", ground: GROUND_TOP, form: AutoMovieMotionFloor.FORM, still: 0.3 } as const;
    const stop = { type: "instant", id: "cut" } as const;
    const begin = { type: "instant", id: "up/begin" } as const;
    const sequence = (cut: boolean) => [
      AutoMovieMotionFloor.down({
        ...common, id: "down", from: STAGE_START, onto: "seat",
        ...(phase === "up" ? { until: begin } : cut ? { until: stop } : {}),
      }),
      ...(phase === "down" ? [] : [AutoMovieMotionFloor.up({
        ...common, id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, off: "seat",
        ...(cut ? { until: stop } : {}),
      })]),
    ];
    const whole = playActs({ bodies, statements: sequence(false) });
    const start = whole.second(phase === "down" ? "down/still" : "up/crouches");
    const end = whole.second(phase === "down" ? "down/crouches" : "up/stands");
    assert.ok(start < end);
    const second = (start + end) / 2;
    const interrupted = assertCutParity.replayCut(() => playActs({
      bodies, statements: [...sequence(true), { type: "instant", id: "cut", at: { type: "second", second } }],
    }));
    assertCutParity.movingAct(whole, interrupted, phase, "a", "seat", phase === "down" ? "crouches" : "stands");
  });

  test.each(["seat", "back", "front", "hands", "fours"] as const)("a person goes down onto %s and rises to the height of its stand", (onto): void => {
    const body = placeAthlete("a", "f-average", "floor", onto === "back" ? "rounded" : "flat");
    const side = onto === "fours" || onto === "hands" ? "left" : "right";
    const played = playActs({
      bodies: [GROUND, body],
      statements: [
        AutoMovieMotionFloor.down({ id: "down", from: STAGE_START, until: { type: "instant", id: "up/begin" }, body: "a", onto, side, ground: GROUND_TOP, form: AutoMovieMotionFloor.FORM, still: 0.3 }),
        AutoMovieMotionFloor.up({ id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, body: "a", off: onto, side, ground: GROUND_TOP, form: AutoMovieMotionFloor.FORM, still: 0.3 }),
      ],
    }, (result) => JSON.stringify({ onto, supports: groundHeights(result, onto) }));
    const downEnd: number = played.second("down/end");
    assertNear(played.second("up/begin"), downEnd, "up starts at the end of down");
    const upEnd: number = played.second("up/end");
    assertNear(played.second(`down/${LAST_BEAT[onto]}`), downEnd, `${onto} down ends at last beat`);
    assert.ok(played.second("down/still") < downEnd && downEnd < played.second("up/stands"), `${onto} beat order`);
    assertNear(played.second("up/stands"), upEnd, `${onto} up ends standing`);
    const atRise = played.reader.read({ second: played.second("up/begin"), side: "right" });
    const bearing = Array.from(atRise.relations, (index) => {
      const { statement, b } = played.motion.relations[index]!;
      assert.equal(statement.path[0], "up", "the rising act takes over every contact");
      assert.equal(b.type, "fixed");
      const rider = played.motion.bodies[b.body]!;
      assert.equal(rider.id, "a");
      return rider.rig.rig.sites?.[b.site]?.id;
    });
    assert.deepEqual(bearing.sort(), [...END_SITES[onto]].sort(), onto + " at the handover");
    const restY: number = played.frame("a", null, 0).position.y;
    assert.ok(played.frame("a", null, downEnd).position.y < restY - 0.15, `${onto} lowers hips`);
    assertNear(played.frame("a", null, upEnd).position.y, restY, `${onto} returns hips to standing height`, 0.04);
    assertNear(distanceOf(played.frame("a", null, downEnd, "left").position, played.frame("a", null, downEnd).position), 0, `${onto} goes on where it came down`, 0.01);
    const beats = [
      "down/still", ...TRANSFERS[onto].map((beat) => `down/${beat}`),
      "down/end", `up/${LAST_BEAT[onto]}`,
      ...TRANSFERS[onto].map((beat) => `up/${beat}`).reverse(),
    ];
    let previous = played.second("down/begin");
    for (const beat of [...beats, "up/stands"]) {
      const second = played.second(beat);
      assert.ok(second > previous, `${onto} ${beat} at ${second} must follow ${previous}`);
      previous = second;
    }
    assertActJoins(played, "a", [null, ...new Set([...PALMS, ...END_SITES[onto]])], beats);
    for (const { beat, side, heights } of groundHeights(played, onto)) {
      assert.ok(heights, `missing body or instant at ${beat} from the ${side}`);
      for (const { site, y } of heights)
        assertNear(y, 0, `${site} bears on the ground at ${beat} from the ${side}`, 0.001);
    }
  });

  test.each([["down", "stands"], ["up", "seated"]] as const)("a time for a beat that the way %s does not set is told: %s", (way, beat): void => {
    const common = { id: way, from: STAGE_START, body: "a", side: "right", ground: GROUND_TOP, form: AutoMovieMotionFloor.FORM, still: 0.3, seconds: { [beat]: 0.9 } } as const;
    const result = compileActs({
      bodies: [GROUND, placeAthlete("a", "f-average", "floor", "flat")],
      statements: [way === "down"
        ? AutoMovieMotionFloor.down({ ...common, onto: "seat" })
        : AutoMovieMotionFloor.up({ ...common, off: "seat", stood: STAGE_START })],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ path, reason }) => (path + reason).includes(`seconds/${beat}`)), JSON.stringify(result.errors));
  });

  test.each([-0.54, -0.57])("a person takes its own seconds to sit down on the floor and to stand up with the seat at %s legs", (seat): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const form = { ...AutoMovieMotionFloor.FORM, seat };
    const played = playActs({
      bodies: [GROUND, body],
      statements: [
        AutoMovieMotionFloor.down({ id: "down", from: STAGE_START, until: { type: "instant", id: "up/begin" }, body: "a", onto: "seat", side: "right", ground: GROUND_TOP, form, still: 0.3, seconds: { seated: 0.9 } }),
        AutoMovieMotionFloor.up({ id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, body: "a", off: "seat", side: "right", ground: GROUND_TOP, form, still: 0.3, seconds: { stands: 0.9 } }),
      ],
    });
    const seated = played.second("down/seated");
    const leg = Math.sqrt(0.09 * 0.09 + 0.9 * 0.9 + 0.03 * 0.03) * 1629.4 / 1695;
    for (const side of ["left", "right"] as const) {
      const hips = played.frame("a", null, seated, side).position;
      assertNear(hips.z - played.frame("a", null, 0).position.z, seat * leg, `seat displacement from the ${side}`, 0.043 * leg);
      assertNear(played.frame("a", "seat", seated, side).position.y, 0, "seat on the ground", 0.001);
    }
    assert.ok(played.second("down/seated") > played.second("down/still") + 0.8, "down custom seconds applied");
    assert.ok(played.second("up/stands") > played.second("down/end") + 1.1, "up custom seconds applied");
    assertNear(played.second("down/seated") - played.second("down/props"), 0.9, "time from the palms to the seat");
    assertNear(played.second("up/stands") - played.second("up/crouches"), 0.9, "time from the crouch to standing");
    assertActJoins(played, "a", [null, "seat", ...PALMS, ...TOES],
      ["down/still", "down/crouches", "down/props", "down/end", "up/seated", "up/props", "up/crouches"]);
  });
});

/** Compare the actual bearers on each side of the change, even in a rejected play. */
function groundHeights(played: Required<IPlayedActs>, onto: AutoMovieMotionFloor.Onto) {
  const index = played.motion.bodies.findIndex(({ id }) => id === "a");
  const at = (beat: string, side: "left" | "right", sites: readonly string[]) => {
    const second = played.motion.instants.find(({ statement }) => statement.path.join("/") === beat)?.second;
    if (second === undefined || second === null) return { beat, side, heights: null };
    const sample = played.reader.read({ second, side });
    if (sample.bodies[index]?.type !== "present") return { beat, second, side, heights: null };
    const frame = played.pose("a", sample);
    return { beat, second, side, heights: sites.map((site) => ({ site, y: frame(site).position.y })) };
  };
  const rows = [];
  if (onto === "fours") {
    rows.push(at("down/still", "right", TOES));
    rows.push(at("down/folds", "right", [...PALMS, ...TOES]));
    rows.push(at("down/tips", "left", [...PALMS, ...TOES]));
  }
  if (onto === "back") rows.push(at("down/rolls", "right", ["seat", "lowerBack"]));
  rows.push(at("down/end", "left", END_SITES[onto]), at("up/begin", "right", END_SITES[onto]));
  if (onto === "back") rows.push(at("up/rolls", "left", ["seat", "lowerBack"]));
  return rows;
}
