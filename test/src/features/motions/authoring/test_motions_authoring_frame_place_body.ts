import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { handReach } from "../../../../../packages/motions/src/everyday/internal/handReach";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * The frame owner reads the body-relative hand places from the body's own
 * measures: `behindHead`, `chinOnFists` and `aboveKnee`.
 *
 * Scenarios, on each stored person standing:
 *
 * 1. `behindHead`: a flat hand laid on each palm's place (fingers along its +Z,
 *    palm against its +Y) reaches the midline through the `headBack` region
 *    within 1 mm and no farther (`handReach`, read on the hand's own
 *    colliders), so the two hands' fingertips meet there; each place lies
 *    behind the head link on its own side, +Y pointing back (against the body's
 *    heading) and +Z toward the midline and up the head (its link's +Y).
 * 2. `chinOnFists`: the right fist's place is the `chin` region's point with its
 *    normal; the left's lies one hand breadth straight below it, +Y down.
 * 3. `aboveKnee`: the place lies half the body's hand length above the knee along
 *    the thigh, on its front (+Y ahead), +Z running toward the knee; with
 *    `normal` `up` it is the same point with +Y world up.
 * 4. The places ride the body: with the posture so far crouched (hips and knees
 *    flexed), `aboveKnee` follows the bent thigh, still half a hand length
 *    above its knee.
 * 5. A place with no side is refused on `target.side`, and a leg taking a hand's
 *    place on `target.limb`.
 * 6. Reading the places again, in reverse order, gives the same frames.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each place's frame, its riding of the body and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on place targets and compares them with the body's own bones, regions and measures.
 * @evidence contracts/development/testing.md#independent-expectations Each expected value is built from the link and region frames and the measure fields, not from the owner's construction.
 */
export async function test_motions_authoring_frame_place_body(): Promise<void> {
  for (const name of humanFixture.NAMES) {
    const body = await humanFixtureBody(name);
    const rest: IAutoMovieMotionHumanPosture = standPosture(
      body,
      { x: 0, y: 0, z: 0 },
      0,
    );
    const context: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(body, {}, { subject: "a", posture: rest });
    const m = body.measure;
    const read = (
      target: Parameters<typeof AutoMovieMotionHumanFrame.at>[1]["target"],
      posture: IAutoMovieMotionHumanPosture = rest,
    ): IAutoMovieRigidTransform =>
      AutoMovieMotionHumanFrame.at(context, {
        target,
        seconds: 0,
        before: () => posture,
      });
    const axis = (
      frame: IAutoMovieRigidTransform,
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, v);
    const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const heading: IAutoMovieVector3 = Z;

    // 1. Behind the head.
    const head: IAutoMovieRigidTransform = read({ type: "link", link: "head" });
    const leftHead: IAutoMovieRigidTransform = read({
      type: "place",
      name: "behindHead",
      side: "left",
    });
    const rightHead: IAutoMovieRigidTransform = read({
      type: "place",
      name: "behindHead",
      side: "right",
    });
    const midline: IAutoMovieRigidTransform = read({
      type: "site",
      site: "headBack",
    });
    // How far a flat hand laid on a place reaches past the midline, metres.
    const past = (
      side: "left" | "right",
      frame: IAutoMovieRigidTransform,
    ): number => {
      const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        axis(head, X),
        side === "left" ? -1 : 1,
      );
      return (
        handReach(
          body,
          rest,
          side,
          HumanHand.rotation(side, {
            fingers: axis(frame, Z),
            palm: AutoMovieEngineVector3.scale(axis(frame, Y), -1),
          }),
          "palm",
          "flat",
        )(inward) -
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(frame.position, midline.position),
          AutoMovieEngineVector3.scale(inward, -1),
        )
      );
    };
    const overs: number[] = [past("left", leftHead), past("right", rightHead)];
    TestValidator.predicate(
      `${name}: each hand behind the head reaches the midline and no farther (${overs.map((over: number): string => (over * 1000).toFixed(2)).join(", ")} mm past it)`,
      overs.every((over: number): boolean => over <= 0.001 && over > -0.001) &&
        [leftHead, rightHead].every(
          (frame: IAutoMovieRigidTransform): boolean =>
            frame.position.z < head.position.z &&
            AutoMovieEngineVector3.dot(axis(frame, Y), heading) < 0 &&
            AutoMovieEngineVector3.dot(axis(frame, Z), axis(head, Y)) > 0,
        ) &&
        AutoMovieEngineVector3.dot(axis(leftHead, Z), axis(head, X)) < 0 &&
        AutoMovieEngineVector3.dot(axis(rightHead, Z), axis(head, X)) > 0 &&
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            leftHead.position,
            rightHead.position,
          ),
          axis(head, X),
        ) > 0,
    );
    // 2. Chin on fists.
    const chin: IAutoMovieRigidTransform = read({ type: "site", site: "chin" });
    const upper: IAutoMovieRigidTransform = read({
      type: "place",
      name: "chinOnFists",
      side: "right",
    });
    const lower: IAutoMovieRigidTransform = read({
      type: "place",
      name: "chinOnFists",
      side: "left",
    });
    TestValidator.predicate(
      `${name}: the fists stack one hand breadth apart under the chin`,
      vclose(upper.position, chin.position, 1e-12) &&
        vclose(axis(upper, Y), axis(chin, Y), 1e-9) &&
        vclose(
          AutoMovieEngineVector3.subtract(upper.position, lower.position),
          { x: 0, y: m.handBreadth, z: 0 },
          1e-12,
        ) &&
        vclose(axis(lower, Y), { x: 0, y: -1, z: 0 }, 1e-9),
    );

    // 3. and 4. Above the knee, standing and crouched.
    const braced = (
      posture: IAutoMovieMotionHumanPosture,
      side: "left" | "right",
    ): boolean => {
      const hip: IAutoMovieVector3 = read(
        { type: "link", link: `${side}UpperLeg` },
        posture,
      ).position;
      const knee: IAutoMovieVector3 = read(
        { type: "link", link: `${side}LowerLeg` },
        posture,
      ).position;
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(knee, hip),
      );
      const skin: IAutoMovieRigidTransform = read(
        { type: "place", name: "aboveKnee", side },
        posture,
      );
      const pressed: IAutoMovieRigidTransform = read(
        { type: "place", name: "aboveKnee", side, normal: "up" },
        posture,
      );
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        read({ type: "link", link: `${side}UpperLeg` }, posture).rotation,
        Z,
      );
      // The ray onto the skin runs along the thigh link's own front axis, so
      // the station holds to the link's tilt off the hip-knee line: 2 mm.
      return (
        nclose(
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(knee, skin.position),
            toward,
          ),
          m.hand / 2,
          2e-3,
        ) &&
        AutoMovieEngineVector3.dot(axis(skin, Y), facing) > 0 &&
        AutoMovieEngineVector3.dot(axis(skin, Z), toward) > 0 &&
        vclose(pressed.position, skin.position, 1e-12) &&
        vclose(axis(pressed, Y), Y, 1e-9) &&
        nclose(AutoMovieEngineVector3.dot(axis(pressed, Z), Y), 0, 1e-9)
      );
    };
    const crouched: IAutoMovieMotionHumanPosture = {
      ...rest,
      limbs: {},
      joints: {
        ...rest.joints,
        leftUpperLeg: [70, 0, 0],
        rightUpperLeg: [70, 0, 0],
        leftLowerLeg: [100, 0, 0],
        rightLowerLeg: [100, 0, 0],
      },
    };
    TestValidator.predicate(
      `${name}: the brace lies half a hand above the knee on the thigh's front`,
      braced(rest, "left") && braced(rest, "right"),
    );
    TestValidator.predicate(
      `${name}: the brace rides the bent thigh`,
      braced(crouched, "left") &&
        braced(crouched, "right") &&
        !vclose(
          read({ type: "place", name: "aboveKnee", side: "left" }, crouched)
            .position,
          read({ type: "place", name: "aboveKnee", side: "left" }).position,
          1e-3,
        ),
    );
    TestValidator.predicate(
      `${name}: the place frames are right-handed`,
      [leftHead, rightHead, upper, lower].every((frame) =>
        vclose(
          AutoMovieEngineVector3.cross(axis(frame, X), axis(frame, Y)),
          axis(frame, Z),
          1e-9,
        ),
      ),
    );

    // 6. Order independence.
    const names = ["aboveKnee", "chinOnFists", "behindHead"] as const;
    const first: string[] = names.map((place) =>
      JSON.stringify(
        read({ type: "place", name: place, side: "left" }, crouched),
      ),
    );
    const reversed: string[] = [...names]
      .reverse()
      .map((place) =>
        JSON.stringify(
          read({ type: "place", name: place, side: "left" }, crouched),
        ),
      )
      .reverse();
    TestValidator.equals(
      `${name}: reads do not depend on order`,
      reversed,
      first,
    );

    // 5. Refusals.
    const refused = (axisName: string, run: () => unknown): boolean =>
      captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axisName;
    TestValidator.predicate(
      `${name}: a sideless body place and a leg at a hand's place are refused`,
      refused("target.side", () =>
        read({ type: "place", name: "behindHead" }),
      ) &&
        refused("target.side", () =>
          read({ type: "place", name: "chinOnFists" }),
        ) &&
        refused("target.side", () =>
          read({ type: "place", name: "aboveKnee" }),
        ) &&
        refused("target.limb", () =>
          read({ type: "place", name: "aboveKnee", side: "left", limb: "leg" }),
        ),
    );
  }
}
