import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";
import { prepareHumanReachPartnerTrials } from "./prepareHumanReachPartnerTrials";

test("shares partner stations across arm trials and streams the intervening probes", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  let reads: number = 0;
  let shift: number = 0;
  const source: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    partners: [{
      subject: "b",
      body,
      plan: {
        end: 3,
        events: [],
        contacts: [],
        posture(t: number): IAutoMovieMotionHumanPosture {
          ++reads;
          return { ...standing, root: { ...standing.root, x: standing.root.x + t + shift } };
        },
      },
    }],
  });
  const warning: IAutoMovieMotionError = refuseHumanMotion({
    kind: "reach",
    axis: "region",
    value: "shoulderLeft",
    reason: "Partner reported a placement notice.",
    fix: "Inspect the placement.",
  }).errors[0]!;
  let lookups: number = 0;
  let bindings: number = 0;
  let notices: number = 0;
  const context: IAutoMovieMotionHumanActionContext = {
    ...source,
    notice(finding: IAutoMovieMotionError): void {
      assert.equal(finding, warning);
      ++notices;
    },
    // The performance creates a new reader on every performer lookup.
    performer(subject: string): IAutoMovieMotionHumanPerformerReader {
      ++lookups;
      const reader: IAutoMovieMotionHumanPerformerReader = source.performer(subject);
      const notice: IAutoMovieMotionHumanActionContext["notice"] = this.notice;
      return {
        ...reader,
        prepareBones(requested?: readonly AutoMovieHumanoidBone[]): ReturnType<typeof reader.prepareBones> {
          ++bindings;
          const read: ReturnType<typeof reader.prepareBones> = reader.prepareBones(requested);
          return (time: number): IAutoMovieResolvedBones => {
            notice?.(warning);
            return read(time);
          };
        },
      };
    },
  };
  const site: IAutoMovieMotionTargetPerson = {
    kind: "person", subject: "b", region: "shoulderLeft",
  };
  const trials: ReturnType<typeof prepareHumanReachPartnerTrials> =
    prepareHumanReachPartnerTrials(context, site);
  const first: IHumanReachPartnerClearance = trials(context, context.performer("b"), site);
  const start: ReturnType<typeof first.at> = first.at(0);
  const end: ReturnType<typeof first.at> = first.at(0.02);
  assert.equal(first.at(0.02), end);
  assert.equal(first.at(0), start);
  assert.equal(reads, 2);
  const second: IHumanReachPartnerClearance = trials(context, context.performer("b"), site);
  assert.equal(second.at(0.02), end);
  assert.equal(second.at(0), start);
  assert.equal(lookups, 2);
  assert.equal(bindings, 2);
  assert.equal(reads, 4);
  assert.equal(notices, 4);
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
    assert.equal(reads, 4 + 3 * (index + 1));
    assert.equal(notices, reads);
  }
  const later: IHumanReachPartnerClearance =
    trials({ ...context, offset: 1 }, context.performer("b"), site);
  // A one-second offset translates every segment by one metre. Allow
  // roundoff from composing the same local transform in world space.
  assert.ok(nclose(later.at(0).clear[0]!.pose.position.x - start.clear[0]!.pose.position.x, 1, 1e-12));
  assert.notEqual(trials(context, context.performer("b"), { ...site, region: "shoulderRight" }).at(0), start);
  let otherNotices: number = 0;
  const other: IAutoMovieMotionHumanActionContext = {
    ...context,
    notice(): void { ++otherNotices; },
  };
  assert.notEqual(trials(other, other.performer("b"), site).at(0), start);
  assert.equal(otherNotices, 1);
  const live: IAutoMovieMotionHumanPerformerReader = context.performer("b");
  assert.equal(trials(context, live, site).at(0), start);
  shift = 0.25;
  const moved: ReturnType<typeof first.at> = trials(context, live, site).at(0);
  assert.notEqual(moved, start);
  assert.ok(nclose(moved.clear[0]!.pose.position.x - start.clear[0]!.pose.position.x, shift, 1e-12));
  assert.equal(reads, 15);
  assert.equal(notices, 14);
});
