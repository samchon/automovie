import { TestValidator } from "@nestia/e2e";

import { HumanWeaponTable } from "../../../../../packages/motions/src/compose/internal/HumanWeaponTable";

/**
 * A striking weapon table's reader (`HumanWeaponTable.reader`): it solves the
 * limb's ends at a second and keeps the seeds the solve hands back, none when
 * it hands none.
 *
 * Scenario: a solve handing back seeds returns its ends with those very seeds;
 * one handing none returns empty seeds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the virtual limb table reader's preservation of optional caller-owned solve seeds.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the reader on one solve carrying seeds and another solve with only endpoint positions.
 * @evidence contracts/development/testing.md#independent-expectations The returned endpoints keep the stated seed identity when supplied, and an omitted evaluation seed yields the empty value.
 */
export function test_motions_striking_weapon_table(): void {
  const seeds: ReturnType<HumanWeaponTable.IRead>["seeds"] = {};
  const kept: HumanWeaponTable.IRead = HumanWeaponTable.reader(
    (seconds, _near, keep) => {
      keep(seeds);
      return [{ x: seconds, y: 0, z: 0 }];
    },
  );
  const none: HumanWeaponTable.IRead = HumanWeaponTable.reader((seconds) => [
    { x: seconds, y: 0, z: 0 },
  ]);
  TestValidator.predicate(
    "the seeds",
    kept(2).seeds === seeds &&
      kept(2).ends[0]!.x === 2 &&
      HumanWeaponTable.STEP === 1 / 120,
  );
  TestValidator.equals("no seeds", none(1).seeds, {});
}
