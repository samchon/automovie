import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandToBody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Check that a held phone's material case is admitted only on the ear's side of
 * the head's supporting plane.
 *
 * Scenarios:
 *
 * 1. A phone screen laid flat on the head's supporting plane at the right ear,
 *    facing into the head, passes the displayed verification. The ear lies on a
 *    ridge of the stored hull, so the plane is square to the bisector of the
 *    two faces there, not to the region's smoothed normal, which leans 0.45 mm
 *    into the skull.
 * 2. The same screen tilted 4.76 degrees about the ear's farthest supporting hull
 *    vertex crosses the head's supporting plane and is refused on the `region`
 *    axis; a cut before contact reads no held contact pose.
 * 3. Translate and turn the displayed grip and skull together. The same prepared
 *    verifier admits contact in both frames and on a repeated read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the admitted placement, the tilted refusal, the early cut and the rigidly transformed contact.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public displayed verifier from a stock phone and a stored body, then passes the retained poses straight to it, including a yaw and translation of all displayed bones.
 * @evidence contracts/development/testing.md#independent-expectations The supporting face comes from the head hull's face planes and the tilt from one of its own vertices. A common rigid transform preserves the contact, and an early cut excludes its entire interval.
 */
export async function test_motions_daily_held_phone_material(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
  const phone = AutoMovieArchetypePhone.create({ id: "device" });
  // The phone draws every case dimension from its bands and records each one.
  const height: number = phone.dimensions.height!;
  const thickness: number = phone.dimensions.thickness!;
  const centre: IAutoMovieVector3 = {
    x: 0,
    y: height / 2,
    z: thickness / 2,
  };
  const screenDirection: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  function prop(frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanProp {
    return {
      subject: "device",
      frame,
      points: { screen: { point: centre, normal: screenDirection } },
      shapes: phone.shapes(),
      affordances: phone.affordances,
      body: phone.body,
    };
  }

  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const posed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    body.poseResolution.resolveMap(entry.entry.pose);
  const head: IAutoMovieResolvedBone = posed.get("head")!;
  const ear: ReturnType<
    typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
    body.surfaces.regions.earRight,
    head,
  );
  const skull = body.profile.segments
    .find((segment) => segment.bone === "head")!
    .shapes.find((shape) => shape.kind === "hull")!;
  // A flat screen rests on the head's supporting plane at the ear: the faces
  // of the stored hull that contain the ear point, here the two of a ridge,
  // whose normals' bisector the plane is square to.
  const skullRotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.multiply(
      head.worldRotation,
      skull.transform.rotation,
    );
  const skullPosition: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    head.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      head.worldRotation,
      skull.transform.position,
    ),
  );
  const earLocal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(skullRotation),
    AutoMovieEngineVector3.subtract(ear.point, skullPosition),
  );
  const hull = AutoMovieEnginePhysicalHullFaces.build(skull.points);
  const touching = hull.faces.filter(
    (face): boolean =>
      Math.abs(
        AutoMovieEngineVector3.dot(face.normal, earLocal) - face.offset,
      ) <= hull.tolerance,
  );
  TestValidator.predicate(
    "the ear lies on the stored hull's surface",
    touching.length > 0,
  );
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(
      touching
        .map(
          (face): IAutoMovieVector3 =>
            AutoMovieEngineQuaternion.rotateVector(skullRotation, face.normal),
        )
        .reduce(
          (sum: IAutoMovieVector3, n: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(sum, n),
        ),
    ),
    -1,
  );
  const onFace: IAutoMovieVector3[] = skull.points
    .map(
      (vertex): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            skullPosition,
            AutoMovieEngineQuaternion.rotateVector(skullRotation, vertex),
          ),
          ear.point,
        ),
    )
    .filter(
      (offset): boolean =>
        Math.abs(AutoMovieEngineVector3.dot(offset, inward)) < 1e-9,
    )
    .sort(
      (a, b) =>
        AutoMovieEngineVector3.length(b) - AutoMovieEngineVector3.length(a),
    );
  TestValidator.predicate(
    "the anatomical ear has a distinct supporting hull vertex",
    onFace.length > 0 && AutoMovieEngineVector3.length(onFace[0]!) > 0,
  );
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    onFace[0]!,
  );
  const tilted: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      inward,
      AutoMovieEngineVector3.scale(tangent, Math.tan((4.76 * Math.PI) / 180)),
    ),
  );
  const clock: IAutoMovieMotionClock = AutoMovieMotionHumanPhases.sequence(
    entry,
    {
      phases: [
        { name: "approach", length: 0.3, fixed: true, event: false },
        { name: "ready", length: 0.1, fixed: true },
        { name: "strokeEnd", length: 0.3, fixed: true },
        { name: "relax", length: 0.3, fixed: true },
      ],
    },
  ).clock;
  function verifier(
    facing: IAutoMovieVector3,
  ): NonNullable<IAutoMovieMotionHumanActionPlan["verifyDisplayed"]> {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
      screenDirection,
      facing,
    );
    const placed: IAutoMovieMotionHumanProp = prop({
      position: AutoMovieEngineVector3.subtract(
        ear.point,
        AutoMovieEngineQuaternion.rotateVector(rotation, centre),
      ),
      rotation,
    });
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        pose: entry.entry.pose,
        posture: entry.entry.posture,
        props: [placed],
        holds: { right: "device" },
      },
    );
    const verify: IAutoMovieMotionHumanActionPlan["verifyDisplayed"] =
      AutoMovieMotionHumanHandToBody.prepareHeldPhone(
        context,
        "right",
        "device",
        clock,
      );
    TestValidator.predicate(
      "the stock box supplies a material screen",
      verify !== undefined,
    );
    return verify!;
  }
  const flat: NonNullable<IAutoMovieMotionHumanActionPlan["verifyDisplayed"]> =
    verifier(inward);
  flat(() => posed);
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    90,
  );
  const translation: IAutoMovieVector3 = { x: 2, y: 0.7, z: -3 };
  const moved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map();
  for (const [bone, frame] of posed)
    moved.set(bone, {
      ...frame,
      worldPosition: AutoMovieEngineVector3.add(
        translation,
        AutoMovieEngineQuaternion.rotateVector(yaw, frame.worldPosition),
      ),
      worldRotation: AutoMovieEngineQuaternion.multiply(
        yaw,
        frame.worldRotation,
      ),
    });
  flat(() => moved, { entryTime: 0.6, end: 0.65 });
  flat(() => posed, { entryTime: 0.3, end: 0.4 });
  flat(() => moved, { entryTime: 0.6, end: 0.65 });
  const crossing: NonNullable<
    IAutoMovieMotionHumanActionPlan["verifyDisplayed"]
  > = verifier(tilted);
  expectSupportingPlaneRefusal(() => crossing(() => posed));
  crossing(
    () => {
      throw new Error("A cut before contact does not read a held contact pose");
    },
    { entryTime: 0, end: 0.2 },
  );
}

function expectSupportingPlaneRefusal(run: () => void): void {
  try {
    run();
  } catch (error) {
    TestValidator.predicate(
      "the displayed case is rejected at the anatomical head plane",
      error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.performer === "a" &&
        error.act === "handToFace" &&
        error.axis === "region" &&
        error.reason.includes("case crosses the head's supporting plane"),
    );
    return;
  }
  TestValidator.predicate("a case through the head plane is refused", false);
}
