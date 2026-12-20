import type { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import {
  AutoMovieCoreBeat,
  AutoMovieCoreProjection,
  AutoMovieCoreScene,
} from "@automovie/core";
import type {
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePose,
  IAutoMoviePoseKeypointActor,
  IAutoMovieShotDisplay,
} from "@automovie/interface";

import { prepareDeferredMotionSampler } from "../skeletal-pose/prepareDeferredMotionSampler";
import { prepareSidecarCamera } from "./prepareSidecarCamera";
import { prepareSidecarProjection } from "./prepareSidecarProjection";

/**
 * Resolve one shot's rig, placement, motion and camera before reading its
 * output frames. The catalogs keep the last record for a repeated id.
 */
export function preparePoseKeypointActors(
  shot: IAutoMovieShotDisplay,
  props: IAutoMoviePlanPoseKeypointSidecarProps,
): (t: number) => IAutoMoviePoseKeypointActor[] {
  const scene = props.scenes.filter((source) => source.id === shot.scene).at(
    -1,
  );
  const camera = scene?.cameras.find((source) => source.id === shot.camera);
  if (scene === undefined || camera === undefined) return () => [];
  const actors = shot.performances.flatMap((performance) => {
    if (performance.motion === null) return [];
    const motion = props.motions.filter((item) => item.id === performance.motion).at(
      -1,
    );
    const node = scene.nodes.filter((item) => item.id === performance.node).at(
      -1,
    );
    if (motion === undefined || node === undefined) return [];
    const skeleton = props.skeletons.filter((item) => item.id === motion.skeleton).at(
      -1,
    );
    if (skeleton === undefined) return [];
    const offset = performance.startOffset;
    const read = prepareDeferredMotionSampler(motion);
    // Output frames are read in order, so each actor's clip keeps its own
    // read position between them.
    const cursor: AutoMovieGeometryMotionSampling.ISegmentCursor = { segment: 0 };
    const project = prepareSidecarProjection(skeleton, node.transform);
    return [
      {
        node,
        pose: (t: number): IAutoMoviePose =>
          read(Math.max(0, t - offset), cursor).pose,
        project,
      },
    ];
  });
  if (actors.length === 0) return () => [];

  const cameraAt = prepareSidecarCamera(
    { camera, aspect: props.aspect, crop: props.crop },
    shot.cameraMotion,
  );
  const fog = scene.fog;
  return (t): IAutoMoviePoseKeypointActor[] => {
    let view: AutoMovieCoreProjection.IPoseKeypointCamera | undefined;
    function readView(): AutoMovieCoreProjection.IPoseKeypointCamera {
      return (view ??= cameraAt(t));
    }
    return actors.map(({ node, pose: poseAt, project }) => {
      const pose = poseAt(t);
      return {
        node: node.id,
        keypoints: project(pose, readView),
        // Fog reads the actor's sampled world root through this same camera.
        ...(fog === undefined || fog === null
          ? {}
          : {
              atmosphere: AutoMovieCoreScene.sceneFogTransmittance(
                fog,
                readView().depth(
                  AutoMovieCoreBeat.foldRoot(node.transform, pose.root).translation,
                ),
              ),
            }),
      };
    });
  };
}
