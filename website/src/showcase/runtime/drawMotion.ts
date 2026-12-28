import type { IAutoMovieErrorBase, IAutoMovieStagedBody } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import {
  AutoMovieRenderBody,
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderBody,
  type IAutoMovieRenderBodyBinding,
} from "@automovie/render";
import * as THREE from "three";

import { lightSubject } from "../../stage/lightSubject";
import type { IPreparedMotion } from "./IPreparedMotion";
import { collectMotion, type Take } from "./collectMotion";

/** One example as three.js objects that stand in the pose of any second. */
export interface IDrawnMotion {
  readonly findings: readonly IAutoMovieErrorBase[];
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
export function drawMotion(prepared: IPreparedMotion): IDrawnMotion {
  return collectMotion((take, findings) => draw(prepared, take, findings), prepared.findings).value;
}

function draw({ motion, drawings }: IPreparedMotion, take: Take, findings: readonly IAutoMovieErrorBase[]): IDrawnMotion {
  const scene = new THREE.Scene();
  const release: (() => void)[] = [];
  function dispose(): void {
    AutoMovieRenderSceneResource.reportRetirement(release.splice(0).reverse());
  }
  try {
    const reader = take(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const players = motion.bodies.map((body, index) => {
      const drawing = drawings.get(body.id) ?? take(AutoMovieRenderBody.solids(body.rig));
      const binding = bind(body, drawing, release);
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
    return { scene, duration: motion.interval.end, place, dispose, findings };
  } catch (error) {
    dispose();
    throw error;
  }
}

/** Bind one body to its model. */
function bind(
  { rig }: IAutoMovieStagedBody,
  { model, joints }: IPreparedMotion.IDrawing | IAutoMovieRenderBody.ISolids,
  release: (() => void)[],
): IAutoMovieRenderBodyBinding {
  const template = AutoMovieRenderPreparedModel.prepare(model);
  release.push(() => template.dispose());
  const instance = template.instantiate();
  release.push(() => instance.dispose());
  return instance.bindBody({ rig, joints });
}
