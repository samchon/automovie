import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { readHumanBone } from "../../../../../packages/motions/src/internal/body-kinematics/readHumanBone";
import type { IHumanFixture } from "../../internal/fixtures/IHumanFixture";
import { humanFixture } from "../../internal/fixtures/humanFixture";

/**
 * Check direct lookup of a human bone by its index key.
 *
 * Scenarios:
 *
 * 1. Look up the stored hips and left hand and receive their indexed objects.
 * 2. Read a bone absent from the fixture's index and receive `undefined`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify identity-preserving lookup and absence.
 * @evidence contracts/development/testing.md#behavioral-verification The lookup uses a sparse array of actual fixture rig records.
 * @evidence contracts/development/testing.md#independent-expectations Expected object references come directly from the stored rig records placed at their canonical indices.
 */
export async function test_motions_body_read_human_bone(): Promise<void> {
  const stored: IHumanFixture = await humanFixture("m-average");
  function record(name: AutoMovieHumanoidBone): IAutoMovieBone {
    return stored.skeleton.bones.find(
      (bone: IAutoMovieBone): boolean => bone.bone === name,
    )!;
  }
  const hips: IAutoMovieBone = record("hips");
  const hand: IAutoMovieBone = record("leftHand");
  const bones: (IAutoMovieBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.hips] = hips;
  bones[AutoMovieEngineBoneIndex.leftHand] = hand;
  const body = { bones };
  TestValidator.predicate("the hips", readHumanBone(body, "hips") === hips);
  TestValidator.predicate(
    "the left hand",
    readHumanBone(body, "leftHand") === hand,
  );
  TestValidator.equals(
    "a bone left out",
    readHumanBone(body, "rightHand"),
    undefined,
  );
}
