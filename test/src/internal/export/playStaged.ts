import type {
  AutoMovieCompilerSide,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieStagedBody,
  IAutoMovieStagedSampleBody,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderExport,
  AutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import type { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import type { IPlayedModel } from "./IPlayedModel";
import { playedAccuracy } from "./playedAccuracy";
import { stagedTimes } from "./stagedTimes";

/**
 * Draw one body of a played staging, whatever its rig is, and make the clip that a production
 * exports of it.
 *
 * The frames are those of the model as the renderer draws it. The clip has a drawn model of its
 * own, so reading one never moves the other.
 */
export function playStaged(
  { played, body, model, joints, times = [], duration = played.motion.interval.end }: playStaged.IProps,
): playStaged.IPlayed {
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
  const seconds: readonly number[] = stagedTimes(motion, duration, times);
  const one: IPlayedModel = {
    model, duration, times: seconds,
    read(second: number): IPlayedModel.IFrame {
      const sample: IAutoMovieStagedSampleBody = read(second, second >= duration ? "left" : "right");
      assert.equal(sample.type, "present", `${body} is not there at ${second} s.`);
      binding.write(sample);
      object.updateMatrixWorld(true);
      const root = { translation: vector(object.position), rotation: turn(object.quaternion) };
      if (model.skeleton)
        return { root, joints: model.skeleton.bones.map((
          { bone },
        ): IAutoMovieQuaternion => turn(bones.get(bone)!.quaternion)) };
      const back: THREE.Matrix4 = object.matrixWorld.clone().invert();
      return {
        root,
        parts: model.parts.map((
          part: IAutoMovieModelPart,
        ): IAutoMovieModelPart => {
          const node: THREE.Object3D | undefined = parts.get(part.id);
          // What a skin moves has no place of its own.
          if (
            node === undefined || (part.geometry.type === "mesh" && part.geometry.mesh.partSkin)
          )
            return part;
          const [position, rotation]: readonly [THREE.Vector3, THREE.Quaternion] = [new THREE.Vector3(), new THREE.Quaternion()];
          back.clone().multiply(node.matrixWorld).decompose(position, rotation, new THREE.Vector3());
          return { ...part, transform: { translation: vector(position), rotation: turn(rotation), scale: part.transform?.scale ?? { x: 1, y: 1, z: 1 } } };
        }),
      };
    },
  };
  return {
    ...one,
    clip(bound: number): modelExport.IMeasuredClip {
      const exported = AutoMovieRenderExport.prepareStaged({
        id: "take",
        source: ["model", model.id],
        model,
        target: template.instantiate().model,
        body: drawn,
        motion: {
          motion,
          body: number,
          interval: { start: 0, end: duration },
          read,
        },
        times: seconds,
      });
      if (!exported.success) assert.fail(JSON.stringify(exported.errors));
      const { id, channels, sample } = exported.value;
      return {
        id,
        duration: exported.value.duration,
        channels,
        sample,
        accuracy: playedAccuracy(one, bound),
      };
    },
  };
}

/** What {@link playStaged} takes and gives. */
export declare namespace playStaged {
  /** One body of a staging that plays, and what draws it. */
  export interface IProps {
    readonly played: sdkPlay.IPlayed;

    /** Id of the body. */
    readonly body: string;

    /** The model that shows it. */
    readonly model: IAutoMovieModel;

    /** The joints that carry its parts. Absent, a skeleton shows the body. */
    readonly joints?: IAutoMovieModelProducts["joints"];

    /** Seconds that have to be keys beside those in which the motion may turn. */
    readonly times?: readonly number[];

    /** Seconds from the start to show. Absent, all of them. */
    readonly duration?: number;
  }

  /** The moving model. */
  export interface IPlayed extends IPlayedModel {
    /**
     * Make the clip of a production.
     *
     * @param bound Largest distance in metres of any point from the source.
     */
    clip(bound: number): modelExport.IMeasuredClip;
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
