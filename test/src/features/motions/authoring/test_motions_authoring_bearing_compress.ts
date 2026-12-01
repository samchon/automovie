import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBearing } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieMotionHumanBearing.compress` lets a chest yield under a partner's
 * contact: the posture's `compression` is the contact's penetration along the
 * chest site's −Y, clamped to `[0, depth]`, and nothing else moves.
 *
 * On a stored m-average body, with the chest site a world frame 0.2 m up whose
 * +Y points up and a depth of 0.05 m:
 *
 * 1. A contact 0.03 m below the site's surface compresses the chest 0.03 m; one
 *    0.2 m below compresses it only the depth, 0.05 m; one 0.01 m above leaves
 *    it at 0 (full recoil). The contact's sideways offset does not count.
 * 2. Every joint, limb goal, root and heading of the posture is as it was.
 * 3. The part is one `layer` modifier on the trunk channel, reporting the
 *    `compress.limit` default.
 * 4. The resolved pose carries the written compression to the drawing, and a
 *    posture without one resolves to a pose without one.
 * 5. Refusals: a depth of 0 with `parameter` on `depth`; a depth beyond the
 *    `compress.limit` share of the chest depth with `reach` on `depth`, the
 *    feasible maximum being that share; a contact on an unplaced performer
 *    with `participant` on `by`.
 *
 * A penetration compares within 1e-12 m, the round-off of composing the world
 * frames; a clamped value compares exactly. The limit compares within 1e-15 m,
 * a third taken as a share or as a quotient.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the penetration, the clamp, the recoil, the untouched posture, the part's shape and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner on a stored body and writes its modifier on the entry posture.
 * @evidence contracts/development/testing.md#independent-expectations The compression is the contact's height below a horizontal surface, min(depth, max(0, 0.2 - y)); the limit is the body's measured chest depth over three, the cited share.
 */
export async function test_motions_authoring_bearing_compress(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.5, hold: 2, release: 0.5 },
  );
  function world(x: number, y: number): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: {
        position: { x, y, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
  function props(
    by: IAutoMovieMotionFrameTarget,
    depth: number = 0.05,
  ): IAutoMovieMotionHumanBearing.ICompress {
    return {
      phases,
      site: world(0, 0.2),
      by,
      depth,
      from: "contact",
      to: "end",
    };
  }
  const at: number = phases.at("contact") + 1;
  function compressed(by: IAutoMovieMotionFrameTarget): ICompressed {
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanBearing.compress(context, props(by));
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    return {
      part,
      written: modifier.write({
        posture: rest,
        seconds: at,
        before: (): IAutoMovieMotionHumanPosture => rest,
      }),
    };
  }

  // 1. Penetration, clamp and recoil.
  const pressed: ICompressed = compressed(world(0.04, 0.17));
  const values: readonly (number | undefined)[] = [
    pressed.written.compression,
    compressed(world(0, 0)).written.compression,
    compressed(world(0, 0.21)).written.compression,
  ];
  TestValidator.predicate(
    `a contact 0.03 m in, 0.2 m in and above (${values.join(", ")})`,
    values[0] !== undefined &&
      nclose(values[0], 0.03, 1e-12) &&
      values[1] === 0.05 &&
      values[2] === 0,
  );

  // 2. Nothing else moves.
  TestValidator.equals(
    "the posture is unchanged but for the compression",
    { ...pressed.written, compression: undefined },
    { ...rest, compression: undefined },
  );

  // 3. The part.
  TestValidator.predicate(
    "one layer modifier on the trunk, reporting compress.limit",
    pressed.part.modifiers.length === 1 &&
      pressed.part.modifiers[0]!.stage === "layer" &&
      pressed.part.modifiers[0]!.channels.join() === "trunk" &&
      pressed.part.primitives.length === 0 &&
      pressed.part.defaults
        .map(
          (
            use: IAutoMovieMotionHumanAuthoring.IPart["defaults"][number],
          ): string => use.key,
        )
        .join() === "compress.limit",
  );

  // 4. The resolved pose carries the compression to the drawing.
  TestValidator.equals(
    "the resolved pose carries the posture's compression",
    [
      resolveHumanPosture(body, pressed.written).pose.compression,
      resolveHumanPosture(body, rest).pose.compression,
    ],
    [pressed.written.compression, undefined],
  );

  // 5. Refusals.
  const most: number = body.measure.chestDepth / 3;
  const zero: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(context, props(world(0, 0.17), 0)),
  );
  const deep: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(
      context,
      props(world(0, 0.17), most + 0.01),
    ),
  );
  const ghost: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(
      context,
      props({ type: "root", entity: "ghost" }),
    ),
  );
  TestValidator.predicate(
    "a zero depth, a depth past the chest's yield and an unplaced contact are refused",
    zero?.kind === "parameter" &&
      zero.axis === "depth" &&
      deep?.kind === "reach" &&
      deep.axis === "depth" &&
      deep.feasible?.kind === "range" &&
      deep.feasible.maximum !== null &&
      nclose(deep.feasible.maximum, most, 1e-15) &&
      ghost?.kind === "participant" &&
      ghost.axis === "by",
  );
}

/*
 * A compress part and the posture its modifier writes.
 */
interface ICompressed {
  /*
   * The part.
   */
  part: IAutoMovieMotionHumanAuthoring.IPart;

  /*
   * The entry posture as its modifier writes it.
   */
  written: IAutoMovieMotionHumanPosture;
}

/*
 * The refusal a call throws, if any.
 */
function refusal(call: () => unknown): AutoMovieMotionHumanRefusal | undefined {
  try {
    call();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return undefined;
}
