import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Compare prop and floor evidence in the same world frame as the joint. */
export function worldJoint(
  actor: IAutoMoviePerformanceReader.ISubject,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  const joint = actor.frames.find((frame) =>
    frame.type === "joint" && frame.path.length === 1 && frame.path[0] === bone,
  );
  if (!joint) throw new Error(`Missing world joint ${actor.id}.${bone}`);
  return { position: joint.world.translation, rotation: joint.world.rotation };
}
