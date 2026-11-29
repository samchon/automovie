import { AutoMovieEngineMotionSlot } from "@automovie/engine";
import type { IAutoMovieMotionSlot } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineMotionSlot.admit` admits claims on declared slots by role,
 * capacity and load over half-open film-second windows.
 *
 * Scenarios:
 *
 * 1. A saddle (capacity 1) taken by one rider, then by another the second the
 *    first leaves, is admitted: half-open windows that touch do not overlap.
 * 2. Two riders overlapping on the saddle are refused as `capacity`, with the open
 *    claims and the one beyond capacity last.
 * 3. A bench seat of capacity 3 admits three overlapping sitters and refuses a
 *    fourth.
 * 4. A cart bed of load 1000 N admits two loads of 400 N and refuses a third while
 *    all three overlap, as `load`.
 * 5. A claim naming an undeclared site, or a role its slot does not list, is
 *    refused as `role`.
 * 6. The verdict does not depend on the claims' order beyond the documented tie
 *    rule: a permuted, admissible set stays admitted.
 */
export function test_engine_motion_slot(): void {
  const slots: IAutoMovieMotionSlot.IOwned[] = [
    owned("horse", "saddle", ["seat"], 1, Infinity),
    owned("bench", "seat", ["seat"], 3, Infinity),
    owned("cart", "bed", ["load"], 5, 1000),
  ];

  // 1. Touching windows.
  const first: IAutoMovieMotionSlot.IClaim = claim(
    "horse",
    "saddle",
    "seat",
    "ann",
    0,
    5,
  );
  const second: IAutoMovieMotionSlot.IClaim = claim(
    "horse",
    "saddle",
    "seat",
    "bob",
    5,
    9,
  );
  TestValidator.predicate(
    "touching windows are admitted",
    AutoMovieEngineMotionSlot.admit({ slots, claims: [first, second] }).success,
  );

  // 2. Overlap past capacity.
  const late: IAutoMovieMotionSlot.IClaim = claim(
    "horse",
    "saddle",
    "seat",
    "bob",
    4,
    9,
  );
  const overlap: IAutoMovieMotionSlot.IAdmission =
    AutoMovieEngineMotionSlot.admit({ slots, claims: [first, late] });
  TestValidator.predicate(
    "overlap past capacity is refused",
    overlap.success === false &&
      overlap.type === "capacity" &&
      overlap.conflicts.length === 2 &&
      overlap.conflicts[1] === late,
  );

  // 3. A bench of three.
  const sitters: IAutoMovieMotionSlot.IClaim[] = ["a", "b", "c", "d"].map(
    (holder: string, index: number): IAutoMovieMotionSlot.IClaim =>
      claim("bench", "seat", "seat", holder, index, 10),
  );
  TestValidator.predicate(
    "three sitters fit",
    AutoMovieEngineMotionSlot.admit({ slots, claims: sitters.slice(0, 3) })
      .success,
  );
  const crowded: IAutoMovieMotionSlot.IAdmission =
    AutoMovieEngineMotionSlot.admit({ slots, claims: sitters });
  TestValidator.predicate(
    "a fourth sitter is refused",
    crowded.success === false &&
      crowded.type === "capacity" &&
      crowded.conflicts[3] === sitters[3],
  );

  // 4. Load.
  const loads: IAutoMovieMotionSlot.IClaim[] = [0, 1, 2].map(
    (index: number): IAutoMovieMotionSlot.IClaim => ({
      ...claim("cart", "bed", "load", `crate${index}`, index, 10),
      weight: 400,
    }),
  );
  TestValidator.predicate(
    "800 N fits a 1000 N bed",
    AutoMovieEngineMotionSlot.admit({ slots, claims: loads.slice(0, 2) })
      .success,
  );
  const heavy: IAutoMovieMotionSlot.IAdmission =
    AutoMovieEngineMotionSlot.admit({ slots, claims: loads });
  TestValidator.predicate(
    "1200 N is refused",
    heavy.success === false &&
      heavy.type === "load" &&
      heavy.conflicts.length === 3,
  );

  // 5. Role.
  const stray: IAutoMovieMotionSlot.IClaim = claim(
    "horse",
    "mane",
    "grip",
    "ann",
    0,
    1,
  );
  const wrong: IAutoMovieMotionSlot.IClaim = claim(
    "horse",
    "saddle",
    "load",
    "ann",
    0,
    1,
  );
  for (const refused of [stray, wrong]) {
    const verdict: IAutoMovieMotionSlot.IAdmission =
      AutoMovieEngineMotionSlot.admit({ slots, claims: [refused] });
    TestValidator.predicate(
      `role refusal for ${refused.site} as ${refused.role}`,
      verdict.success === false &&
        verdict.type === "role" &&
        verdict.claim === refused,
    );
  }

  // 6. Order.
  const set: IAutoMovieMotionSlot.IClaim[] = [
    second,
    ...sitters.slice(0, 3),
    first,
    ...loads.slice(0, 2),
  ];
  for (const permutation of [
    set,
    [...set].reverse(),
    [set[3]!, set[0]!, set[5]!, set[1]!, set[4]!, set[2]!, set[6]!],
  ])
    TestValidator.predicate(
      "admissible set stays admitted in any order",
      AutoMovieEngineMotionSlot.admit({ slots, claims: permutation }).success,
    );
}

function owned(
  entity: string,
  site: string,
  roles: IAutoMovieMotionSlot.Role[],
  capacity: number,
  load: number,
): IAutoMovieMotionSlot.IOwned {
  return { entity, slot: { site, roles, capacity, load } };
}

function claim(
  entity: string,
  site: string,
  role: IAutoMovieMotionSlot.Role,
  holder: string,
  from: number,
  to: number,
): IAutoMovieMotionSlot.IClaim {
  return { entity, site, role, holder: { entity: holder }, from, to };
}
