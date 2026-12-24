import {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinKeys,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutput,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { prepareFill } from "../vessel-drawing/prepareFill";
import { prepareStream } from "../vessel-drawing/prepareStream";
import type { IDrivenNumber } from "./IDrivenNumber";
import type { IRigOutputs } from "./IRigOutputs";
import { morphTargetDriversOf } from "./morphTargetDriversOf";
import { prepareLightNumbers } from "./prepareLightNumbers";
import { prepareMaterialNumbers } from "./prepareMaterialNumbers";
import { skinScaleTarget } from "./skinScaleTarget";

/**
 * Bind what a rig moves of a model beside its links, and return what writes one pose.
 *
 * A morph target with a `weight` follows the coordinates that it names. Any other output follows
 * the channels: a channel moves the outputs that the model states for it, and one without any
 * moves every morph target and every sink that has its id. A target has it when the names are
 * equal, or else when they differ in the case of their letters alone. What several channels add to
 * one output is summed over what it is at rest. A sink that does not list its names gets every
 * name, and none counts as shown by it.
 *
 * A stated output that the model or the rig does not have moves nothing, and the object of the
 * model carries the fault `output-unbound`.
 *
 * The contents of a vessel are drawn for where the vessel stands when a pose is written.
 *
 * @param poser The rig whose poses are written, with the reader of its named values.
 * @param own Takes the shapes that are made here and have to be released with the model.
 */
export function prepareRigOutputs(
  model: Pick<IAutoMovieRenderModelObject, "object" | "parts" | "outputs" | "materials" | "lights" | "expressionTargets">,
  poser: Pick<AutoMovieGeometryRigPoseOperations.IRigPoser, "rig" | "valueOf">,
  own?: (resource: IOwnedResource) => void,
): IRigOutputs {
  const { object, expressionTargets = [], outputs: stated = [] }: typeof model = model;
  const { coordinates }: AutoMovieGeometryRigPoseOperations.INumberedRig = poser.rig;
  const channels: readonly (readonly [id: string, number: number])[] = coordinates.flatMap(
    ({ of, motion }, i) => motion === "channel" ? [[of, i] as const] : [],
  );
  const numbers: ReadonlyMap<string, number> = new Map(channels);
  const named: ReadonlySet<string> = new Set(stated.map(({ channel }): string => channel));
  const shown: Set<number> = new Set();
  /** The outputs that something of the model takes. */
  const bound: Set<IAutoMovieModelOutput> = new Set();
  /** What the channels of some outputs add, over what the output is at rest. */
  function sum(those: readonly IAutoMovieModelOutput[], rest: number): Read {
    const shares: readonly AutoMovieGeometrySkinKeys.IShare[] = those.flatMap(({ channel, factor }) => {
      const number: number | undefined = numbers.get(channel);
      return number === undefined ? [] : [{ channel: number, factor }];
    });
    return ({ values }): number => shares.reduce(
      (total, { channel, factor }): number => total + factor * values[channel]!,
      rest,
    );
  }
  function bind(those: readonly IAutoMovieModelOutput[]): void {
    for (const output of those) {
      const number: number | undefined = numbers.get(output.channel);
      if (number === undefined) continue;
      bound.add(output);
      shown.add(number);
    }
  }

  const shapes: IShape[] = [];
  /** The targets that nothing moves. */
  const idle: { readonly influences: number[]; readonly index: number }[] = [];
  object.traverse((node: THREE.Object3D): void => {
    if (!isMesh(node) || !node.morphTargetDictionary || !node.morphTargetInfluences) return;
    const { morphTargetDictionary: dictionary, morphTargetInfluences: influences } = node;
    const weighed: ReadonlyMap<string, IAutoMovieMeshMorphTarget["weight"]> = new Map(
      (morphTargetDriversOf(node) ?? []).map(({ name, weight }) => [name, weight]),
    );
    const names: readonly string[] = Object.keys(dictionary);
    const shares: readonly (readonly AutoMovieGeometrySkinKeys.IShare[])[] =
      AutoMovieGeometrySkinKeys.listShares(names, poser.rig, stated);
    const moved: { readonly at: number; readonly index: number }[] = [];
    for (const [at, name] of names.entries()) {
      const index: number = dictionary[name]!;
      const weight: IAutoMovieMeshMorphTarget["weight"] = weighed.get(name);
      if (!weight && shares[at]!.length === 0) {
        idle.push({ influences, index });
        continue;
      }
      moved.push({ at, index });
      if (weight)
        for (const { coordinate } of weight.factors) {
          const number: number = AutoMovieGeometryRigPoseOperations.findRigNumber(coordinates, coordinate);
          if (coordinates[number]?.motion === "channel") shown.add(number);
        }
      else {
        for (const { channel } of shares[at]!) shown.add(channel);
        bind(stated.filter(({ to }): boolean => targetOf(to) === name));
      }
    }
    if (moved.length === 0) return;
    const weigh: (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => number[] = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(
      names.map((name) => ({ name, weight: weighed.get(name) })),
      poser,
      stated,
    );
    shapes.push({
      influences,
      moved,
      write: (posed): void => {
        const weights: readonly number[] = weigh(posed);
        for (const { at, index } of moved) influences[index] = weights[at]!;
      },
    });
  });

  const outputs: { readonly read: Read; readonly write: (value: number) => void }[] = [];
  /** What drives each output that is a number. */
  const written: Map<string, IAutoMovieModelOutput[]> = new Map();
  for (const output of stated) {
    if (output.to.type === "morph" || !numbers.has(output.channel)) continue;
    const key: string = JSON.stringify(output.to);
    written.set(key, [...(written.get(key) ?? []), output]);
  }
  const numberOf: ReturnType<typeof prepareNumbers> = prepareNumbers(model, own);
  for (const those of written.values()) {
    const number: IDrivenNumber | null = numberOf(those[0]!.to);
    if (!number) continue;
    const rest: number | undefined = those.find((one): boolean => one.rest !== undefined)?.rest;
    bind(those);
    outputs.push({ write: number.write, read: sum(those, rest ?? number.rest) });
  }

  for (const sink of expressionTargets) {
    const names: ReadonlySet<string> = new Set([
      ...channels.flatMap(([id]): readonly string[] => named.has(id) ? [] : [id]),
      ...stated.flatMap(({ channel, to }): readonly string[] =>
        to.type === "morph" && numbers.has(channel) ? [to.target] : []),
    ]);
    for (const name of names) {
      if (sink.names && !sink.names.has(name)) continue;
      const those: readonly IAutoMovieModelOutput[] = stated.filter(
        ({ to }): boolean => to.type === "morph" && to.target === name,
      );
      const same: number | undefined = named.has(name) ? undefined : numbers.get(name);
      if (sink.names) {
        bind(those);
        if (same !== undefined) shown.add(same);
      }
      const added: Read = sum(those, 0);
      outputs.push({
        write: (value): void => sink.setExpressionValue(name, value),
        read: (posed): number => added(posed) + (same === undefined ? 0 : posed.values[same]!),
      });
    }
  }

  clearDrawFaults(object, "output-unbound");
  const lost: readonly IAutoMovieModelOutput[] = stated.filter(
    (output): boolean => !bound.has(output),
  );
  if (lost.length) setDrawFault(object, {
    code: "output-unbound",
    message: `Of the model "${object.name}" these outputs move nothing, because the rig has no such channel or the model has no such output: ${lost.map(({ channel, to }): string => `"${channel}" to ${JSON.stringify(to)}`).join(", ")}.`,
  });
  return {
    shown,
    rest: (): void => {
      for (const { influences, index } of idle) influences[index] = 0;
    },
    write: (posed): void => {
      for (const { write } of shapes) write(posed);
      for (const { read, write } of outputs) write(read(posed));
    },
    during: (posed, run): ReturnType<typeof run> => {
      const drawn: readonly (readonly number[])[] = shapes.map(({ influences }) => influences.slice());
      for (const { write } of shapes) write(posed);
      try {
        return run();
      } finally {
        for (const [i, { influences, moved }] of shapes.entries())
          for (const { index } of moved) influences[index] = drawn[i]![index]!;
      }
    },
  };
}

/** The morph targets of one mesh that the rig moves. */
interface IShape {
  readonly influences: number[];

  /** Place of each among the names of the mesh, and in its influences. */
  readonly moved: readonly { readonly at: number; readonly index: number }[];

  readonly write: (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => void;
}

/** Reads a number off a pose. */
type Read = (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => number;

/** The morph target that an output moves, or `null` when it moves something else. */
function targetOf(to: IAutoMovieModelOutput["to"]): string | null {
  if (to.type === "morph") return to.target;
  return to.type === "scale" ? skinScaleTarget(to) : null;
}

/** Find the number that an output moves, or `null` when the model has none or a morph target stands for it. */
function prepareNumbers(
  { parts, materials, lights = [] }: Pick<IAutoMovieRenderModelObject, "parts" | "materials" | "lights">,
  own?: (resource: IOwnedResource) => void,
): (to: IAutoMovieModelOutput["to"]) => IDrivenNumber | null {
  // Two numbers of one material or light are drawn together.
  const surfaces: ReadonlyMap<string, ReturnType<typeof prepareMaterialNumbers>> = new Map(
    [...(materials ?? [])].map(([id, material]) => [id, prepareMaterialNumbers(material)]),
  );
  const lamps: ReadonlyMap<string, ReturnType<typeof prepareLightNumbers>> = new Map(
    lights.map((light) => [light.stated.id, prepareLightNumbers(light)]),
  );
  return (to): IDrivenNumber | null => {
    if (to.type === "material")
      return surfaces.get(to.material)?.(to.property) ?? null;
    if (to.type === "light") return lamps.get(to.light)?.(to.property) ?? null;
    if (to.type === "morph") return null;
    const part: THREE.Object3D | undefined = parts.get(to.part);
    if (!part || (isMesh(part) && isAutoMovieSkinnedMesh(part))) return null;
    if (to.type === "fill") return isMesh(part) ? prepareFill(to, part, own) : null;
    if (to.type === "stream") return isMesh(part) ? prepareStream(to, part, own) : null;
    const { scale }: THREE.Object3D = part;
    const { [to.axis]: rest }: THREE.Vector3 = scale;
    return {
      rest: 1,
      write: (value): void => {
        scale[to.axis] = rest * value;
        if (!part.matrixAutoUpdate) part.updateMatrix();
      },
    };
  };
}
