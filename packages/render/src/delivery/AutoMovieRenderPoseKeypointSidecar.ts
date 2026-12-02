import {
  AutoMovieEngineBeat,
  AutoMovieEngineCamera,
  AutoMovieEngineEditorial,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePlayback,
  AutoMovieEngineProjection,
  AutoMovieEngineScene,
} from "@automovie/engine";
import type {
  IAutoMovieCamera,
  IAutoMovieDeliveryCrop,
  IAutoMovieMotion,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePose,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointSidecar,
  IAutoMovieScene,
  IAutoMovieSceneNode,
  IAutoMovieShot,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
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
    const times: number[] = AutoMovieRenderScrub.frameTimes(props.fps, timeline.runtime);
    if (times.length === 0)
      throw new Error(
        `planPoseKeypointSidecar requires at least one frame; fps ${props.fps} and duration ${timeline.runtime} produced zero frames`,
      );
    const shotById: Map<string, IAutoMovieShot> = new Map(
      props.shots.map((shot: IAutoMovieShot): [string, IAutoMovieShot] => [
        shot.id,
        shot,
      ]),
    );
    const sceneById: Map<string, IAutoMovieScene> = new Map(
      props.scenes.map((scene: IAutoMovieScene): [string, IAutoMovieScene] => [
        scene.id,
        scene,
      ]),
    );
    const lookups: IPoseLookups = {
      motionById: new Map(
        props.motions.map(
          (motion: IAutoMovieMotion): [string, IAutoMovieMotion] => [
            motion.id,
            motion,
          ],
        ),
      ),
      skeletonById: new Map(
        props.skeletons.map(
          (skeleton: IAutoMovieSkeleton): [string, IAutoMovieSkeleton] => [
            skeleton.id,
            skeleton,
          ],
        ),
      ),
      aspect: props.aspect,
      crop: props.crop,
    };
    const stagingByShot: Map<string, IShotStaging | null> = new Map();
    const frames: IAutoMoviePoseKeypointFrame[] = times.map(
      (time: number, frame: number): IAutoMoviePoseKeypointFrame => {
        const sample: IAutoMoviePlaybackLayer =
          AutoMovieEnginePlayback.playbackShownLayer(
            AutoMovieEnginePlayback.playbackLayersAt(props.sequence, timeline, time),
          );
        // sequenceTimeline already threw for any entry whose shot was not
        // provided, so every cursor sample names a known shot.
        const shot: IAutoMovieShot = shotById.get(sample.shot)!;
        let staging: IShotStaging | null | undefined = stagingByShot.get(shot.id);
        if (staging === undefined) {
          staging = stageShot(shot, sceneById);
          stagingByShot.set(shot.id, staging);
        }
        return {
          frame,
          beat: shotBeat(sample.shot),
          actors:
            staging === null ? [] : actorsAt(shot, staging, sample.time, lookups),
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
 * The call-wide lookups every frame's actor projection reads.
 */
interface IPoseLookups {
  motionById: ReadonlyMap<string, IAutoMovieMotion>;
  skeletonById: ReadonlyMap<string, IAutoMovieSkeleton>;
  aspect: number | undefined;
  crop: IAutoMovieDeliveryCrop | undefined;
}

/*
 * A shot's resolved scene, camera and node index, shared by all its frames.
 */
interface IShotStaging {
  scene: IAutoMovieScene;
  camera: IAutoMovieCamera;
  nodeById: ReadonlyMap<string, IAutoMovieSceneNode>;
}

/*
 * Resolve a shot's scene and camera, or null when either is missing.
 */
function stageShot(
  shot: IAutoMovieShot,
  sceneById: ReadonlyMap<string, IAutoMovieScene>,
): IShotStaging | null {
  const scene: IAutoMovieScene | undefined = sceneById.get(shot.scene);
  const camera: IAutoMovieCamera | undefined = scene?.cameras.find(
    (candidate: IAutoMovieCamera): boolean => candidate.id === shot.camera,
  );
  if (scene === undefined || camera === undefined) return null;
  return {
    scene,
    camera,
    nodeById: new Map(
      scene.nodes.map(
        (node: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
          node.id,
          node,
        ],
      ),
    ),
  };
}

/*
 * Project every resolvable performing actor of one shot at a shot-local
 * instant.
 */
function actorsAt(
  shot: IAutoMovieShot,
  staging: IShotStaging,
  time: number,
  lookups: IPoseLookups,
): IAutoMoviePoseKeypointActor[] {
  const actors: IAutoMoviePoseKeypointActor[] = [];
  for (const performance of shot.performances) {
    if (performance.motion === null) continue;
    const motion: IAutoMovieMotion | undefined = lookups.motionById.get(
      performance.motion,
    );
    const node: IAutoMovieSceneNode | undefined = staging.nodeById.get(
      performance.node,
    );
    if (motion === undefined || node === undefined) continue;
    const skeleton: IAutoMovieSkeleton | undefined = lookups.skeletonById.get(
      motion.skeleton,
    );
    if (skeleton === undefined) continue;
    const pose: IAutoMoviePose = AutoMovieEngineMotionSampling.sampleMotion(
      motion,
      Math.max(0, time - performance.startOffset),
    ).pose;
    const fog: IAutoMovieScene["fog"] = staging.scene.fog;
    actors.push({
      node: performance.node,
      keypoints: AutoMovieEngineProjection.resolvePoseKeypoints({
        pose,
        skeleton,
        node,
        camera: staging.camera,
        cameraMotion: shot.cameraMotion,
        time,
        aspect: lookups.aspect,
        crop: lookups.crop,
      }),
      // Spread only when the scene declares fog, so a fogless scene's sidecar
      // carries no `atmosphere` key at all. The depth sample is the actor's
      // world root, its staged placement with the sampled pose root folded
      // in, because the staged placement alone would keep the atmosphere an
      // actor had at frame zero while its clip carries it away.
      ...(fog === undefined || fog === null
        ? {}
        : {
            atmosphere: AutoMovieEngineScene.sceneFogTransmittance(
              fog,
              cameraDepth(
                staging.camera,
                shot.cameraMotion,
                time,
                AutoMovieEngineBeat.foldRoot(node.transform, pose.root)
                  .translation,
              ),
            ),
          }),
    });
  }
  return actors;
}

/*
 * The distance of `point` along the camera's forward axis at `time`, the length
 * the fog is integrated over and what the fog shader interpolates as
 * `vFogDepth`.
 *
 * `projectToNdc` computes that depth as `-localZ` before its perspective
 * divide, so the frustum half-height and aspect, which only scale the discarded
 * `ndcX` and `ndcY`, are passed as 1.
 */
function cameraDepth(
  camera: IAutoMovieCamera,
  cameraMotion: IAutoMovieShot["cameraMotion"],
  time: number,
  point: IAutoMovieVector3,
): number {
  return AutoMovieEngineProjection.projectToNdc(
    AutoMovieEngineCamera.prepareResolveCameraAt(
      camera.transform,
      cameraMotion,
      camera.id,
    )(time),
    point,
    1,
    1,
  ).depth;
}
