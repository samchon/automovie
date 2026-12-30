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
 * The contents of a vessel are drawn for where the vessel stands when a pose is written, under
 * the free fall that is given with the pose.
 *
 * @param poser The rig whose poses are written, with the reader of its named values.
 * @param own Takes the shapes that are made here and have to be released with the model.
 */
export function prepareRigOutputs(
  model: Pick<IAutoMovieRenderModelObject, "object" | "parts" | "outputs" | "materials" | "lights" | "expressionTargets">,
  poser: Pick<AutoMovieGeometryRigPoseOperations.IRigPoser, "rig" | "valueOf"> &
    Partial<Pick<AutoMovieGeometryRigPoseOperations.IPreparedRigPoser, "numberOf">>,
  own?: (resource: IOwnedResource) => void,
): IRigOutputs {
  const { object, expressionTargets = [], outputs: stated = [] }: typeof model = model;
  const { coordinates }: AutoMovieGeometryRigPoseOperations.INumberedRig = poser.rig;
  const coordinateOf = poser.numberOf ??
    AutoMovieGeometryRigPoseOperations.prepareRigNumbers(coordinates);
  const channels: readonly (readonly [id: string, number: number])[] = coordinates.flatMap(
    ({ of, motion }, i) => motion === "channel" ? [[of, i] as const] : [],
  );
  const numbers: ReadonlyMap<string, number> = new Map(channels);
  const named: ReadonlySet<string> = new Set(
    stated.map(({ channel }): string => channel),
  );
  const shown: Set<number> = new Set();
  /** The outputs that something of the model takes. */
  const bound: Set<IAutoMovieModelOutput> = new Set();
  /** What the channels of some outputs add, over what the output is at rest. */
  function sum(those: readonly IAutoMovieModelOutput[], rest: number): Read {
    const shares: readonly AutoMovieGeometrySkinKeys.IShare[] = those.flatMap(
      ({ channel, factor }) => {
        const number: number | undefined = numbers.get(channel);
        return number === undefined ? [] : [{ channel: number, factor }];
      },
    );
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

  const sharesOf: ReturnType<typeof AutoMovieGeometrySkinKeys.prepareShares> =
    AutoMovieGeometrySkinKeys.prepareShares(poser.rig, stated);
  const byTarget: Map<string, IAutoMovieModelOutput[]> = new Map();
  for (const output of stated) {
    const name: string | null = targetOf(output.to);
    if (name === null) continue;
    const group: IAutoMovieModelOutput[] | undefined = byTarget.get(name);
    if (group === undefined) byTarget.set(name, [output]);
    else group.push(output);
  }
  /** Distinct morph targets weighed once per pose and scattered to every mesh that carries them. */
  const uniqueTargets: {
    readonly name: string;
    readonly weight: IAutoMovieMeshMorphTarget["weight"];
  }[] = [];
  const uniqueShares: (readonly AutoMovieGeometrySkinKeys.IShare[])[] = [];
  const targetSlots: Map<string, number> = new Map();
  const shapeWrites: {
    readonly influences: number[];
    readonly entries: readonly { readonly source: number; readonly index: number }[];
  }[] = [];
  /** The targets that nothing moves. */
  const idle: { readonly influences: number[]; readonly index: number }[] = [];
  object.traverse((node: THREE.Object3D): void => {
    if (
      !isMesh(node) || !node.morphTargetDictionary || !node.morphTargetInfluences
    )
      return;
    const { morphTargetDictionary: dictionary, morphTargetInfluences: influences } = node;
    const weighed: ReadonlyMap<string, IAutoMovieMeshMorphTarget["weight"]> = new Map(
      (morphTargetDriversOf(node) ?? []).map(({ name, weight }) => [name, weight]),
    );
    const names: readonly string[] = Object.keys(dictionary);
    const shares: readonly (readonly AutoMovieGeometrySkinKeys.IShare[])[] =
      sharesOf(names);
    const entries: { readonly source: number; readonly index: number }[] = [];
    for (const [at, name] of names.entries()) {
      const index: number = dictionary[name]!;
      const weight: IAutoMovieMeshMorphTarget["weight"] = weighed.get(name);
      const contributions: readonly AutoMovieGeometrySkinKeys.IShare[] = shares[at]!;
      if (!weight && contributions.length === 0) {
        idle.push({ influences, index });
        continue;
      }
      // An exact spelling on this mesh can suppress a fallback on this mesh alone.
      const key: string = weight === undefined
        ? `c:${JSON.stringify([name, contributions])}`
        : `w:${JSON.stringify([name, weight])}`;
      let source: number | undefined = targetSlots.get(key);
      if (source === undefined) {
        source = uniqueTargets.length;
        targetSlots.set(key, source);
        uniqueTargets.push({ name, weight });
        uniqueShares.push(contributions);
        if (weight)
          for (const { coordinate } of weight.factors) {
            const number: number = coordinateOf(coordinate);
            if (coordinates[number]?.motion === "channel") shown.add(number);
          }
        else {
          for (const { channel } of contributions) shown.add(channel);
          bind(byTarget.get(name) ?? []);
        }
      }
      entries.push({ source, index });
    }
    if (entries.length > 0) shapeWrites.push({ influences, entries });
  });
  const weighAll:
    | ((posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => number[])
    | undefined = uniqueTargets.length > 0
      ? AutoMovieGeometryRigPoseOperations.prepareSharedWeights(
          uniqueTargets,
          poser.valueOf,
          uniqueShares,
        )
      : undefined;

  const outputs: { readonly read: Read; readonly write: IDrivenNumber["write"] }[] = [];
  /** What drives each output that is a number. */
  const written: Map<string, IAutoMovieModelOutput[]> = new Map();
  for (const output of stated) {
    if (output.to.type === "morph" || !numbers.has(output.channel)) continue;
    const key: string = JSON.stringify(output.to);
    let list: IAutoMovieModelOutput[] | undefined = written.get(key);
    if (list === undefined) {
      list = [];
      written.set(key, list);
    }
    list.push(output);
  }
  const numberOf: ReturnType<typeof prepareNumbers> | undefined =
    written.size > 0 ? prepareNumbers(model, own) : undefined;
  for (const those of written.values()) {
    const number: IDrivenNumber | null = numberOf!(those[0]!.to);
    if (!number) continue;
    const rest: number | undefined = those.find(
      (one): boolean => one.rest !== undefined,
    )?.rest;
    bind(those);
    outputs.push({
      write: number.write,
      read: sum(those, rest ?? number.rest),
    });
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
      const same: number | undefined = named.has(name)
        ? undefined
        : numbers.get(name);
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
    falls: [...bound].some(
      ({ to }): boolean => to.type === "fill" || to.type === "stream",
    ),
    write: (posed, gravity): void => {
      if (weighAll !== undefined) {
        const weights: readonly number[] = weighAll(posed);
        for (const { influences, entries } of shapeWrites)
          for (const { source, index } of entries)
            influences[index] = weights[source]!;
      }
      for (const { read, write } of outputs) write(read(posed), gravity);
    },
  };
}

/** Reads a number off a pose. */
type Read = (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => number;

/** The morph target that an output moves, or `null` when it moves something else. */
function targetOf(to: IAutoMovieModelOutput["to"]): string | null {
  if (to.type === "morph") return to.target;
  return to.type === "scale" ? AutoMovieGeometrySkinKeys.scaleTarget(to) : null;
}

/** Find the number that an output moves, or `null` when the model has none or a morph target stands for it. */
function prepareNumbers(
  { parts, materials, lights = [] }: Pick<IAutoMovieRenderModelObject, "parts" | "materials" | "lights">,
  own?: (resource: IOwnedResource) => void,
): (to: IAutoMovieModelOutput["to"]) => IDrivenNumber | null {
  // Two numbers of one material or light share one lazily prepared state.
  const surfaces: Map<string, ReturnType<typeof prepareMaterialNumbers> | null> =
    new Map();
  const lamps: Map<string, ReturnType<typeof prepareLightNumbers> | null> =
    new Map();
  let lightsById: Map<string, IAutoMovieRenderModelObject.ILight> | undefined;
  function surfaceOf(
    id: string,
  ): ReturnType<typeof prepareMaterialNumbers> | null {
    if (surfaces.has(id)) return surfaces.get(id)!;
    const material: IAutoMovieRenderModelObject.IMaterial | undefined =
      materials?.get(id);
    const prepared: ReturnType<typeof prepareMaterialNumbers> | null =
      material === undefined ? null : prepareMaterialNumbers(material);
    surfaces.set(id, prepared);
    return prepared;
  }
  function lampOf(id: string): ReturnType<typeof prepareLightNumbers> | null {
    if (lamps.has(id)) return lamps.get(id)!;
    if (lightsById === undefined) {
      lightsById = new Map();
      for (const light of lights) lightsById.set(light.stated.id, light);
    }
    const light: IAutoMovieRenderModelObject.ILight | undefined =
      lightsById.get(id);
    const prepared: ReturnType<typeof prepareLightNumbers> | null =
      light === undefined ? null : prepareLightNumbers(light);
    lamps.set(id, prepared);
    return prepared;
  }
  return (to): IDrivenNumber | null => {
    if (to.type === "material")
      return surfaceOf(to.material)?.(to.property) ?? null;
    if (to.type === "light") return lampOf(to.light)?.(to.property) ?? null;
    if (to.type === "morph") return null;
    const part: THREE.Object3D | undefined = parts.get(to.part);
    if (!part || (isMesh(part) && isAutoMovieSkinnedMesh(part))) return null;
    if (to.type === "fill")
      return isMesh(part) ? prepareFill(to, part, own) : null;
    if (to.type === "stream")
      return isMesh(part) ? prepareStream(to, part, own) : null;
    const { scale }: THREE.Object3D = part;
    const { [to.axis]: rest }: THREE.Vector3 = scale;
    let lastScale: number = Number.NaN;
    return {
      rest: 1,
      write: (value): void => {
        const next: number = rest * value;
        if (Object.is(next, lastScale)) return;
        lastScale = next;
        scale[to.axis] = next;
        if (!part.matrixAutoUpdate) part.updateMatrix();
      },
    };
  };
}
