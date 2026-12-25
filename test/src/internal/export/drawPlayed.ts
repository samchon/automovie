import type {
  AutoMovieCompilerSide,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigLink,
  IAutoMovieStagedBody,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderExport,
  AutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import type { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import type { IPlayedModel } from "./IPlayedModel";
import { mandatoryTimes } from "./mandatoryTimes";

/**
 * Draw one body of a played staging, whatever its rig is, to compare a file with.
 *
 * The frames are those of the model as the renderer draws it. The export draws a model of its
 * own, so reading one never moves the other.
 */
export function drawPlayed(
  { played, body, model, joints, times = [], duration = played.motion.interval.end }: drawPlayed.IProps,
): drawPlayed.IDrawn {
  const { motion } = played;
  const number: number = motion.bodies.findIndex(
    ({ id }: IAutoMovieStagedBody): boolean => id === body,
  );
  assert.ok(number >= 0, `The motion has no ${body}.`);
  const { rig } = motion.bodies[number]!;
  const drawn = { rig: rig, ...(joints === undefined ? {} : { joints }) };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagedSampleBody => played.read(second, side).bodies[number]!;

  const template: ReturnType<typeof AutoMovieRenderPreparedModel.prepare> = AutoMovieRenderPreparedModel.prepare(
    model,
  );
  const shown: ReturnType<typeof template.instantiate> = template.instantiate();
  const { object, bones, parts } = shown.model;
  const binding: ReturnType<typeof shown.bindBody> = shown.bindBody(drawn);
  // Its declared moments, and every beginning and end of a relation.
  const seconds: readonly number[] = mandatoryTimes(duration, [
    ...motion.instants.flatMap(({ second }): number[] => (second === null ? [] : [second])),
    ...motion.relations.flatMap(({ interval }): number[] => [interval.start, interval.end]),
    ...times,
  ]);
  const one: IPlayedModel = {
    model, duration, times: seconds,
    frames: model.rig
      ? model.rig.rig.links.map(({ id }: IAutoMovieRigLink): string => id)
      : model.parts
        .filter(({ geometry }: IAutoMovieModelPart): boolean => geometry.type !== "mesh" || !geometry.mesh.skin)
        .map(({ id }: IAutoMovieModelPart): string => id),
    read(second: number): IPlayedModel.IFrame {
      const sample: IAutoMovieStagedSampleBody = read(second, second >= duration ? "left" : "right");
      assert.equal(sample.type, "present", `${body} is not there at ${second} s.`);
      binding.write(sample);
      object.updateMatrixWorld(true);
      const root = { translation: vector(object.position), rotation: turn(object.quaternion) };
      if (model.rig)
        return {
          root,
          links: model.rig.rig.links.map(({ id }): Pick<IAutoMovieTransform, "translation" | "rotation"> => {
            const { position, quaternion }: THREE.Object3D = bones.get(id)!;
            return { translation: vector(position), rotation: turn(quaternion) };
          }),
        };
      const back: THREE.Matrix4 = object.matrixWorld.clone().invert();
      return {
        root,
        parts: model.parts.map((
          part: IAutoMovieModelPart,
        ): IAutoMovieModelPart => {
          const node: THREE.Object3D | undefined = parts.get(part.id);
          // What a skin moves has no place of its own.
          if (
            node === undefined || (part.geometry.type === "mesh" && part.geometry.mesh.skin)
          )
            return part;
          const [position, rotation]: readonly [THREE.Vector3, THREE.Quaternion] = [new THREE.Vector3(), new THREE.Quaternion()];
          back.clone().multiply(node.matrixWorld).decompose(position, rotation, new THREE.Vector3());
          return { ...part, transform: { translation: vector(position), rotation: turn(rotation), scale: part.transform?.scale ?? { x: 1, y: 1, z: 1 } } };
        }),
      };
    },
  };
  const performance: drawPlayed.IDrawn["performance"] = {
    id: "take", motion, times: seconds, interval: { start: 0, end: duration },
    read: (second, side): IAutoMovieStagedSample => played.read(second, side),
    subjects: [{ body, model, ...(joints === undefined ? {} : { joints }) }],
  };
  const { request, source } = AutoMovieRenderExport.performance({ ...performance, format: "glb", recipient: "none" });
  const generation: IAutoMovieExportSource.IGeneration = source.acquire(request)!;
  const tracks: number = generation.clips[0]!.channels!.length;
  generation.release();
  return { ...one, performance, tracks };
}

/** What {@link drawPlayed} takes and gives. */
export declare namespace drawPlayed {
  /** One body of a staging that plays, and what draws it. */
  export interface IProps {
    readonly played: sdkPlay.IPlayed;

    /** Id of the body. */
    readonly body: string;

    /** The model that shows it. */
    readonly model: IAutoMovieModel;

    /** The joints that carry its parts. Absent, the links of the model's rig show the body. */
    readonly joints?: IAutoMovieModelProducts["joints"];

    /** Seconds that have to be keys beside those in which the motion may turn. */
    readonly times?: readonly number[];

    /** Seconds from the start to show. Absent, all of them. */
    readonly duration?: number;
  }

  /** The moving model with what the export takes of it. */
  export interface IDrawn extends IPlayedModel {
    /** The body as the one subject of a performance. */
    readonly performance: Omit<AutoMovieRenderExport.IPerformance, "format" | "recipient">;

    /** Channels that the clip of the performance has. */
    readonly tracks: number;
  }
}

function vector(
  { x, y, z }: THREE.Vector3,
): IAutoMovieTransform["translation"] {
  return { x, y, z };
}

function turn({ x, y, z, w }: THREE.Quaternion): IAutoMovieQuaternion {
  return { x, y, z, w };
}
