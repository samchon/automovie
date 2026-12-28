import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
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

const LAST_BEAT: Readonly<Record<AutoMovieMotionFloor.Onto, string>> = {
  seat: "seated", back: "supine", front: "prone", hands: "plank", fours: "fours",
};

describe("Going down to the floor and rising back up", (): void => {
  test.each(["seat", "back", "front", "hands", "fours"] as const)("a person goes down onto %s and rises to the height of its stand", (onto): void => {
    const body = placeAthlete("a", "f-average", "floor", onto === "back" ? "rounded" : "flat");
    const side = onto === "fours" || onto === "hands" ? "left" : "right";
    const played = playActs({
      bodies: [GROUND, body],
      statements: [
        AutoMovieMotionFloor.down({ id: "down", from: STAGE_START, until: { type: "instant", id: "up/begin" }, body: "a", onto, side, ground: GROUND_TOP, still: 0.3 }),
        AutoMovieMotionFloor.up({ id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, body: "a", off: onto, side, ground: GROUND_TOP, still: 0.3 }),
      ],
    }, (result) => JSON.stringify({ onto, supports: groundHeights(result, onto) }));
    const downEnd: number = played.second("down/end");
    assertNear(played.second("up/begin"), downEnd, "up starts at the end of down");
    const upEnd: number = played.second("up/end");
    assertNear(played.second(`down/${LAST_BEAT[onto]}`), downEnd, `${onto} down ends at last beat`);
    assert.ok(played.second("down/still") < downEnd && downEnd < played.second("up/stands"), `${onto} beat order`);
    assertNear(played.second("up/stands"), upEnd, `${onto} up ends standing`);
    const restY: number = played.frame("a", null, 0).position.y;
    assert.ok(played.frame("a", null, downEnd).position.y < restY - 0.15, `${onto} lowers hips`);
    assertNear(played.frame("a", null, upEnd).position.y, restY, `${onto} returns hips to standing height`, 0.04);
    assertNear(distanceOf(played.frame("a", null, downEnd, "left").position, played.frame("a", null, downEnd).position), 0, `${onto} goes on where it came down`, 0.01);
    for (const { beat, side, heights } of groundHeights(played, onto)) {
      assert.ok(heights, `missing body or instant at ${beat} from the ${side}`);
      for (const { site, y } of heights)
        assertNear(y, 0, `${site} bears on the ground at ${beat} from the ${side}`, 0.001);
    }
  });

  test("a person takes its own seconds to sit down on the floor and to stand up", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const played = playActs({
      bodies: [GROUND, body],
      statements: [
        AutoMovieMotionFloor.down({ id: "down", from: STAGE_START, until: { type: "instant", id: "up/begin" }, body: "a", onto: "seat", ground: GROUND_TOP, still: 0.3, seconds: { seated: 0.9 } }),
        AutoMovieMotionFloor.up({ id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, body: "a", off: "seat", ground: GROUND_TOP, still: 0.3, seconds: { stands: 0.9 } }),
      ],
    });
    assert.ok(played.second("down/seated") > played.second("down/still") + 0.8, "down custom seconds applied");
    assert.ok(played.second("up/stands") > played.second("down/end") + 1.1, "up custom seconds applied");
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
