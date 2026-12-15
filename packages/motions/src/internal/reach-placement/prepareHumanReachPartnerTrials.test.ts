import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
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

import { reflected } from "../arm-trajectory/human-arm-mirror/reflected";
import type { IHumanArmObstacle } from "../arm-trajectory/kinematics/IHumanArmObstacle";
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
  const warnings: Map<string, IAutoMovieMotionError> = new Map();
  function warning(binding: number, time: number): IAutoMovieMotionError {
    const key: string = `${binding}@${time}`;
    const known: IAutoMovieMotionError | undefined = warnings.get(key);
    if (known !== undefined) return known;
    const finding: IAutoMovieMotionError = refuseHumanMotion({
      kind: "reach",
      axis: "region",
      value: "shoulderLeft",
      reason: `Partner reported a placement notice at ${key}.`,
      fix: "Inspect the placement.",
    }).errors[0]!;
    warnings.set(key, finding);
    return finding;
  }
  let lookups: number = 0;
  let bindings: number = 0;
  const notices: IAutoMovieMotionError[] = [];
  const release: (() => void)[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...source,
    notice(finding: IAutoMovieMotionError): void {
      notices.push(finding);
    },
    // The performance creates a new reader on every performer lookup.
    performer(subject: string): IAutoMovieMotionHumanPerformerReader {
      ++lookups;
      const reader: IAutoMovieMotionHumanPerformerReader = source.performer(subject);
      const notice: IAutoMovieMotionHumanActionContext["notice"] = this.notice;
      return {
        ...reader,
        prepareBones(requested?: readonly AutoMovieHumanoidBone[]): ReturnType<typeof reader.prepareBones> {
          const binding: number = ++bindings;
          const read: ReturnType<typeof reader.prepareBones> = reader.prepareBones(requested);
          return (time: number): IAutoMovieResolvedBones => {
            notice?.(warning(binding, time));
            const bones: IAutoMovieResolvedBones = read(time);
            if (binding > 2 || (time !== 0 && time !== 0.02)) return bones;
            // The performer lends the station only during planning. Admission
            // must use its placed profile even if a later read recycled it.
            const loan: { proxy: IAutoMovieResolvedBones; revoke: () => void } =
              Proxy.revocable(bones, {});
            release.push(loan.revoke);
            return loan.proxy;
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
  assert.equal(notices.length, 4);
  assert.equal(notices[0], warning(1, 0));
  assert.equal(notices[1], warning(1, 0.02));
  assert.equal(notices[2], warning(2, 0.02));
  assert.equal(notices[3], warning(2, 0));
  assert.equal(release.length, 4);
  for (const revoke of release) revoke();
  const span: IAutoMovieMotionHumanArmPlanned.ISpan =
    { start: 0, ready: 0.02, relax: 0.02, end: 0.02 };
  let own: number = 0;
  let unrelated: number = 0;
  const observed: IAutoMovieMotionHumanPosture = {
    ...standing,
    joints: {
      ...standing.joints,
      get leftUpperLeg(): NonNullable<typeof standing.joints.leftUpperLeg> {
        ++unrelated;
        return standing.joints.leftUpperLeg ?? [0, 0, 0];
      },
    },
  };
  for (const [index, trial] of [first, second].entries()) {
    const admit: ReturnType<typeof trial.admission> = trial.admission("right");
    const result: ReturnType<typeof admit> = admit(span, (): ReturnType<Parameters<typeof admit>[1]> => {
      ++own;
      return {
        success: true,
        value: index === 0
          ? observed
          : { ...observed, root: { ...standing.root, x: standing.root.x + 5 } },
      };
    });
    assert.ok(result.success);
    // Identical bodies overlap at entry. Five metres separates all probes.
    if (index === 0) {
      assert.ok(result.value.length > 0);
      const hit: (typeof result.value)[number] = result.value[0]!;
      assert.ok(nclose(hit.time, 0, 0));
      const origin: IAutoMovieHumanLimbGoal = {
        ...start, point: { x: 0, y: 0, z: 0 }, bend: { x: 1, y: 0, z: 0 },
      };
      const refined: IAutoMovieHumanLimbGoal = trial.refine(origin, [hit]);
      const changed: IHumanArmObstacle[] = [...refined.clear!, ...refined.rests!].filter(
        (part: IHumanArmObstacle): boolean => part.uncompressed !== undefined,
      );
      assert.equal(changed.length, 1);
      assert.equal(changed[0]!.bone, hit.from === "performer" ? hit.pair.b : hit.pair.a);
      assert.equal(changed[0]!.uncompressed![0], hit.from === "performer" ? hit.pair.a : hit.pair.b);
      assert.deepEqual(reflected(reflected(changed[0]!)).uncompressed, changed[0]!.uncompressed);
      for (const part of [...start.clear, ...start.rests]) assert.equal(part.uncompressed, undefined);
    } else assert.equal(result.value.length, 0);
    assert.equal(own, 5 * (index + 1));
    assert.equal(reads, 4 + 3 * (index + 1));
    assert.equal(notices.length, reads);
    for (const [i, time] of [0.005, 0.01, 0.015].entries())
      assert.equal(notices[4 + 3 * index + i], warning(index + 1, time));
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
    notice(finding: IAutoMovieMotionError): void {
      assert.equal(finding, warning(5, 0));
      ++otherNotices;
    },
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
  assert.equal(notices.length, 14);
  assert.equal(notices[10], warning(3, 1));
  assert.equal(notices[11], warning(4, 0));
  assert.equal(notices[12], warning(6, 0));
  assert.equal(notices[13], warning(7, 0));
  assert.equal(unrelated, 0);
});
