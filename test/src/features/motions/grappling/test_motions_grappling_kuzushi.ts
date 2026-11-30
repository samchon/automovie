import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanKuzushi,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { kuzushi } from "../../../../../packages/motions/src/grappling/internal/kuzushi";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A broken base tips the whole body forward about the ankles by its depth over
 * half a second, holds, and comes back, the feet planted.
 *
 * Scenarios:
 *
 * 1. A 20 degree kuzushi held 1 s lasts 0.5 + 1 + 0.5 s, names `broken` at
 *    0.5 s and `relax` at 1.5 s.
 * 2. Its pitch is the stand's at the start and the end and 20 degrees more
 *    through the hold; both feet stay planted for the whole act.
 * 3. A depth of 0 or 31 degrees is refused on `depth`, a hold of -1 s on
 *    `hold`.
 * 4. The same params give the same posture at the hold, read before and after
 *    the start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the phase lengths, the events, the tip and each refusal's axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a performer's context and reads its duration, events, contacts, postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The duration and event shares are sums of the authored lengths, and the tip is the authored depth added to the standing pitch.
 */
export async function test_motions_grappling_kuzushi(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  function plan(
    params: IAutoMovieMotionHumanKuzushi.IParams,
  ): IAutoMovieMotionHumanActionPlan {
    return kuzushi.plan(motionActionContext(body, params));
  }

  // 1. The phases.
  const broken: IAutoMovieMotionHumanActionPlan = plan({ depth: 20, hold: 1 });
  const share = (name: string): number | undefined =>
    broken.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)
      ?.share;
  TestValidator.predicate(
    "the tip, the hold and the return",
    nclose(broken.duration, 2, 1e-12) &&
      nclose(share("broken")!, 0.25, 1e-12) &&
      nclose(share("relax")!, 0.75, 1e-12),
  );

  // 2. The tip about the ankles.
  const start: number = broken.posture(0).pitch;
  TestValidator.predicate(
    "the body tips by its depth and comes back, the feet planted",
    nclose(broken.posture(1).pitch - start, 20, 1e-6) &&
      nclose(broken.posture(2).pitch, start, 1e-6) &&
      (["leftFoot", "rightFoot"] as const).every((part) =>
        broken.contacts.some(
          (c): boolean =>
            c.part === part && c.kind === "plant" && c.from === 0 && c.to === 1,
        ),
      ),
  );

  // 3. Refusals.
  const cases: readonly [string, IAutoMovieMotionHumanKuzushi.IParams][] = [
    ["depth", { depth: 0 }],
    ["depth", { depth: 31 }],
    ["hold", { hold: -1 }],
  ];
  for (const [axis, params] of cases) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      plan(params),
    );
    TestValidator.predicate(
      `a kuzushi is refused on ${axis}`,
      found !== null && found.axis === axis,
    );
  }

  // 4. Determinism.
  const again: IAutoMovieMotionHumanActionPlan = plan({ depth: 20, hold: 1 });
  const held: string = JSON.stringify(again.posture(1));
  again.posture(0);
  TestValidator.predicate(
    "the same params give the same posture in any reading order",
    held === JSON.stringify(again.posture(1)) &&
      held === JSON.stringify(broken.posture(1)),
  );
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
