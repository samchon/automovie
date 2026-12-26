import type {
  IAutoMovieErrorBase,
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import {
  AutoMovieRenderBody,
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderBodyBinding,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import * as THREE from "three";

import { lightSubject } from "../../stage/lightSubject";
import { tokenColor } from "../../stage/tokenColor";
import { collect } from "./collect";
import { type LoadSource, kinds, prepareMarks } from "./marks";
import type { Drawing, ILoads, IPerformance, IReview } from "./types";

export interface IInspection extends IReview {
  readonly relations: readonly { name: string; interval: IAutoMovieMotionInterval }[];
  active(): Int32Array;
  measured(): ILoads | undefined;
}

function bind(
  { rig }: IAutoMovieStagedBody,
  drawing: Drawing | undefined,
  findings: IAutoMovieErrorBase[],
  release: (() => void)[],
): IAutoMovieRenderBodyBinding {
  if (drawing?.type === "polygon") {
    const figure = AutoMovieRenderHumanPolygon.createFigure({
      bones: drawing.bones,
      humanoid: drawing.humanoid,
      profile: rig.rig,
    });
    release.push(() => figure.dispose());
    return figure.bindBody({ rig });
  }
  const { model, joints } = drawing ?? collect(findings, AutoMovieRenderBody.solids(rig));
  const template = AutoMovieRenderPreparedModel.prepare(model);
  release.push(() => template.dispose());
  const instance = template.instantiate();
  release.push(() => instance.dispose());
  for (const errors of template.geometryFindings?.values() ?? []) findings.push(...errors);
  return instance.bindBody({ rig, joints });
}

/** Playback and capture share one prepared reader and the same bindings. */
export function draw(
  data: IPerformance,
  review: (inspection: IInspection) => void,
  close: () => void,
  source?: LoadSource,
): IAutoMovieRenderDrawScene {
  const scene = new THREE.Scene();
  const release: (() => void)[] = [close];
  const findings = [...data.findings];
  const notes = [...data.notes];
  const { motion, events, checks, audit, roles, props } = data;
  const relations = motion?.relations.map(({ statement, interval }) => ({
    name: statement.path.join("/"), interval,
  })) ?? [];
  let current: IAutoMovieStagedSample | undefined;
  let measured: (() => ILoads | undefined) | undefined;
  const inspection: IInspection = {
    findings, events, checks, audit, notes, relations, roles, props,
    active: () => current?.relations ?? new Int32Array(),
    measured: () => measured?.(),
  };
  function dispose(): void {
    if (!release.length) return;
    const detach = scene.children.map((child) => () => { scene.remove(child); });
    AutoMovieRenderSceneResource.reportRetirement([...detach, ...release.splice(0).reverse()]);
  }
  let subject: IAutoMovieRenderDrawScene | undefined;
  try {
    if (motion === null) throw new Error("No motion was returned. Inspect the staging findings.");
    const reader = collect(findings, AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const objects = new Map<string, THREE.Object3D>();
    const players = motion.bodies.map((body, index) => {
      const binding = bind(body, data.drawings.get(body.id), findings, release);
      binding.object.name = body.id;
      objects.set(body.id, binding.object);
      scene.add(binding.object);
      if (binding.bare.length) notes.push(body.id + " has undrawn links: " + binding.bare.join(", "));
      if (binding.silent.length) notes.push(body.id + " has silent channels: " + binding.silent.join(", "));
      return binding.prepare({
        motion, body: index, interval: motion.interval,
        read: (second, side) => reader.read({ second, side }).bodies[index]!,
      });
    });
    const place = (second: number): void => {
      const side = second === motion.interval.end ? "left" : "right";
      const sample = reader.read({ second, side });
      for (let i = 0; i < players.length; ++i) players[i]!.write(sample.bodies[i]!, second, side);
      current = sample;
    };
    lightSubject(scene);
    // A capture host mounts the same scene in a document without the site stylesheet.
    const themed = typeof document !== "undefined" &&
      getComputedStyle(document.documentElement).getPropertyValue("--am-viewport").length > 0;
    scene.background = themed ? tokenColor(document.documentElement, "--am-viewport") : new THREE.Color(0xe9e7e1);
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.02, 100);
    const { eye, target } = data.camera ?? {
      eye: { x: 1.45, y: 1.35, z: 3.3 }, target: { x: 0, y: 0.9, z: 0 },
    };
    camera.position.copy(eye);
    camera.lookAt(target.x, target.y, target.z);
    camera.updateMatrixWorld();
    const marks = prepareMarks({ motion, scene, camera, objects, source, sample: () => current });
    measured = marks.measured;
    subject = {
      scene, camera, durationSeconds: motion.interval.end, fps: 30, width: 1280, height: 720,
      events, instants: events, place, dispose,
      async seek(second) {
        await marks.beforeSeek(second);
        place(second);
      },
      markKinds: kinds,
      prepareMarks: marks.prepare,
      reports: [
        { id: "staging.audit", read: () => audit },
        { id: "staging.findings", read: () => findings },
        { id: "staging.active", read: () => Array.from(inspection.active(), (i) => relations[i]) },
        { id: "staging.loads", read: marks.measured },
        { id: "drawing.notes", read: () => notes },
      ],
    };
    review(inspection);
    return subject;
  } catch (error) {
    AutoMovieRenderSceneResource.reportRetirement(
      subject === undefined ? [() => review(inspection), dispose] : [dispose],
      { error },
    );
    throw error;
  }
}
