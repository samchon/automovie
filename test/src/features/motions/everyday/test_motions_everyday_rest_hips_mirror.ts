import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanStance } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditSkin } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditSkin";
import { assertHumanRestContacts } from "../../internal/assertHumanRestContacts";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Hands on the hips are mirror images: the body is symmetric and stands facing
 * +Z, so the left hand's place and turn are the right's reflected in the body's
 * median plane (through the hips bone, square to x), and neither hand sinks
 * into the pelvis.
 *
 * Scenarios, the average man resting both hands on his hips for 1 s, read
 * halfway through the hold:
 *
 * 1. The left wrist lies within 2 mm of the right wrist reflected in the median
 *    plane.
 * 2. The left fingers (wrist to middle knuckle) point within 2 degrees of the
 *    right fingers with x negated, forward of the body (+Z) and down.
 * 3. Every collider of each hand and its digits keeps the tangle audit's 10 mm
 *    skin from the hips' colliders.
 */
export async function test_motions_everyday_rest_hips_mirror(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanStance.rest.plan(
      motionActionContext(body, { left: "hip", right: "hip", hold: 1 }),
    );
  const placed: IAutoMovieMotionEvent = plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "placed",
  )!;
  const { bones } = motionActionContext.display(
    body,
    plan.posture(placed.share * plan.duration + 0.5),
  );
  const at = (bone: string): IAutoMovieVector3 =>
    (bones.get(bone as never) as IAutoMovieResolvedBone).worldPosition;
  // The median plane runs through the hips bone, square to x.
  const median: number = at("hips").x;
  const mirrored = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: 2 * median - v.x,
    y: v.y,
    z: v.z,
  });
  const turned = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: -v.x,
    y: v.y,
    z: v.z,
  });
  const fingers = (side: "left" | "right"): IAutoMovieVector3 =>
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        at(`${side}MiddleProximal`),
        at(`${side}Hand`),
      ),
    );
  TestValidator.predicate(
    "the left wrist mirrors the right",
    AutoMovieEngineVector3.distance(at("leftHand"), mirrored(at("rightHand"))) <
      0.002,
  );
  const left: IAutoMovieVector3 = fingers("left");
  const right: IAutoMovieVector3 = fingers("right");
  TestValidator.predicate(
    "the left fingers mirror the right, forward and down",
    (Math.acos(Math.min(1, AutoMovieEngineVector3.dot(left, turned(right)))) *
      180) /
      Math.PI <
      2 &&
      left.z > 0 &&
      left.y < 0,
  );
  const parts: string[] = ["Hand"];
  for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"])
    for (const joint of ["Metacarpal", "Proximal", "Intermediate", "Distal"])
      parts.push(`${digit}${joint}`);
  for (const side of ["left", "right"] as const)
    TestValidator.predicate(
      `the ${side} hand keeps the skin clear of the hips`,
      parts
        .filter((part: string): boolean => bones.has(`${side}${part}` as never))
        .every(
          (part: string): boolean =>
            assertHumanRestContacts.apart(
              body,
              bones,
              `${side}${part}`,
              "hips",
            ) > -AutoMovieMotionHumanAuditSkin.BUILT,
        ),
    );
}
