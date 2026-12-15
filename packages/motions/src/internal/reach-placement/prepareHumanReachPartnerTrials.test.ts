import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";
import { prepareHumanReachPartnerTrials } from "./prepareHumanReachPartnerTrials";

test("shares partner stations across arm trials and streams the intervening probes", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  let reads: number = 0;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    partners: [{
      subject: "b",
      body,
      plan: {
        end: 3,
        events: [],
        contacts: [],
        posture(t: number): IAutoMovieMotionHumanPosture {
          ++reads;
          return { ...standing, root: { ...standing.root, x: standing.root.x + t } };
        },
      },
    }],
  });
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer("b");
  const trials: ReturnType<typeof prepareHumanReachPartnerTrials> =
    prepareHumanReachPartnerTrials(context, "shoulderLeft");
  const first: IHumanReachPartnerClearance = trials(context, partner, "shoulderLeft");
  const start: ReturnType<typeof first.at> = first.at(0);
  const end: ReturnType<typeof first.at> = first.at(0.02);
  const second: IHumanReachPartnerClearance = trials(context, partner, "shoulderLeft");
  assert.equal(second.at(0.02), end);
  assert.equal(second.at(0), start);
  assert.equal(reads, 2);
  const span: IAutoMovieMotionHumanArmPlanned.ISpan =
    { start: 0, ready: 0.02, relax: 0.02, end: 0.02 };
  let own: number = 0;
  for (const [index, trial] of [first, second].entries()) {
    const admit: ReturnType<typeof trial.admission> = trial.admission("right");
    const result: ReturnType<typeof admit> = admit(span, (): ReturnType<Parameters<typeof admit>[1]> => {
      ++own;
      return {
        success: true,
        value: index === 0
          ? standing
          : { ...standing, root: { ...standing.root, x: standing.root.x + 5 } },
      };
    });
    assert.ok(result.success);
    // Identical bodies overlap at entry. Five metres separates all probes.
    if (index === 0) assert.ok(result.value.length > 0);
    else assert.equal(result.value.length, 0);
    assert.equal(own, 5 * (index + 1));
    assert.equal(reads, 2 + 3 * (index + 1));
  }
  const later: IHumanReachPartnerClearance =
    trials({ ...context, offset: 1 }, partner, "shoulderLeft");
  // A one-second offset translates every segment by one metre. Allow
  // roundoff from composing the same local transform in world space.
  assert.ok(nclose(later.at(0).clear[0]!.pose.position.x - start.clear[0]!.pose.position.x, 1, 1e-12));
  assert.notEqual(trials(context, partner, "shoulderRight").at(0), start);
  assert.notEqual(trials(context, { ...partner }, "shoulderLeft").at(0), start);
  assert.equal(reads, 11);
});
