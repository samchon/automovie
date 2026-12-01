import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { humanCollidersLowest } from "../../../../../packages/motions/src/posture/internal/humanCollidersLowest";

/**
 * The floor transition carries a standing body down through its route's floor
 * postures onto the floor and declares the base it ends on.
 *
 * On a trained m-average performer standing at the origin, over phases
 * `getDown` 1.2 s, `seatContact` 1.2 s, the position (0 s) and `settled`
 * 0.5 s:
 *
 * 1. Sitting then lying back (`sit`, `supine`): the base lasts the phases, ends
 *    lying, and from the arrival on the lowest displayed collider lies on the
 *    floor (y = 0).
 * 2. Sitting with the legs long (`sit`, `sitLong`) ends seated.
 * 3. An empty route and one that ends in a posture on the way (`kneel`) are
 *    refused on `route`.
 * 4. The plan's postures read forward and shuffled are identical.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the route, the floor rest, the ending base, the refusals and the read order.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the base through the owner and reads its duration, base, displayed colliders and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The duration is the phases' sum, the floor is y = 0 measured on the posed colliders, and the ending base follows from the last posture's kind.
 */
export async function test_motions_authoring_base_lie_down(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  function phased(last: string): IAutoMovieMotionHumanPhases<string> {
    return AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "getDown", length: 1.2 },
        { name: "seatContact", length: 1.2 },
        { name: last, length: 0 },
        { name: "settled", length: 0.5, still: true },
      ],
    });
  }
  function lain(
    last: IAutoMovieMotionHumanBase.FloorPosture,
  ): [IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionHumanActionPlan] {
    const phases: IAutoMovieMotionHumanPhases<string> = phased(last);
    return [
      phases,
      AutoMovieMotionHumanBase.lieDown(context, {
        phases,
        from: "getDown",
        route: [
          { posture: "sit", at: "seatContact" },
          { posture: last, at: last },
        ],
      }),
    ];
  }
  function bones(
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(body, resolveHumanPosture(body, posture).pose);
  }

  const [phases, supine] = lain("supine");
  TestValidator.predicate(
    "the base lasts the phases and ends lying",
    nclose(supine.duration, phases.duration, 1e-12) &&
      supine.base?.kind === "lying",
  );
  for (const seconds of [phases.at("supine"), phases.duration])
    TestValidator.predicate(
      `the lowest collider lies on the floor at ${seconds} s`,
      nclose(
        humanCollidersLowest(body, bones(supine.posture(seconds))),
        0,
        1e-6,
      ),
    );
  TestValidator.equals(
    "sitting with the legs long ends seated",
    lain("sitLong")[1].base?.kind,
    "seated",
  );

  function refused(build: () => unknown): boolean {
    try {
      build();
    } catch (error: unknown) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "route"
      );
    }
    return false;
  }
  TestValidator.predicate(
    "an empty route and one ending on the way are refused",
    refused(() =>
      AutoMovieMotionHumanBase.lieDown(context, {
        phases,
        from: "getDown",
        route: [],
      }),
    ) &&
      refused(() =>
        AutoMovieMotionHumanBase.lieDown(context, {
          phases: phased("kneeContact"),
          from: "getDown",
          route: [
            { posture: "sit", at: "seatContact" },
            { posture: "kneel", at: "kneeContact" },
          ],
        }),
      ),
  );

  const seconds: number[] = Array.from(
    { length: 8 },
    (_: unknown, i: number): number => (supine.duration * i) / 7,
  );
  const forward: string[] = seconds.map((s: number): string =>
    JSON.stringify(supine.posture(s)),
  );
  const shuffled: string[] = new Array<string>(seconds.length);
  for (let i: number = 0; i < seconds.length; ++i) {
    const j: number = (i * 3) % seconds.length;
    shuffled[j] = JSON.stringify(supine.posture(seconds[j]!));
  }
  TestValidator.equals("postures read in any order agree", shuffled, forward);
}
