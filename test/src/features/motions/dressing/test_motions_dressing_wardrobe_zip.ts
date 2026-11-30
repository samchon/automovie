import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropDrive,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanDress,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * Drive a real jacket's slider to its declared stop while the jacket tilts.
 *
 * Scenarios:
 *
 * 1. The right hand takes the zipper at its lower stop and ends the drive at the
 *    jacket's upper stop. The drive starts at `zipHeld` and ends at
 *    `strokeEnd`.
 * 2. The displayed grip follows the pull as the jacket tilts.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The public wardrobe law drives and samples a moving jacket, including the actor's displayed socket.
 * @evidence contracts/development/testing.md#independent-expectations The jacket places the pull along its local up axis. Its world frame and requested travel define the expected contact independently of the arm plan.
 */
export async function test_motions_dressing_wardrobe_zip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "jacket",
    AutoMovieArchetypeStageJacket.create({ zipTravel: 0.2 }),
    { at: { x: -0.2, y: 1.25, z: 0.25 }, yaw: 0 },
  );
  const slider = jacket.affordances?.find((site) => site.id === "zip");
  assert(slider);
  function frame(seconds: number): IAutoMovieRigidTransform {
    return {
      position: jacket.frame.position,
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 0, z: 1 },
        Math.min(30, 35 * seconds),
      ),
    };
  }
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "moving jacket",
      laws: [
        AutoMovieMotionHumanDress.wardrobe as IAutoMovieMotionHumanActionLaw,
      ],
      props: [{ ...jacket, motion: frame }],
      composition: AutoMovieMotionHumanChain.subject("actor").registered(
        AutoMovieMotionHumanDress.wardrobe.name,
        { kind: "closeZip", prop: jacket.subject, side: "right" },
      ).node,
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
    });
  const segment: IAutoMovieMotionHumanSegment | undefined =
    film.segments("actor")[0];
  assert(segment);
  const { plan }: IAutoMovieMotionHumanSegment = segment;
  const drive: IAutoMovieMotionPropDrive | undefined = plan.drives?.[0];
  assert(drive);
  assert.equal(drive.prop, jacket.subject);
  assert.equal(drive.articulation, "zip");
  assert.equal(
    drive.from,
    plan.events.find((e) => e.name === "zipHeld")?.share,
  );
  assert.equal(
    drive.to,
    plan.events.find((e) => e.name === "strokeEnd")?.share,
  );
  const from: number = drive.from * plan.duration;
  const to: number = drive.to * plan.duration;
  assert(nclose(drive.travel(from), 0));
  assert(nclose(drive.travel(to), 0.2));

  for (const seconds of [to, (from + to) / 2, from]) {
    const time: number = segment.start + seconds;
    const live: IAutoMovieRigidTransform = film.prop(jacket.subject, time);
    const pull: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      live.position,
      AutoMovieEngineQuaternion.rotateVector(live.rotation, {
        ...slider.frame.translation,
        y: slider.frame.translation.y + drive.travel(seconds),
      }),
    );
    const socket = body.surfaces.sockets.gripRight;
    const bone: IAutoMovieResolvedBone | undefined = film
      .bones("actor", time)
      .get(socket.bone);
    assert(bone);
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
    );
    const gap: number = AutoMovieEngineVector3.distance(grip, pull);
    assert(gap < 0.015, `the grip misses the pull by ${1000 * gap} mm`);
  }
}
