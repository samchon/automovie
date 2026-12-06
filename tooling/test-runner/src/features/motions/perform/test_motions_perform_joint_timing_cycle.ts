import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionJointTiming,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { actingPerformanceState } from "../../../support/motions/actingPerformanceState";
import { nclose } from "../../../support/numeric/nclose";
import { reader as humanPerformanceJointReader } from "../../../../../../packages/motions/src/internal/authored-motion-timing/human-performance-joint/reader";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * A mutual act's phase timing agreed by the role planned first, when its
 * partner's part cannot be placed before it (a cycle), is agreed without the
 * partner's needs; the partner reads it back when it plans, and is refused when
 * it needs longer for a phase than the agreed timing gives it.
 *
 * Two people `a` and `b`, neither with actions left to place, so neither can be
 * placed on demand. `a` sets out at 1.0 s needing 0.4 s for `clasped` and 0.3 s
 * for `standing`, with `b` as its partner.
 *
 * Scenarios:
 *
 * 1. `a`'s record ends `clasped` at 1.4 s (its own need; `b` sets out at 1.0 s
 *    with no stated need) and `standing` at 1.7 s, and it is kept in the
 *    timing records under the act and cast, agreed by `a`.
 * 2. `b`, setting out at 1.2 s and needing 0.2 s for `clasped`, reads back the
 *    same record.
 * 3. `b` needing 0.5 s for `clasped`, more than the 0.2 s from its set-out second
 *    to 1.4 s, is refused as `participant` on `roles`.
 */
export async function test_motions_perform_joint_timing_cycle(): Promise<void> {
  const acting: IHumanPerformanceState =
    await actingPerformanceState([], []);
  const person: IAutoMovieMotionHumanSegment.IPerson =
    acting.people[0]!;
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...acting,
    people: ["a", "b"].map(
      (subject: string): IAutoMovieMotionHumanSegment.IPerson => ({
        ...person,
        performer: { ...person.performer, subject },
      }),
    ),
    timings: [],
  });

  // 1. Agreed by the role planned first.
  const agreed: IAutoMovieMotionJointTiming = humanPerformanceJointReader(
    self,
    "a",
    1.0,
  )("assistedTransfer", "helped", { role: "helper", subject: "b" }, [
    { name: "clasped", least: 0.4 },
    { name: "standing", least: 0.3 },
  ]);
  TestValidator.predicate(
    "the first role's needs and the partner's set-out second",
    agreed.phases.length === 2 &&
      agreed.phases[0]!.name === "clasped" &&
      nclose(agreed.phases[0]!.end, 1.4, 1e-12) &&
      agreed.phases[1]!.name === "standing" &&
      nclose(agreed.phases[1]!.end, 1.7, 1e-12),
  );
  const kept = self.timings.at(-1);
  TestValidator.predicate(
    "kept under the act and cast, agreed by the first role",
    kept?.act === "assistedTransfer" &&
      kept.roles.map(({ subject }) => subject).join(",") === "a,b" &&
      kept.agreed === agreed &&
      kept.by === "a",
  );

  // 2. The partner reads it back.
  const partner = humanPerformanceJointReader(self, "b", 1.2);
  TestValidator.predicate(
    "the partner reads the same record",
    partner("assistedTransfer", "helper", { role: "helped", subject: "a" }, [
      { name: "clasped", least: 0.2 },
    ]) === agreed,
  );

  // 3. A longer need than the agreed phase gives.
  let refused: boolean = false;
  try {
    partner("assistedTransfer", "helper", { role: "helped", subject: "a" }, [
      { name: "clasped", least: 0.5 },
    ]);
  } catch (error) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "participant" &&
      error.axis === "roles";
  }
  TestValidator.predicate("a longer need is refused", refused);
}
