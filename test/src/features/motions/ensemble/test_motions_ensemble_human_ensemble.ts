import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEnsemble,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanEnsemble } from "../../../../../packages/motions/src/ensemble/internal/HumanEnsemble";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * Check ensemble identities, placements and stable seeded attributes.
 *
 * Scenarios:
 *
 * 1. From x = 10 m, generate `cast.0` , `cast.1` and `cast.2` at x = 10, 11 and 12
 *    m. The first member agrees with the one-member cast.
 * 2. Generate `other.0` at x = 30 m. Refuse an empty cast on `cast.count` .
 * 3. Keep indexed places, rule calls and role picks equivalent across legacy and
 *    tagged inputs. Refuse two placement or selection forms together.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify ensemble names, placement spacing and empty input.
 * @evidence contracts/development/testing.md#behavioral-verification The member resolver receives canonical bodies and exact fixture placements and the repeat checks the stable first entry.
 * @evidence contracts/development/testing.md#independent-expectations The identity pattern and callback's one-metre indexing determine the expected names and locations.
 */
export async function test_motions_ensemble_human_ensemble(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function build(
    id: string,
    count: number,
    origin: number,
  ): IAutoMovieMotionHumanEnsemble.IEnsemble {
    return HumanEnsemble.create({
      id,
      count,
      seed: "members",
      bodies: [body],
      places: (index: number): IAutoMovieMotionHumanEnsemble.IPlace => ({
        at: { x: origin + index, y: 0, z: 0 },
        yaw: 0,
      }),
    });
  }
  const many: IAutoMovieMotionHumanEnsemble.IEnsemble = build("cast", 3, 10);
  const one: IAutoMovieMotionHumanEnsemble.IEnsemble = build("cast", 1, 10);
  const other: IAutoMovieMotionHumanEnsemble.IEnsemble = build("other", 1, 30);
  TestValidator.equals(
    "the members",
    [
      many.members.map(
        (m: IAutoMovieMotionHumanEnsemble.IMember): unknown[] => [
          m.subject,
          m.place.at.x,
        ],
      ),
      [many.members[0]!.attributes, many.members[0]!.place],
      [other.members[0]!.subject, other.members[0]!.place.at.x],
    ],
    [
      [
        ["cast.0", 10],
        ["cast.1", 11],
        ["cast.2", 12],
      ],
      [one.members[0]!.attributes, one.members[0]!.place],
      ["other.0", 30],
    ],
  );
  let axis: string | undefined;
  try {
    build("cast", 0, 0);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) axis = error.axis;
  }
  TestValidator.equals("no members", axis, "cast.count");

  const values: readonly IAutoMovieMotionHumanEnsemble.IPlace[] = [
    { at: { x: 4, y: 0, z: 1 }, yaw: 10 },
    { at: { x: 8, y: 0, z: 2 }, yaw: 20 },
    { at: { x: 12, y: 0, z: 3 }, yaw: 30 },
  ];
  const input: IAutoMovieMotionHumanEnsemble.IInput = {
    id: "cast",
    seed: "members",
    count: 3,
    bodies: [body],
    places: values,
    roles: {
      lead: { count: 1, pick: [1] },
      rear: { count: 1, pick: "rear" },
    },
  };
  const legacy: IAutoMovieMotionHumanEnsemble.IEnsemble =
    HumanEnsemble.create(input);
  const tagged: IAutoMovieMotionHumanEnsemble.IEnsemble = HumanEnsemble.create({
    ...input,
    places: { type: "list", values },
    roles: {
      lead: { count: 1, pick: { type: "indices", indices: [1] } },
      rear: { count: 1, pick: { type: "rank", rank: "rear" } },
    },
  });
  TestValidator.predicate(
    "tagged placement and role selection preserve the member order",
    tagged.members.every(
      (member: IAutoMovieMotionHumanEnsemble.IMember, index: number): boolean =>
        nclose(member.place.at.x, values[index]!.at.x, 1e-12) &&
        member.role === legacy.members[index]!.role,
    ),
  );
  TestValidator.equals(
    "indices and rear select the intended members",
    tagged.members.map(
      (member: IAutoMovieMotionHumanEnsemble.IMember): string | null =>
        member.role,
    ),
    [null, "lead", "rear"],
  );
  const reads: number[] = [];
  const ruled: IAutoMovieMotionHumanEnsemble.IEnsemble = HumanEnsemble.create({
    ...input,
    places: {
      type: "rule",
      read: (index: number): IAutoMovieMotionHumanEnsemble.IPlace => {
        reads.push(index);
        return values[index]!;
      },
    },
  });
  TestValidator.equals("one placement rule read per member", reads, [0, 1, 2]);
  TestValidator.predicate(
    "the tagged rule places the same members",
    ruled.members.every(
      (member: IAutoMovieMotionHumanEnsemble.IMember, index: number): boolean =>
        nclose(member.place.at.x, values[index]!.at.x, 1e-12),
    ),
  );
  const conflict: IAutoMovieMotionHumanEnsemble.IInput = {
    ...input,
    formation: {
      blocks: [
        {
          count: 3,
          layout: {
            kind: "line",
            ranks: 1,
            files: 3,
            spacing: { lateral: 0.6, depth: 0.4 },
          },
        },
      ],
      frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
    },
  };
  TestValidator.equals(
    "two placement authorities",
    refusal(conflict),
    "cast.places",
  );
  const mixedPick: IAutoMovieMotionHumanEnsemble.RolePickInput = JSON.parse(
    '{"type":"rank","rank":"front","indices":[1]}',
  );
  TestValidator.equals(
    "two role authorities",
    refusal({
      ...input,
      roles: { lead: { count: 1, pick: mixedPick } },
    }),
    "cast.roles.lead.pick",
  );
}

function refusal(
  input: IAutoMovieMotionHumanEnsemble.IInput,
): string | undefined {
  try {
    HumanEnsemble.create(input);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}
