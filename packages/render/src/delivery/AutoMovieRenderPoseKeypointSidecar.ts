import {
  AutoMovieEngineBeat,
  AutoMovieEngineCamera,
  AutoMovieEngineDefaultKeypointBones,
  AutoMovieEngineEditorial,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePlayback,
  AutoMovieEngineProjection,
  AutoMovieEngineScene,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePose,
  IAutoMoviePoseKeypoint,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointSidecar,
  IAutoMovieResolvedCamera,
  IAutoMovieShot,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
} from "@automovie/interface";

import { shotBeat } from "../shotBeat";
import { AutoMovieRenderScrub } from "../timing/AutoMovieRenderScrub";

/** Public operations for Auto Movie Render Pose Keypoint Sidecar. */
export namespace AutoMovieRenderPoseKeypointSidecar {
  /** Plan the pose-keypoint sidecar for a production sequence. */
  export function plan(
    props: IAutoMoviePlanPoseKeypointSidecarProps,
  ): IAutoMoviePoseKeypointSidecar {
    if (props.fps <= 0) throw new Error(`fps must be > 0, but was ${props.fps}`);
    const timeline: IAutoMoviePlaybackTimeline =
      AutoMovieEngineEditorial.sequenceTimeline(props.sequence, props.shots);
    const times: number[] = AutoMovieRenderScrub.frameTimes(
      props.fps,
      timeline.runtime,
    );
    if (times.length === 0)
      throw new Error(
        `planPoseKeypointSidecar requires at least one frame; fps ${props.fps} and duration ${timeline.runtime} produced zero frames`,
      );
    const shots: Map<string, IAutoMovieShot> = new Map(
      props.shots.map((shot) => [shot.id, shot]),
    );
    const sources: Map<string, ReturnType<typeof prepareActors>> = new Map();
    const entries = props.sequence.shots.map(({ shot }) => {
      let read = sources.get(shot);
      if (read === undefined) {
        read = prepareActors(shots.get(shot)!, props);
        sources.set(shot, read);
      }
      return read;
    });
    const frames: IAutoMoviePoseKeypointFrame[] = times.map(
      (t, frame): IAutoMoviePoseKeypointFrame => {
        const sample: IAutoMoviePlaybackLayer =
          AutoMovieEnginePlayback.playbackShownLayer(
            AutoMovieEnginePlayback.playbackLayersAt(props.sequence, timeline, t),
          );
        return {
          frame,
          beat: shotBeat(sample.shot),
          actors: entries[sample.entry]!(sample.time),
        };
      },
    );
    return {
      target: props.sequence.id,
      fps: props.fps,
      frameCount: frames.length,
      frames,
    };
  }

  /**
   * Serialize a pose-keypoint sidecar for the host to write: JSON indented by two
   * spaces, properties in declaration order, ending with one newline.
   *
   * The same sidecar always serializes to the same text, and an absent
   * `atmosphere` writes no key, so a fogless scene's file matches one written
   * before that field existed.
   */
  export function render(
    sidecar: IAutoMoviePoseKeypointSidecar,
  ): string {
    return `${JSON.stringify(sidecar, null, 2)}\n`;
  }
}

/*
 * Resolve one shot's rig, placement, motion and camera before reading its
 * output frames. The catalogs keep the last record for a repeated id.
 */
function prepareActors(
  shot: IAutoMovieShot,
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
    const read = prepareSidecarPose(motion);
    const project = prepareSidecarProjection(skeleton, node.transform);
    return [
      {
        node,
        pose: (t: number): IAutoMoviePose => read(Math.max(0, t - offset)).pose,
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
    let view: AutoMovieEngineProjection.IPoseKeypointCamera | undefined;
    function readView(): AutoMovieEngineProjection.IPoseKeypointCamera {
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
              atmosphere: AutoMovieEngineScene.sceneFogTransmittance(
                fog,
                readView().depth(
                  AutoMovieEngineBeat.foldRoot(node.transform, pose.root).translation,
                ),
              ),
            }),
      };
    });
  };
}

function prepareSidecarCamera(
  props: Parameters<typeof AutoMovieEngineProjection.preparePoseKeypointCamera>[0],
  motion: IAutoMovieShot["cameraMotion"],
): (t: number) => AutoMovieEngineProjection.IPoseKeypointCamera {
  try {
    const { camera } = props;
    const projectThrough =
      AutoMovieEngineProjection.preparePoseKeypointCamera(props);
    const cameraAt: (t: number) => IAutoMovieResolvedCamera =
      AutoMovieEngineCamera.prepareResolveCameraAt(
        camera.transform,
        motion,
        camera.id,
      );
    if (motion !== null) return (t) => projectThrough(cameraAt(t));
    const fixed: AutoMovieEngineProjection.IPoseKeypointCamera =
      projectThrough(cameraAt(0));
    return () => fixed;
  } catch (error) {
    // Surface camera preparation errors after the actor's pose and rig.
    return (): never => {
      throw error;
    };
  }
}

function prepareSidecarPose(
  motion: IAutoMovieMotion,
): ReturnType<typeof AutoMovieEngineMotionSampling.prepareSampleMotion> {
  try {
    return AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
  } catch (error) {
    // A source that never appears in a frame never samples its motion.
    return (): never => {
      throw error;
    };
  }
}

function prepareSidecarProjection(
  skeleton: IAutoMovieSkeleton,
  placement: IAutoMovieTransform,
): (
  pose: IAutoMoviePose,
  readView: () => AutoMovieEngineProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  try {
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
    const joints: AutoMovieHumanoidBone[] =
      AutoMovieEngineDefaultKeypointBones.filter(
        (bone: AutoMovieHumanoidBone): boolean =>
          topology.reachableBones.includes(bone),
      );
    const resolve = AutoMovieEngineKinematics.prepareResolvePoseMap(
      skeleton,
      undefined,
      undefined,
      topology,
      joints,
    );
    const project = AutoMovieEngineProjection.prepareScenePoseKeypoints(
      { joints },
      placement,
    );
    return (pose, readView): IAutoMoviePoseKeypoint[] =>
      project(resolve(pose), readView());
  } catch (error) {
    // Report rig preparation errors after that actor has sampled its pose.
    return (): never => {
      throw error;
    };
  }
}
