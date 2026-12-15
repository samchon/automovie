import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { prepareReader } from "./prepareReader";

test("binds each leader bone demand once and samples it in any order without preparing again", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const demands: Map<string, number> = new Map();
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    poseResolution: {
      ...original.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]) {
        const key: string = requested.join(",");
        demands.set(key, (demands.get(key) ?? 0) + 1);
        return original.poseResolution.prepareBones(requested);
      },
    },
  };
  const context = motionActionContext(body, {}, { offset: 2 });
  // An empty leader part holds the entry posture throughout its second.
  const reader = prepareReader(context, preparedMotion.part(), 1);
  const hands: readonly AutoMovieHumanoidBone[] = ["leftHand", "head"];
  demands.clear();
  const bones = reader.prepareBones(hands);
  const observed = reader.prepareObservedBones(hands);
  assert.equal(demands.get(hands.join(",")), 2);
  const prepared: number = [...demands.values()].reduce((a, b) => a + b, 0);
  const left: number = AutoMovieCoreBoneIndex.leftHand;
  const entry: IAutoMovieResolvedBones = original.poseResolution.resolveMap(context.entry.pose);
  const films: readonly number[] = [2, 2.5, 3, 2.25, 2, 3, 2.75, 2.5];
  const read = films.map((film: number): IAutoMovieResolvedBones => bones(film));
  for (const film of [...films].reverse()) {
    const sampled = observed(film);
    assert.ok(sampled.success);
    assert.ok(
      AutoMovieCoreVector3.distance(
        sampled.value[left]!.worldPosition,
        read[films.indexOf(film)]![left]!.worldPosition,
      ) < 1e-12,
    );
  }
  for (const frame of read)
    assert.ok(
      AutoMovieCoreVector3.distance(frame[left]!.worldPosition, entry[left]!.worldPosition) < 1e-6,
    );
  // Sampling, forward, reversed and repeated, binds no demand of any kind.
  assert.equal([...demands.values()].reduce((a, b) => a + b, 0), prepared);
});
