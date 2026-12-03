import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGrip } from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { GripGeometryFixture } from "./internal/GripGeometryFixture";

/**
 * A hand driving a hinge declares contact on the handle riding that hinge.
 *
 * Scenarios:
 *
 * 1. The right hand takes a hinged bar after 0.6 seconds, swings it until
 *    1.1 seconds and returns by 1.5. The contact names the bar, the drive
 *    names the hinge, and the prop stays independent of the hand's custody.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the articulation, material site, contact clock and custody.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Grip.drive command on a stored body and an articulated rail and reads its prepared contact and drive.
 * @evidence contracts/development/testing.md#independent-expectations The 0.6 and 1.1 second bounds come from the authored 0.6 s approach, 0.5 s hold and 0.4 s release. The rail fixture declares the handle and its hinge as separate sites.
 */
export async function test_motions_authoring_grip_drive_contact(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entered: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entered.entry.pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const prop: IAutoMovieMotionHumanProp = hingedRail(shoulder.x);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop] },
  );
  const phases: IAutoMovieMotionHumanPhases = GripGeometryFixture.phasesOf(context);
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.drive(
    context,
    {
      phases,
      target: GripGeometryFixture.BAR,
      effector: { type: "hand", side: "right", surface: "grip" },
      mechanism: { type: "swing", angle: 4 },
      time: "contact",
      holdEnd: "release",
      end: "end",
    },
  );
  assert.equal(part.contacts.length, 1);
  const contact: IAutoMovieMotionHumanPreparedPart["contacts"][number] =
    part.contacts[0]!;
  assert.equal(contact.part, "rightHand");
  assert.equal(contact.kind, "grip");
  assert.deepEqual(contact.support, {
    kind: "prop",
    subject: "rail",
    point: "bar",
    carries: false,
  });
  assert(nclose(contact.start, 0.6 / 1.5, 1e-12));
  assert(nclose(contact.end, 1.1 / 1.5, 1e-12));
  assert.equal(part.drives[0]?.articulation, "hinge");
  assert.equal(part.claims[0]?.site, "bar");
  assert.equal(part.holds.length, 0);
}

/** A stock rail whose bar rides a limited hinge. */
function hingedRail(x: number): IAutoMovieMotionHumanProp {
  const rail: IAutoMovieMotionHumanProp = GripGeometryFixture.stockRail();
  const bar: IAutoMovieAffordance = { ...rail.affordances![0]!, rides: "hinge" };
  const pivot: IAutoMovieVector3 = {
    ...bar.frame.translation,
    x: bar.frame.translation.x + 0.12,
  };
  const hinge: IAutoMovieAffordance = {
    id: "hinge",
    kind: "hinge",
    extent: null,
    travel: 20,
    frame: {
      ...bar.frame,
      translation: pivot,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const rotate = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return {
    ...rail,
    fixed: true,
    frame: { ...rail.frame, position: { ...rail.frame.position, x } },
    affordances: [bar, hinge],
    articulate: (state): IAutoMovieMotionHumanProp.IPosed => {
      const rotation: IAutoMovieRigidTransform["rotation"] = rotate(
        state.hinge ?? 0,
      );
      const turn = AutoMovieEngineRigidTransform.prepareCompose({
        position: AutoMovieEngineVector3.subtract(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
        ),
        rotation,
      });
      const site: IAutoMovieRigidTransform = turn({
        position: bar.frame.translation,
        rotation: bar.frame.rotation,
      });
      return {
        affordances: [
          {
            ...bar,
            frame: {
              ...bar.frame,
              translation: site.position,
              rotation: site.rotation,
            },
          },
          hinge,
        ],
        shapes: (rail.shapes ?? []).map(
          (shape): IAutoMoviePhysicalShape => ({
            ...shape,
            transform: turn(shape.transform),
          }),
        ),
      };
    },
  };
}
