import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionClock } from "../../../../../packages/motions/src/compose/internal/motionClock";
import { handToFaceHeldPhone } from "../../../../../packages/motions/src/daily/internal/handToFaceHeldPhone";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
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
 * 3. A phone picked up from in front of the shoulder and brought to the ear by
 *    `handToFace` rests on that supporting plane, so the performance admits
 *    it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the admitted placement, the tilted refusal, the early cut and the performed admission.
 * @evidence contracts/development/testing.md#behavioral-verification The verifier is the law's own displayed check on a stored body's posed bones, and the performed case runs the public chain and performance.
 * @evidence contracts/development/testing.md#independent-expectations The tilt is derived from the stored head hull's own vertex in the ear plane, not from the verifier's support mapping.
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
  const posed: ReturnType<typeof poseBones> = poseBones(body, entry.entry.pose);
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
  function world(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      head.worldRotation,
      AutoMovieEngineQuaternion.rotateVector(skull.transform.rotation, local),
    );
  }
  const earLocal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(
        head.worldRotation,
        skull.transform.rotation,
      ),
    ),
    AutoMovieEngineVector3.subtract(
      ear.point,
      AutoMovieEngineVector3.add(
        head.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          head.worldRotation,
          skull.transform.position,
        ),
      ),
    ),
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
        .map((face): IAutoMovieVector3 => world(face.normal))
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
            head.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              head.worldRotation,
              AutoMovieEngineVector3.add(
                skull.transform.position,
                AutoMovieEngineQuaternion.rotateVector(
                  skull.transform.rotation,
                  vertex,
                ),
              ),
            ),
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
  const clock: IAutoMovieMotionClock = motionClock(1, [
    { name: "ready", seconds: 0.3 },
    { name: "strokeEnd", seconds: 0.4 },
    { name: "relax", seconds: 0.7 },
  ]);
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
      handToFaceHeldPhone(context, "right", "device", clock);
    TestValidator.predicate(
      "the stock box supplies a material screen",
      verify !== undefined,
    );
    return verify!;
  }
  verifier(inward)(() => posed);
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

  const actor: AutoMovieMotionHumanChain =
    AutoMovieMotionHumanChain.subject("a");
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { level: "trained" },
  };
  const seed: string = "true-material-phone";
  const stand: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [performer],
      composition: actor.stand({ hold: 0.4 }).node,
    });
  const shoulder: IAutoMovieVector3 = stand
    .bones("a", 0)
    .get("rightUpperArm")!.worldPosition;
  const device: IAutoMovieMotionHumanProp = prop({
    position: {
      x: shoulder.x,
      y: shoulder.y - 0.84 * body.measure.upperArm,
      z: shoulder.z + 0.76 * (body.measure.upperArm + body.measure.forearm),
    },
    rotation: AutoMovieEngineQuaternion.identity(),
  });
  // The performance runs the law's displayed check on every held instant, so
  // building it admits the screen on the ear and the skull behind it.
  const performed: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [performer],
      props: [device],
      composition: actor
        .pickUp({
          prop: "device",
          handle: "grip",
          hand: "right",
          use: { tip: "screen", at: { region: "earRight" }, line: "square" },
        })
        .handToFace({ kind: "phone", hand: "right", prop: "device", hold: 0.6 })
        .node,
    });
  TestValidator.predicate(
    "the performed phone rests on the ear's supporting plane",
    performed
      .segments("a")
      .some((segment): boolean => segment.name === "handToFace"),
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
