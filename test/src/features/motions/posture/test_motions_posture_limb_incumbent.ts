import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanLimbIncumbent } from "../../../../../packages/motions/src/posture/internal/HumanLimbIncumbent";
import { resolveHumanPostureSource } from "../../../../../packages/motions/src/posture/internal/resolveHumanPostureSource";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { throwsError } from "../../internal/throwsError";

/**
 * `HumanLimbIncumbent` holds a caller's limb seeds while its reads run: inside
 * `within` the scope's body reads its limbs' seeds, a held `null` and a limb
 * not held read as none, another body reads none; an inner scope shadows the
 * outer one and the outer is restored on return and on a throw; outside any
 * scope a body holds the seed its limb's last fit chose, and none before it
 * fitted. Whichever seed is held, a fit chooses the same.
 *
 * Two bodies are built whole (`humanFixtureBody`), each call a new record, so
 * the scope tells them apart by identity.
 *
 * Scenarios:
 *
 * 1. Inside a scope: the left arm's seed, the right arm's null as none, the left
 *    leg not held, another body none.
 * 2. An inner scope's seed inside, the outer's again after it returns and after it
 *    throws.
 * 3. Outside, none.
 * 4. Outside a scope a body reads the seed recorded last for its limb (a null
 *    record keeps it); a scope for the body shadows it; another body reads
 *    none.
 * 5. A reaching arm resolved after a nearby reach on the same body, which left
 *    its seed held, equals the same arm resolved on a fresh body joint for
 *    joint, to the bit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines body-identity seed scoping, null and missing seeds and restoration through nested calls and throws.
 * @evidence contracts/development/testing.md#behavioral-verification Runs two prepared body identities through an outer scope, callback scopes with replacement seed and a thrown error.
 * @evidence contracts/development/testing.md#independent-expectations Only the matching body and limb may read a supplied seed. Inner and outer cases have distinct seed values and the outside read is empty.
 */
export async function test_motions_posture_limb_incumbent(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const other: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seed: IAutoMovieSwivelSeed = { branch: 0, swivel: 10 };
  const inner: IAutoMovieSwivelSeed = { branch: 1, swivel: -20 };
  const outer: HumanLimbIncumbent.IScope = {
    body,
    seeds: { leftArm: seed, rightArm: null },
  };

  // 1. Inside a scope.
  TestValidator.predicate(
    "the scope's seeds",
    HumanLimbIncumbent.within(
      outer,
      (): boolean =>
        HumanLimbIncumbent(body, "leftArm") === seed &&
        HumanLimbIncumbent(body, "rightArm") === undefined &&
        HumanLimbIncumbent(body, "leftLeg") === undefined &&
        HumanLimbIncumbent(other, "leftArm") === undefined,
    ),
  );

  // 2. Nesting.
  TestValidator.predicate(
    "an inner scope shadows and is undone",
    HumanLimbIncumbent.within(outer, (): boolean => {
      const shadowed: boolean = HumanLimbIncumbent.within(
        { body, seeds: { leftArm: inner } },
        (): boolean => HumanLimbIncumbent(body, "leftArm") === inner,
      );
      const returned: boolean = HumanLimbIncumbent(body, "leftArm") === seed;
      const thrown: boolean = throwsError((): unknown =>
        HumanLimbIncumbent.within({ body, seeds: {} }, (): never => {
          throw new Error("read failed");
        }),
      );
      return (
        shadowed &&
        returned &&
        thrown &&
        HumanLimbIncumbent(body, "leftArm") === seed
      );
    }),
  );

  // 3. Outside.
  TestValidator.equals(
    "nothing held outside",
    HumanLimbIncumbent(body, "leftArm"),
    undefined,
  );

  // 4. A recorded seed.
  HumanLimbIncumbent.record(other, "rightArm", { branch: 1, swivel: 42 });
  HumanLimbIncumbent.record(other, "rightArm", null);
  TestValidator.equals(
    "the last chosen seed outside a scope",
    HumanLimbIncumbent(other, "rightArm"),
    { swivel: 42, branch: 1 },
  );
  TestValidator.predicate(
    "a scope shadows it, and another body holds none",
    HumanLimbIncumbent.within(
      { body: other, seeds: {} },
      (): boolean => HumanLimbIncumbent(other, "rightArm") === undefined,
    ) && HumanLimbIncumbent(body, "rightArm") === undefined,
  );

  // 5. The held seed never changes the answer.
  const warmed: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fresh: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function reaching(
    on: IAutoMovieMotionHumanBody,
    x: number,
  ): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: on.measure.hipHeight, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        rightArm: {
          point: { x, y: 1.1, z: 0.3 },
          bend: { x: 0, y: -1, z: 0 },
        },
      },
    };
  }
  function resolved(
    on: IAutoMovieMotionHumanBody,
    x: number,
  ): IAutoMovieJointPose[] {
    return resolveHumanPostureSource(
      on,
      reaching(on, x),
      undefined,
      {},
      undefined,
      undefined,
      undefined,
    ).pose.joints;
  }
  resolved(warmed, 0.25);
  TestValidator.predicate(
    "the first fit left a seed",
    HumanLimbIncumbent(warmed, "rightArm") !== undefined &&
      HumanLimbIncumbent(fresh, "rightArm") === undefined,
  );
  const held: IAutoMovieJointPose[] = resolved(warmed, 0.3);
  const cold: IAutoMovieJointPose[] = resolved(fresh, 0.3);
  TestValidator.equals("joint count", held.length, cold.length);
  held.forEach((joint: IAutoMovieJointPose, i: number): void => {
    const expected: IAutoMovieJointPose = cold[i]!;
    TestValidator.predicate(
      `${joint.bone} to the bit`,
      joint.bone === expected.bone &&
        Object.is(joint.flexion, expected.flexion) &&
        Object.is(joint.abduction, expected.abduction) &&
        Object.is(joint.twist, expected.twist),
    );
  });
}
