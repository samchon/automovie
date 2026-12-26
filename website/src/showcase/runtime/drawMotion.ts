import type { IAutoMovieErrorBase, IAutoMovieResult, IAutoMovieStagedBody } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import {
  AutoMovieRenderBody,
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderBodyBinding,
} from "@automovie/render";
import * as THREE from "three";

import { lightSubject } from "../../stage/lightSubject";
import type { IPreparedMotion } from "./IPreparedMotion";

/** One example as three.js objects that stand in the pose of any second. */
export interface IDrawnMotion {
  readonly scene: THREE.Scene;

  /** Length of the example, seconds. */
  readonly duration: number;

  /** Put everything where it is at a second. */
  place(second: number): void;

  /** Release every geometry and material. */
  dispose(): void;
}

/**
 * Draw a prepared example.
 *
 * @param prepared What the build wrote.
 * @returns The drawn example at its first second.
 */
export function drawMotion({ motion, drawings }: IPreparedMotion): IDrawnMotion {
  const scene = new THREE.Scene();
  const release: (() => void)[] = [];
  function dispose(): void {
    AutoMovieRenderSceneResource.reportRetirement(release.splice(0).reverse());
  }
  try {
    const reader = taken(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const players = motion.bodies.map((body, index) => {
      const binding = bind(body, drawings.get(body.id), release);
      binding.object.name = body.id;
      scene.add(binding.object);
      return binding.prepare({
        motion, body: index, interval: motion.interval,
        read: (second, side) => reader.read({ second, side }).bodies[index]!,
      });
    });
    lightSubject(scene);
    const place = (second: number): void => {
      const side = second === motion.interval.end ? "left" : "right";
      const { bodies } = reader.read({ second, side });
      players.forEach((player, i) => player.write(bodies[i]!, second, side));
    };
    place(0);
    return { scene, duration: motion.interval.end, place, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

/** The value of a result. The build has already played the example, so a missing one is a fault. */
function taken<T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>): NonNullable<T | F> {
  if (result.value === null || result.value === undefined)
    throw new Error(result.success ? "The example is empty." : result.errors.map(({ reason }) => reason).join("; "));
  return result.value;
}

/** Bind one body to its polygon figure, its model or its solids. */
function bind(
  { rig }: IAutoMovieStagedBody,
  drawing: IPreparedMotion.IDrawing | undefined,
  release: (() => void)[],
): IAutoMovieRenderBodyBinding {
  if (drawing?.type === "polygon") {
    const figure = AutoMovieRenderHumanPolygon.createFigure({
      bones: drawing.bones, humanoid: drawing.humanoid, profile: rig.rig,
    });
    release.push(() => figure.dispose());
    return figure.bindBody({ rig });
  }
  const { model, joints } = drawing ?? taken(AutoMovieRenderBody.solids(rig));
  const template = AutoMovieRenderPreparedModel.prepare(model);
  release.push(() => template.dispose());
  const instance = template.instantiate();
  release.push(() => instance.dispose());
  return instance.bindBody({ rig, joints });
}
