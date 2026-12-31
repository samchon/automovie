import assert from "node:assert/strict";

import { ORIGIN } from "../../statement/ORIGIN";
import { at } from "../../statement/at";
import { onPart } from "../../statement/onPart";
import type { IPlayedActs } from "./IPlayedActs";
import { armBase } from "./armBase";
import { assertNear } from "./assertNear";
import { assertRootBearing } from "./assertRootBearing";
import { placeReacher } from "./placeReacher";
import { worldAt } from "./worldAt";

/** A throwing or striking arm and a separate member that rises and turns at delivery. */
export function deliveryStand(act: string, moment: string) {
  const base = armBase(act, "arm", "solid");
  const spread = { distance: 0.001, angle: 0.5 };
  const world = worldAt(ORIGIN);
  const when = at(moment);
  return {
    bodies: [
      base.mount(placeReacher({ id: "arm", length: 0.5, at: ORIGIN })), base.floor,
      placeReacher({ id: "member", length: 0.4, at: { x: -2, y: 0, z: 0 } }),
    ],
    stance: {
      bearings: [base.bearing], balanced: base.balanced,
      root: { frame: onPart("arm"), in: world, place: ORIGIN, spread },
      named: [{ frame: onPart("member", "tip"), in: world, place: { y: 0.8 }, spread }],
      free: [{
        type: "goal", id: "aside", when: { type: "moment", at: when },
        aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "member", of: "turn" } }, within: { least: 20, most: 20 }, tolerance: 0.5 },
      }],
    } as const,
    check(played: IPlayedActs): void {
      assertRootBearing(played, act, "arm", 0);
      base.check(played);
      const second = played.second(moment);
      assertNear(played.frame("member", "tip", second).position.y, 0.8, "named height");
      assertNear(played.value("member", "turn", second), 20, "free turn", 0.5);
      for (const id of ["root", "named0", "aside"]) {
        const path = act + "/way/" + id;
        const goal = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
        assert.ok(goal && goal.answers.length > 0, path);
        for (const { interval, outcome } of goal.answers) {
          assert.equal(outcome.type, "met", path);
          assertNear(interval.start, second, path + " begins", 1e-6);
          assertNear(interval.end, second, path + " ends", 1e-6);
        }
      }
    },
  };
}
