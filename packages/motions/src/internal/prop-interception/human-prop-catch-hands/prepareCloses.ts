import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieRigidTransform, IAutoMovieMotionPropLaunch, IAutoMovieResolvedBones } from "@automovie/interface";
import { catchSphereHandParts } from "../catchSphereHandParts";
import { prepareInspectCatchSphereHand } from "../prepareInspectCatchSphereHand";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";

import { prepareTouches as humanPropCatchHandsPrepareTouches } from "./prepareTouches";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * Admit a reserved hold only if the actual fitted hand reaches the sphere.
 */
export function prepareCloses(
  self: IHumanPerformanceState,
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
): (frame: IAutoMovieRigidTransform) => boolean {
  const {
    caught,
    subject,
    side,
    start: time,
  }: IAutoMovieMotionHumanPerformanceState.IGrip = grip;
  const sphere: IAutoMovieMotionPropLaunch["sphere"] = caught?.launch.sphere;
  if (sphere === undefined || caught?.handContactStart === undefined)
    return (): boolean => true;
  if (caught.reception !== "palms") {
    const touch: ReturnType<typeof humanPropCatchHandsPrepareTouches> = humanPropCatchHandsPrepareTouches(
      self,
      subject,
      side,
      sphere,
    );
    return (frame: IAutoMovieRigidTransform): boolean => touch(time, frame);
  }
  const { body } = readHumanPerformancePerson(self, subject).performer;
  const bones: IAutoMovieResolvedBones = prepareHumanPerformanceBones(
    self,
    subject,
    catchSphereHandParts(body.colliders.bones, side),
  )(time);
  const inspect: ReturnType<typeof prepareInspectCatchSphereHand> =
    prepareInspectCatchSphereHand(body, side);
  return (frame: IAutoMovieRigidTransform): boolean =>
    inspect(
      AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
      ),
      sphere.radius,
      bones,
    ) !== undefined;
}
