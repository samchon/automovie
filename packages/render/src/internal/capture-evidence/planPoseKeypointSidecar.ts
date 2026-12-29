import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmLayer,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePoseKeypoint,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointMiss,
  IAutoMoviePoseKeypointPlay,
  IAutoMoviePoseKeypointSidecar,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import { statelessFilm } from "../compiler-services/statelessFilm";
import { weighLayers } from "../draw-session/weighLayers";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { shotBeat } from "../production-scheduling/shotBeat";
import { collectPoseMisses } from "./collectPoseMisses";

/**
 * Read every play that each frame mixes, with its weight. What has no key points is left out
 * of its frame and named beside the frames.
 *
 * Validates the delivery crop once and projects every present actor of a compiled
 * view in a single traversal with one camera projection inverse per view (#8251).
 */
export function planPoseKeypointSidecar(
  props: IAutoMoviePlanPoseKeypointSidecarProps,
): IAutoMoviePoseKeypointSidecar {
  const schedule: IAutoMovieCompilerFilm.ISchedule = productionSchedule(
    props.production,
  );
  const checkedCrop: ReturnType<IAutoMovieCompilerFilm["crop"]> =
    statelessFilm().crop(props.crop);
  const resolvedCrop: IAutoMovieDeliveryCrop | null = checkedCrop.success
    ? checkedCrop.value.crop
    : null;
  const misses: IAutoMoviePoseKeypointMiss[] = [];
  const miss = collectPoseMisses(misses);
  const frames: IAutoMoviePoseKeypointFrame[] = schedule.frames.map(
    ({ index: frame }): IAutoMoviePoseKeypointFrame => {
      const read: ReturnType<typeof props.production.frame> = props.production.frame(
        frame,
      );
      if (!read.success) miss(null, frame, read.errors);
      if (read.warnings?.length) miss(null, frame, read.warnings);
      return {
        frame,
        plays: read.value === null
          ? []
          : weighLayers(read.value.picture).map(
              ({ layer, weight }): IAutoMoviePoseKeypointPlay => ({
                entry: layer.entryId,
                beat: shotBeat(layer.view.shotId),
                weight,
                actors: readActors(layer, frame),
              }),
            ),
      };
    },
  );
  function readActors(
    { view }: IAutoMovieFilmLayer,
    frame: number,
  ): IAutoMoviePoseKeypointActor[] {
    const actors: IAutoMoviePoseKeypointActor[] = [];
    const { bodies } = view.staged.motion;
    const sampleBodies = view.staged.sample.bodies;
    if (resolvedCrop === null) {
      for (let body: number = 0; body < bodies.length; ++body) {
        if (sampleBodies[body]!.type === "absent") continue;
        const node: string = bodies[body]!.id;
        miss(node, frame, checkedCrop.errors!);
        if (checkedCrop.warnings?.length) miss(node, frame, checkedCrop.warnings);
      }
      return actors;
    }

    const { camera, projection: p } = view;
    const invRotation = AutoMovieGeometryQuaternion.inverse(camera.rotation);
    const { left, right, bottom, top } = resolvedCrop;
    const width: number = p.right - p.left;
    const height: number = p.top - p.bottom;
    const cropWidth: number = right - left;
    const cropHeight: number = bottom - top;

    for (let body: number = 0; body < bodies.length; ++body) {
      const state: IAutoMovieStagedSampleBody = sampleBodies[body]!;
      if (state.type !== "present") continue;
      const { id: node, rig } = bodies[body]!;
      const links = rig.links;
      const keypoints: IAutoMoviePoseKeypoint[] = new Array(links.length);
      for (let i: number = 0; i < links.length; ++i) {
        const position: IAutoMovieVector3 =
          AutoMovieKinematicsStagedSampling.linkFrame(state, i).position;
        const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
          invRotation,
          AutoMovieGeometryVector3.subtract(position, camera.position),
        );
        const depth: number = -local.z;
        const x: number =
          depth > 0
            ? ((local.x * (p.near / depth) - p.left) / width - left) / cropWidth
            : NaN;
        const y: number =
          depth > 0
            ? ((p.top - local.y * (p.near / depth)) / height - top) / cropHeight
            : NaN;
        keypoints[i] = {
          joint: links[i]!.id,
          x,
          y,
          inFrame:
            depth >= p.near &&
            depth <= p.far &&
            x >= 0 &&
            x <= 1 &&
            y >= 0 &&
            y <= 1,
        };
      }
      actors.push({ node, keypoints });
      if (checkedCrop.warnings?.length) miss(node, frame, checkedCrop.warnings);
    }
    return actors;
  }
  return {
    target: props.production.sequenceId,
    fps: schedule.rate.numerator / schedule.rate.denominator,
    frameCount: frames.length,
    frames,
    misses,
  };
}
