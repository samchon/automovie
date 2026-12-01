import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSwingTwistRegion,
} from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieSwingTwistRegion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A swing region is built once per constraint, axes and rest-frame record and
 * returned again for every later preparation from the same records.
 *
 * The region is a pure function of the three records' values, so equal but
 * distinct records share one build's table, in a region of their own that
 * carries their constraint record, while a repeated call with the same records
 * returns the very same region. A changed record must never receive a table
 * built for another.
 *
 * Scenarios:
 *
 * 1. The left upper arm's default constraint, axes and rest frame, prepared twice,
 *    give the same region object, whose constraint is that record.
 * 2. Copies of the three records give a distinct region carrying the copied
 *    constraint, which shares the first one's table and greatest radius.
 * 3. A copy of the constraint whose swing-twist reach is capped at 60 degrees
 *    gives a distinct region carrying that record, no ray beyond 60 degrees.
 * 4. The same constraint on a joint without a rest frame gives a region of its
 *    own, returned again on a second call.
 */
export function test_engine_kinematics_swing_twist_region_shared(): void {
  const constraint: IAutoMovieJointConstraint =
    AutoMovieEngineDefaultHumanoidRom.leftUpperArm!;
  const joint: IAutoMovieJointRotationFrame = {
    axes: AutoMovieEngineHumanoidJointAxes.leftUpperArm!,
    frame: AutoMovieEngineHumanoidRestFrame.leftUpperArm,
  };
  TestValidator.predicate(
    "the fixture has a swing-twist gate",
    constraint.swingTwist !== undefined && constraint.swingTwist !== null,
  );

  // 1. The same records return the same region.
  const first: IAutoMovieSwingTwistRegion =
    AutoMovieEngineSwingTwistRegion.prepare(constraint, joint);
  const again: IAutoMovieSwingTwistRegion =
    AutoMovieEngineSwingTwistRegion.prepare(constraint, {
      axes: joint.axes,
      frame: joint.frame,
    });
  TestValidator.predicate("the same records share one region", first === again);
  TestValidator.predicate(
    "the region carries its constraint record",
    first.constraint === constraint,
  );

  // 2. Equal records of other identities share the table in a region of
  // their own.
  const cloned: IAutoMovieJointConstraint = structuredClone(constraint);
  const copied: IAutoMovieSwingTwistRegion =
    AutoMovieEngineSwingTwistRegion.prepare(cloned, {
      axes: structuredClone(joint.axes),
      frame: structuredClone(joint.frame),
    });
  TestValidator.predicate(
    "copied records get their own region carrying their record",
    copied !== first && copied.constraint === cloned,
  );
  TestValidator.predicate(
    "equal values share one build's table",
    copied.table === first.table,
  );
  TestValidator.equals(
    "the independent build has the same greatest radius",
    copied.greatest,
    first.greatest,
  );

  // 3. A changed constraint gets its own region.
  const capped: IAutoMovieJointConstraint = {
    ...constraint,
    swingTwist: { ...constraint.swingTwist!, reach: 60 },
  };
  const narrowed: IAutoMovieSwingTwistRegion =
    AutoMovieEngineSwingTwistRegion.prepare(capped, joint);
  TestValidator.predicate(
    "a changed constraint builds its own region",
    narrowed !== first && narrowed.constraint === capped,
  );
  TestValidator.predicate(
    "the capped region reaches no ray past its cap",
    Array.from(narrowed.table).every((radius: number): boolean => radius <= 60),
  );
  TestValidator.predicate(
    "the uncapped region reaches past that cap somewhere",
    first.greatest > 60,
  );

  // 4. No rest frame is a key of its own.
  const bare: IAutoMovieSwingTwistRegion =
    AutoMovieEngineSwingTwistRegion.prepare(constraint, { axes: joint.axes });
  TestValidator.predicate(
    "a joint without a rest frame is not given the framed region",
    bare !== first,
  );
  TestValidator.predicate(
    "a joint without a rest frame shares its own region",
    AutoMovieEngineSwingTwistRegion.prepare(constraint, {
      axes: joint.axes,
    }) === bare,
  );
}
