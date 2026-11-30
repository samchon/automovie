import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanContact } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanContact";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieMotionHumanContact.freedom` derives a held hand's freedom from the
 * affordance alone, so every law holding an affordance declares the same one.
 *
 * Scenarios:
 *
 * 1. A round part in a power grip is a cylinder whose axis is the wrapped axis
 *    carried into the closed hand's frame, over a grid of hand rotations, axes
 *    and both hands: rotating the cylinder's axis by the hand returns the
 *    world axis.
 * 2. With a declared length, the slide is half the length less the hand's
 *    breadth each way; a length no wider than the hand slides nowhere and
 *    declares no slide.
 * 3. A round part in a hook grip is a hook about the same axis, its diagonal
 *    about the palm's normal bounded by the cited HOOK_DIAGONAL.
 * 4. A flat surface with no grip kind is a slab about the palm's normal.
 * 5. A round part in a precision grip, a non-round handle and a button hold
 *    the whole frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the mapping from affordance to freedom and each branch it pins.
 * @evidence contracts/development/testing.md#behavioral-verification Derives freedoms for authored affordances over grids of hand rotations, axes and both hands of a recorded body.
 * @evidence contracts/development/testing.md#independent-expectations The cylinder's axis is checked by rotating it back to the world axis, the slide against the length and the hand's own measured half breadth, the slab against the palm's own normal.
 */
export async function test_motions_compose_contact_freedom_derived(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const Q: typeof AutoMovieEngineQuaternion = AutoMovieEngineQuaternion;
  const V: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  function affordance(
    extra: Partial<IAutoMovieAffordance>,
  ): IAutoMovieAffordance {
    return {
      id: "grip",
      kind: "handle",
      frame: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: Q.identity(),
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      ...extra,
    } as IAutoMovieAffordance;
  }
  const hands: IAutoMovieQuaternion[] = [
    Q.identity(),
    Q.fromAxisAngle(V.normalize({ x: 1, y: 2, z: 0.5 }), 61),
    Q.fromAxisAngle({ x: 0, y: 0, z: 1 }, -140),
  ];
  const axes: IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    V.normalize({ x: 0.3, y: -0.4, z: 0.8 }),
  ];
  const sides: AutoMovieHumanSide[] = ["left", "right"];

  // 1. A round part in a power grip.
  let carried: boolean = true;
  for (const side of sides)
    for (const hand of hands)
      for (const axis of axes) {
        const f: IAutoMovieMotionContactFreedom = AutoMovieMotionHumanContact.freedom({
          body,
          side,
          affordance: affordance({ symmetry: "round" }),
          grip: "power",
          axis,
          hand,
        });
        carried &&=
          f.type === "cylinder" &&
          f.slide === undefined &&
          vclose(Q.rotateVector(hand, f.axis), axis, 1e-12);
      }
  TestValidator.predicate(
    "a round power grip is a cylinder about the wrapped axis in the hand's frame",
    carried,
  );

  // 2. The slide over a declared length.
  let slid: boolean = true;
  for (const side of sides) {
    const half: number = HumanHand.halfBreadth(body, side)!;
    for (const length of [0.5, 0.3, 2 * half + 0.01]) {
      const f: IAutoMovieMotionContactFreedom = AutoMovieMotionHumanContact.freedom({
        body,
        side,
        affordance: affordance({ symmetry: "round", length }),
        grip: "power",
        axis: axes[0]!,
        hand: hands[1]!,
      });
      const expected: number = (length - 2 * half) / 2;
      slid &&=
        f.type === "cylinder" &&
        f.slide !== undefined &&
        nclose(f.slide.back, expected, 1e-12) &&
        nclose(f.slide.ahead, expected, 1e-12);
    }
    const narrow: IAutoMovieMotionContactFreedom = AutoMovieMotionHumanContact.freedom({
      body,
      side,
      affordance: affordance({ symmetry: "round", length: 2 * half }),
      grip: "power",
      axis: axes[0]!,
      hand: hands[0]!,
    });
    slid &&= narrow.type === "cylinder" && narrow.slide === undefined;
  }
  TestValidator.predicate(
    "a declared length slides half its excess over the hand's breadth each way",
    slid,
  );

  // 3. A round hook.
  const hooked: IAutoMovieMotionContactFreedom = AutoMovieMotionHumanContact.freedom({
    body,
    side: "right",
    affordance: affordance({ symmetry: "round" }),
    grip: "hook",
    axis: axes[1]!,
    hand: hands[2]!,
  });
  TestValidator.predicate(
    "a round hook is a hook about its bar, its diagonal about the palm's normal bounded",
    hooked.type === "hook" &&
      vclose(Q.rotateVector(hands[2]!, hooked.axis), axes[1]!, 1e-12) &&
      vclose(
        hooked.across,
        V.normalize(HumanHand.offset(body, "right", "palm", "relaxed").normal),
        1e-12,
      ) &&
      hooked.diagonal === AutoMovieMotionHumanContact.HOOK_DIAGONAL,
  );

  // 4. A flat surface.
  let flat: boolean = true;
  for (const side of sides)
    for (const kind of ["surface", "ledge", "stack-top"] as const) {
      const f: IAutoMovieMotionContactFreedom = AutoMovieMotionHumanContact.freedom({
        body,
        side,
        affordance: affordance({ kind }),
        grip: "power",
        axis: axes[0]!,
        hand: hands[1]!,
      });
      flat &&=
        f.type === "slab" &&
        f.turn === undefined &&
        vclose(
          f.normal,
          V.normalize(HumanHand.offset(body, side, "palm", "flat").normal),
          1e-12,
        );
    }
  TestValidator.predicate("a flat surface is a slab about the palm's normal", flat);

  // 5. Grips that hold the whole frame.
  const held: boolean = [
    AutoMovieMotionHumanContact.freedom({
      body,
      side: "left",
      affordance: affordance({ symmetry: "round" }),
      grip: "precision",
      axis: axes[0]!,
      hand: hands[0]!,
    }),
    AutoMovieMotionHumanContact.freedom({
      body,
      side: "left",
      affordance: affordance({ symmetry: "half" }),
      grip: "power",
      axis: axes[0]!,
      hand: hands[0]!,
    }),
    AutoMovieMotionHumanContact.freedom({
      body,
      side: "left",
      affordance: affordance({ kind: "button" }),
      grip: "precision",
      axis: axes[0]!,
      hand: hands[0]!,
    }),
  ].every((f: IAutoMovieMotionContactFreedom): boolean => f.type === "fixed");
  TestValidator.predicate(
    "a precision grip, a non-round handle and a button hold the whole frame",
    held,
  );
}
