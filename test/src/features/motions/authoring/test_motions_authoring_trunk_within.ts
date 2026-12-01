import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { resolveHumanTrunk } from "../../../../../packages/motions/src/compose/internal/resolveHumanTrunk";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The act's lean keeps every hand goal within reach: the least forward hinge
 * about the hip joints that brings each goal within its margin of the arm's
 * reach while it is held, weighed by each goal's own ramps.
 *
 * On a trained m-average performer standing facing +Z, with the right
 * shoulder's place read by the trunk's forward kinematics, and each goal held
 * from 0.6 s to 1.0 s with ramps from 0.2 s and to 1.4 s:
 *
 * 1. A goal 0.25 m below the shoulder and 1.1 arm's lengths from it, straight
 *    ahead, with no margin of its own, is reached by the least hinge: on the
 *    hold the shoulder stands exactly the default margin's reach from the
 *    goal, the arm with its elbow flexed 30 degrees (`reach.margin`).
 * 2. The hip joints' midpoint does not move, so the legs keep their goals.
 * 3. The hinge is 0 at 0.2 s (the posture unchanged) and half its hold value
 *    at 0.4 s, the rise's midpoint.
 * 4. A goal already within reach adds no hinge: the posture is unchanged.
 * 5. A goal with a margin of 0.9 of the arm, one arm's length away, ends 0.9
 *    arm's lengths from the shoulder.
 * 6. Two goals take the larger hinge.
 * 7. The part reports `reach.margin` (30 degrees) when a goal states no
 *    margin, and no default when every goal states one.
 * 8. The part is one `aim`-stage modifier named `trunk.within` on the root
 *    and the trunk, and lists no leans of its own; no goals give no modifier.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the least hinge, the fixed hips, the ramps, the margin, the combination and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the act's lean through the owner and reads its modifier's postures.
 * @evidence contracts/development/testing.md#independent-expectations The least hinge is where the shoulder-to-goal distance equals the allowed reach, read back by forward kinematics of the hinged trunk; the ramp's midpoint weight is one half by the minimum-jerk profile's symmetry.
 */
export async function test_motions_authoring_trunk_within(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  const arm: number = upper + fore;
  // The default margin keeps the elbow flexed 30 degrees (`reach.margin`,
  // Morrey et al. 1981): the shoulder and wrist then lie sqrt(u² + f² +
  // 2uf cos 30°) apart.
  const bent: number = Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(Math.PI / 6),
  );
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;

  function joint(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieVector3 {
    return resolveHumanTrunk(
      body,
      posture,
      undefined,
      undefined,
      new Set<AutoMovieHumanoidBone>([bone]),
    ).get(bone)!.worldPosition;
  }
  const shoulder: IAutoMovieVector3 = joint(entry, "rightUpperArm");
  function goal(
    point: IAutoMovieVector3,
    margin?: IAutoMovieMotionHumanEffectorGoal["margin"],
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side: "right" },
      target: {
        type: "world",
        transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      ...(margin === undefined ? {} : { margin }),
    };
  }
  function ahead(distance: number, drop: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(shoulder, {
      x: 0,
      y: -drop,
      z: Math.sqrt(distance * distance - drop * drop),
    });
  }
  function lean(
    goals: readonly IAutoMovieMotionHumanEffectorGoal[],
  ): (seconds: number) => IAutoMovieMotionHumanPosture {
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanTrunk.within(context, {
        leans: goals.map(
          (
            g: IAutoMovieMotionHumanEffectorGoal,
          ): IAutoMovieMotionHumanAuthoring.ILean => ({
            goal: g,
            from: 0.2,
            at: 0.6,
            until: 1.0,
            to: 1.4,
          }),
        ),
      });
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    modifier.prepare?.({ before });
    return (seconds: number): IAutoMovieMotionHumanPosture =>
      modifier.write({ posture: entry, seconds, before });
  }

  const far: IAutoMovieVector3 = ahead(1.1 * arm, 0.25);
  const reached = lean([goal(far)]);
  const held: IAutoMovieMotionHumanPosture = reached(0.8);
  TestValidator.predicate(
    "on the hold the shoulder stands the default margin's bent reach from the goal",
    nclose(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(far, joint(held, "rightUpperArm")),
      ),
      bent,
      1e-6,
    ),
  );

  const hipMiddle = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.lerp(
      joint(posture, "leftUpperLeg"),
      joint(posture, "rightUpperLeg"),
      0.5,
    );
  TestValidator.predicate(
    "the hip joints' midpoint stays where it was",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(hipMiddle(held), hipMiddle(entry)),
    ) <= 1e-9,
  );

  const hinge: number = held.pitch - entry.pitch;
  TestValidator.predicate(
    "the hinge is 0 at the window's opening and half at the rise's midpoint",
    hinge > 0 &&
      JSON.stringify(reached(0.2)) === JSON.stringify(entry) &&
      nclose(reached(0.4).pitch - entry.pitch, hinge / 2, 1e-9),
  );

  const near: IAutoMovieVector3 = ahead(0.7 * arm, 0.25);
  TestValidator.predicate(
    "a goal within reach adds no hinge",
    JSON.stringify(lean([goal(near)])(0.8)) === JSON.stringify(entry),
  );

  const margined: IAutoMovieVector3 = ahead(arm, 0.25);
  const marginHeld: IAutoMovieMotionHumanPosture = lean([
    goal(margined, { type: "share", share: 0.9 }),
  ])(0.8);
  TestValidator.predicate(
    "a margin of 0.9 keeps the goal 0.9 arm's lengths from the shoulder",
    nclose(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          margined,
          joint(marginHeld, "rightUpperArm"),
        ),
      ),
      0.9 * arm,
      1e-6,
    ),
  );

  const both: IAutoMovieMotionHumanPosture = lean([goal(near), goal(far)])(0.8);
  TestValidator.predicate(
    "two goals take the larger hinge",
    nclose(both.pitch - entry.pitch, hinge, 1e-9),
  );

  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.within(context, {
      leans: [{ goal: goal(far), from: 0.2, at: 0.6, until: 1.0, to: 1.4 }],
    });
  const empty: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.within(context, { leans: [] });
  const marginedPart: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.within(context, {
      leans: [
        {
          goal: goal(far, { type: "share", share: 0.9 }),
          from: 0.2,
          at: 0.6,
          until: 1.0,
          to: 1.4,
        },
      ],
    });
  TestValidator.predicate(
    "the part reports reach.margin only when a goal states no margin",
    JSON.stringify(part.defaults.map((use: IAutoMovieMotionHumanDefault.IUse): string => use.key)) ===
      JSON.stringify(["reach.margin"]) &&
      part.defaults[0]!.value === 30 &&
      marginedPart.defaults.length === 0,
  );
  TestValidator.predicate(
    "the part is one aim-stage trunk.within modifier with no leans; no goals give none",
    part.primitives.length === 0 &&
      part.modifiers.length === 1 &&
      part.modifiers[0]!.name === "trunk.within" &&
      part.modifiers[0]!.stage === "aim" &&
      JSON.stringify(part.modifiers[0]!.channels) ===
        JSON.stringify(["root", "trunk"]) &&
      part.leans.length === 0 &&
      empty.modifiers.length === 0 &&
      empty.primitives.length === 0,
  );
}
