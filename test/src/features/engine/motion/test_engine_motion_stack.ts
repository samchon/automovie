import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionModifier,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * The stack orders scalar modifiers by stage and list order. Each writer
 * moves the pose toward its output by the modifier's influence.
 *
 * Scenarios:
 *
 * 1. `order` puts the stages in run order and keeps the list order within a stage:
 *    layer-a, aim, layer-b, warp give warp, aim, layer-a, layer-b.
 * 2. `weight` is 0 outside the window, the peak on the plateau, half the peak at a
 *    ramp's midpoint, and the peak at once where a ramp is 0.
 * 3. `apply` blends each output by its weight in run order: from 1, a full
 *    set-to-5 then a half-weight add-4 give 5 + 0.5·4 = 7; with `count` 1 only
 *    the first runs (5); a modifier of weight 0 is never written.
 * 4. An empty influence stays off, and the later window owns a shared edge.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the order, the weight's values and the blend.
 * @evidence contracts/development/testing.md#behavioral-verification Orders, weighs and applies probe modifiers on a scalar pose.
 * @evidence contracts/development/testing.md#independent-expectations The expected numbers are the probes' arithmetic weighted by hand; the ramp midpoint is one half by the minimum-jerk profile's symmetry.
 */
export function test_engine_motion_stack(): void {
  const window: IAutoMovieMotionInfluence = {
    start: 1,
    end: 3,
    rise: 0.5,
    fall: 0.5,
    peak: 1,
  };
  const probe = (
    name: string,
    stage: IAutoMovieMotionModifier.Stage,
    write: (x: number) => number,
    influence: IAutoMovieMotionInfluence = window,
  ): Modifier => ({
    name,
    stage,
    channels: ["x"],
    influence,
    write: (props: IAutoMovieMotionModifier.IWrite<number>): number =>
      write(props.posture),
  });

  TestValidator.equals(
    "stages run in order, the list order kept within one",
    AutoMovieEngineMotionStack.order([
      probe("layer-a", "layer", (x: number): number => x),
      probe("aim", "aim", (x: number): number => x),
      probe("layer-b", "layer", (x: number): number => x),
      probe("warp", "warp", (x: number): number => x),
    ]).map((m: Modifier): string => m.name),
    ["warp", "aim", "layer-a", "layer-b"],
  );

  const weight = AutoMovieEngineMotionStack.prepareWeight(window);
  const stepped = AutoMovieEngineMotionStack.prepareWeight({
    ...window,
    rise: 0,
    peak: 0.4,
  });
  TestValidator.predicate(
    "the weight's closed-form values",
    weight(0.5) === 0 &&
      weight(3.5) === 0 &&
      weight(2) === 1 &&
      Math.abs(weight(1.25) - 0.5) < 1e-12 &&
      Math.abs(weight(2.75) - 0.5) < 1e-12 &&
      stepped(1) === 0.4,
  );
  const step = (start: number, end: number) =>
    AutoMovieEngineMotionStack.prepareWeight({
      start,
      end,
      rise: 0,
      fall: 0,
      peak: 0.5,
    });
  const empty = step(2, 2);
  const before = step(1, 2);
  const after = step(2, 3);
  TestValidator.predicate(
    "only the later window owns the shared edge",
    [2.25, 2, 1.75, 2].every((t) => empty(t) === 0) &&
      before(1.75) === 0.5 && before(2) === 0 &&
      after(1.75) === 0 && after(2) === 0.5,
  );

  let silent: number = 0;
  const modifiers: Modifier[] = [
    probe("set", "aim", (): number => 5),
    probe("add", "layer", (x: number): number => x + 4, {
      ...window,
      peak: 0.5,
    }),
    probe(
      "never",
      "contact",
      (x: number): number => {
        ++silent;
        return x;
      },
      { ...window, start: 5, end: 6 },
    ),
  ];
  const apply = (count?: number): number =>
    AutoMovieEngineMotionStack.prepareApply<"x", number, Modifier>({
      modifiers,
      ...(count === undefined ? {} : { count }),
      blend: (
        before: number,
        after: number,
        __: readonly "x"[],
        w: number,
      ): number => before + (after - before) * w,
    })({
      posture: 1,
      time: 2,
      write: (modifier: Modifier, _: number, posture: number): number =>
        modifier.write({ posture, time: 2, before: (): number => 1 }),
    });
  TestValidator.predicate(
    "each output blends by its weight in run order",
    apply() === 7 && apply(1) === 5 && silent === 0,
  );
}

/** A scalar pose's modifier, for the stack's arithmetic alone. */
type Modifier = IAutoMovieMotionModifier<"x", number>;
