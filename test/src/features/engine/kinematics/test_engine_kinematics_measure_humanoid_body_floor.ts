import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieBone,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanFixture } from "../../internal/fixtures/IHumanFixture";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieEngineKinematics.measureAutoMovieHumanoidBody` reads every height
 * above the plane of the rest soles, and a rig's hand breadth from the hand's
 * own colliders across its knuckle line.
 *
 * The rig and profile are the stored people (`humanFixture`), no figure
 * prepared.
 *
 * Scenarios:
 *
 * 1. For the average man and the small woman, the rig and its profile raised
 *    0.25 m measure the same heights, spacings, lengths and breadths as at
 *    rest, so the floor is the soles' plane, not Y = 0.
 * 2. The measured ankle height is the stored one and stands above the soles and
 *    below the hips (its closed form over the colliders is checked on the drawn
 *    stock foot by `test_human_stock_polygon_foot_breadth`).
 * 3. The collider hand breadth errs wide of the identity's skin measure by at
 *    most the round palm cylinder's excess over the flattened knuckle row, and
 *    never narrow.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the floor invariance, the ankle height's closed form and the hand breadth's one-sided bound.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public measure on the stored average man and small woman and on the same rig and profile raised by a quarter metre.
 * @evidence contracts/development/testing.md#independent-expectations A rigid lift moves joints and colliders together, so every height above the soles is unchanged to rounding. The ankle height is compared with the fixture's measure, recorded once by `recordTestFixtures`, and bounded by the soles and the hips. The hand bound compares with the identity's recorded skin breadth (`anthropometry.handBreadth`): a palm cylinder a hand circumference over pi across is wider than the knuckle row, by under a tenth.
 */
export async function test_engine_kinematics_measure_humanoid_body_floor(): Promise<void> {
  for (const name of humanFixture.NAMES) {
    const person: IHumanFixture = await humanFixture(name);
    const rest: IAutoMovieBodyMeasure =
      AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(
        person.skeleton,
        person.profile,
      );

    // 1. A rigid lift leaves every measure.
    const raised: IAutoMovieBodyMeasure =
      AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(
        {
          ...person.skeleton,
          bones: person.skeleton.bones.map(
            (bone: IAutoMovieBone): IAutoMovieBone =>
              bone.parent === null
                ? {
                    ...bone,
                    rest: {
                      ...bone.rest,
                      translation: {
                        ...bone.rest.translation,
                        y: bone.rest.translation.y + LIFT,
                      },
                    },
                  }
                : bone,
          ),
        },
        {
          ...person.profile,
          segments: person.profile.segments.map(
            (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
              ...segment,
              neutral: {
                ...segment.neutral,
                position: {
                  ...segment.neutral.position,
                  y: segment.neutral.position.y + LIFT,
                },
              },
            }),
          ),
        },
      );
    for (const key of Object.keys(rest) as (keyof IAutoMovieBodyMeasure)[]) {
      const a: unknown = rest[key];
      const b: unknown = raised[key];
      if (typeof a !== "number" || typeof b !== "number") continue;
      TestValidator.predicate(
        `${name}: ${key} ${b} raised reads ${a} at rest`,
        nclose(a, b, ROUNDING),
      );
    }

    // 2. The ankle height above the soles' plane.
    TestValidator.predicate(
      `${name}: the measure reads the stored ankle height`,
      nclose(rest.ankleHeight, person.measure.ankleHeight, ROUNDING),
    );
    TestValidator.predicate(
      `${name}: the ankle stands ${rest.ankleHeight} m above the soles, under the hips' ${rest.hipHeight} m`,
      rest.ankleHeight > 0 && rest.ankleHeight < rest.hipHeight,
    );

    // 3. The collider hand breadth is wide of the skin measure, within a tenth.
    const skin: number = person.anthropometry.handBreadth;
    TestValidator.predicate(
      `${name}: collider hand breadth ${rest.handBreadth} m errs wide of the skin's ${skin} m by under a tenth`,
      rest.handBreadth >= skin && rest.handBreadth <= 1.1 * skin,
    );
  }
}

/* The rigid lift, metres. */
const LIFT: number = 0.25;

/* Rounding of a height read across a quarter-metre lift, metres. */
const ROUNDING: number = 1e-12;
