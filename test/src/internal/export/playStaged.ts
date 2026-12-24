import type {
  AutoMovieCompilerSide,
  IAutoMovieExportSource,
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

import type { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import type { IPlayedModel } from "./IPlayedModel";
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
  return {
    ...one,
    clip(): IAutoMovieExportSource.IClip {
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
      return exported.value;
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

    /** The joints that carry its parts. Absent, the links of the model's rig show the body. */
    readonly joints?: IAutoMovieModelProducts["joints"];

    /** Seconds that have to be keys beside those in which the motion may turn. */
    readonly times?: readonly number[];

    /** Seconds from the start to show. Absent, all of them. */
    readonly duration?: number;
  }

  /** The moving model. */
  export interface IPlayed extends IPlayedModel {
    /** Make the clip of a production. */
    clip(): IAutoMovieExportSource.IClip;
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
