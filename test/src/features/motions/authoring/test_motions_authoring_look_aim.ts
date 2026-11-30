import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanLook } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { authoredHumanTrunkPose } from "../../../../../packages/motions/src/posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * An aim turns the chain from its root to the bone that carries an axis so
 * the axis points at the target, each joint within its range.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases,
 * the head's own forward at the entry taken as the aimed axis in the head's
 * frame and the chain rooted at the neck:
 *
 * 1. A target 2 m away and 25 degrees to the performer's left, level with the
 *    head, is aimed at: at the window's full weight the axis, read back by
 *    forward kinematics of the written posture, points at the target within
 *    the `contact.turn` default.
 * 2. Only the chain's joints change: the root and every joint outside the
 *    neck and the head are as the posture before it held them.
 * 3. Writing seconds forward or shuffled gives the same postures.
 * 4. A root the carrying bone does not descend from is refused with
 *    `parameter` on `root`; a held prop no hand holds with `affordance` on
 *    `effector.prop`; a target straight behind, aimed by the head joint alone
 *    (70 degrees of twist, 50 of extension), with `reach` on `target` when the
 *    part prepares.
 * 5. The part is one `aim`-stage modifier named `look.aim` on the head
 *    channel, reporting `contact.turn`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the aim, the untouched joints, the sampling order, the refusals and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part through the owner and reads its modifier's postures by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The axis's world direction is recomputed from the written posture's head frame and compared with the direction to the target under the owner's own default tolerance.
 */
export async function test_motions_authoring_look_aim(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.turn",
  }).value;

  function head(posture: IAutoMovieMotionHumanPosture): {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
  } {
    const read = poseBones(
      body,
      authoredHumanTrunkPose(body, posture, posture.joints),
      undefined,
      new Set<AutoMovieHumanoidBone>(["head"]),
    ).get("head")!;
    return { position: read.worldPosition, rotation: read.worldRotation };
  }
  const standing = head(entry);
  // The head's forward at the entry, in the head's own frame.
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(standing.rotation),
    { x: 0, y: 0, z: 1 },
  );
  function target(degrees: number): IAutoMovieVector3 {
    const radians: number = (degrees * Math.PI) / 180;
    return AutoMovieEngineVector3.add(standing.position, {
      x: 2 * Math.sin(radians),
      y: 0,
      z: 2 * Math.cos(radians),
    });
  }
  function build(
    props: Partial<IAutoMovieMotionHumanLook.IAim<IAutoMovieMotionHumanPhases.Instant>>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanLook.aim(context, {
      phases,
      from: "start",
      to: "end",
      effector: { type: "bone", bone: "head" },
      axis,
      root: "neck",
      target: {
        type: "world",
        transform: {
          position: target(25),
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      ...props,
    });
  }

  const part: IAutoMovieMotionHumanAuthoring.IPart = build({});
  const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
  modifier.prepare?.({ before });
  const middle: number = phases.duration / 2;
  const aimed: IAutoMovieMotionHumanPosture = modifier.write({
    posture: entry,
    seconds: middle,
    before,
  });
  const turned = head(aimed);
  const pointing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turned.rotation,
    axis,
  );
  const wanted: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(target(25), turned.position),
  );
  const miss: number =
    (Math.acos(
      Math.min(1, Math.max(-1, AutoMovieEngineVector3.dot(pointing, wanted))),
    ) *
      180) /
    Math.PI;
  TestValidator.predicate(
    "at full weight the head's axis points at the target within contact.turn",
    miss <= tolerance,
  );

  TestValidator.predicate(
    "only the neck and the head change",
    JSON.stringify(aimed.root) === JSON.stringify(entry.root) &&
      JSON.stringify(aimed.limbs) === JSON.stringify(entry.limbs) &&
      (
        Object.keys({ ...entry.joints, ...aimed.joints }) as AutoMovieHumanoidBone[]
      ).every(
        (bone: AutoMovieHumanoidBone): boolean =>
          bone === "neck" ||
          bone === "head" ||
          JSON.stringify(aimed.joints[bone]) ===
            JSON.stringify(entry.joints[bone]),
      ),
  );

  const seconds: readonly number[] = [0.2, 0.5, 0.9, 1.2, 1.4];
  const forward: string[] = seconds.map((s: number): string =>
    JSON.stringify(modifier.write({ posture: entry, seconds: s, before })),
  );
  const shuffled: string[] = new Array<string>(seconds.length);
  for (const i of [4, 1, 3, 0, 2])
    shuffled[i] = JSON.stringify(
      modifier.write({ posture: entry, seconds: seconds[i]!, before }),
    );
  TestValidator.equals("shuffled sampling matches forward", shuffled, forward);

  const root: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => build({ root: "leftHand" }),
  );
  TestValidator.equals(
    "a root the carrier does not descend from is refused",
    [root?.kind, root?.axis],
    ["parameter", "root"],
  );
  const held: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => build({ effector: { type: "held", prop: "torch" } }),
  );
  TestValidator.equals(
    "a prop no hand holds is refused",
    [held?.kind, held?.axis],
    ["affordance", "effector.prop"],
  );
  const behind: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      build({
        root: "head",
        target: {
          type: "world",
          transform: {
            position: target(180),
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      }).modifiers[0]!.prepare?.({ before }),
  );
  TestValidator.equals(
    "a target behind the head joint alone is refused as out of reach",
    [behind?.kind, behind?.axis],
    ["reach", "target"],
  );

  TestValidator.predicate(
    "the part is one aim-stage look.aim modifier on the head reporting contact.turn",
    part.primitives.length === 0 &&
      part.modifiers.length === 1 &&
      modifier.stage === "aim" &&
      modifier.name.startsWith("look.aim") &&
      JSON.stringify(modifier.channels) === JSON.stringify(["head"]) &&
      JSON.stringify(
        part.defaults.map(
          (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
        ),
      ) === JSON.stringify(["contact.turn"]),
  );
}
