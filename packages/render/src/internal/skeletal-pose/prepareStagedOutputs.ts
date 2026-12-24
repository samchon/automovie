import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type {
  AutoMovieMorphTargetDriverFactor,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutput,
  IAutoMovieResolvedJointAngles,
  IAutoMovieResolvedRig,
  IAutoMovieRestFrame,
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
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactMesh } from "./IContactMesh";
import type { IDrivenNumber } from "./IDrivenNumber";
import type { IStagedJoint } from "./IStagedJoint";
import type { IStagedOutputs } from "./IStagedOutputs";
import { morphTargetDriversOf } from "./morphTargetDriversOf";
import { prepareLightNumbers } from "./prepareLightNumbers";
import { prepareMaterialNumbers } from "./prepareMaterialNumbers";
import { prepareStagedAngles } from "./prepareStagedAngles";
import { skinScaleTarget } from "./skinScaleTarget";

/**
 * Bind the channels of a rig and the shapes that follow its joints to the outputs
 * of a model, and return what writes one sample.
 *
 * A channel moves the outputs that the model states for it. One without any drives every
 * morph target and every sink that has its id. A target has it when the names are equal,
 * or else when they differ in the case of their letters alone. What several channels add
 * to one output is summed over what it is at rest. A target that nothing drives is
 * written once, as 0. A sink that does not list its names gets every name, and none
 * counts as shown by it.
 *
 * A stated output that the model or the rig does not have moves nothing, and the object
 * of the model carries the fault `output-unbound`.
 *
 * A shape that follows a joint is read from the angle of that joint, whatever the
 * coordinates are that the rig turns it by.
 *
 * The contents of a vessel are drawn for where the vessel stands when a sample is written.
 *
 * @param own Takes the shapes that are made here and have to be released with the model.
 */
export function prepareStagedOutputs(
  model: Pick<IAutoMovieRenderModelObject, "object" | "parts" | "outputs" | "materials" | "lights" | "expressionTargets">,
  rig: IAutoMovieResolvedRig,
  joints: readonly IStagedJoint[],
  rests: Readonly<Record<string, IAutoMovieRestFrame | undefined>>,
  own?: (resource: IOwnedResource) => void,
): IStagedOutputs {
  const { object, expressionTargets = [] }: Pick<IAutoMovieRenderModelObject, "object" | "expressionTargets"> = model;
  const channels: readonly (readonly [id: string, number: number])[] = rig.coordinates.flatMap(
    ({ of, motion }, i) => motion === "channel" ? [[of, i] as const] : [],
  );
  const numbers: ReadonlyMap<string, number> = new Map(channels);
  const shown: Set<number> = new Set();

  const stated: readonly IAutoMovieModelOutput[] = model.outputs ?? [];
  const named: ReadonlySet<string> = new Set(stated.map(
    ({ channel }): string => channel,
  ));
  /** The outputs that something of the model takes. */
  const bound: Set<IAutoMovieModelOutput> = new Set();
  function sharesOf(
    those: readonly IAutoMovieModelOutput[],
  ): readonly IStagedOutputs.IShare[] {
    return those.flatMap((output): readonly IStagedOutputs.IShare[] => {
      const channel: number | undefined = numbers.get(output.channel);
      if (channel === undefined) return [];
      bound.add(output);
      shown.add(channel);
      return [{ channel, factor: output.factor }];
    });
  }
  /** What drives an output, by its name among the names of its owner. */
  function driving(
    name: string,
    names: ReadonlySet<string>,
  ): readonly IStagedOutputs.IShare[] {
    const same: readonly number[] = channels
      .filter(([id]): boolean => !named.has(id) &&
        (id === name || (!names.has(id) && id.toLowerCase() === name.toLowerCase())))
      .map(([, number]): number => number);
    for (const number of same) shown.add(number);
    return [
      ...sharesOf(stated.filter(({ to }): boolean => targetOf(to) === name)),
      ...same.map((channel): IStagedOutputs.IShare => ({ channel, factor: 1 })),
    ];
  }
  function sum(shares: readonly IStagedOutputs.IShare[], rest: number = 0): Read {
    return (values): number => shares.reduce(
      (total, { channel, factor }): number => total + factor * values[channel]!,
      rest,
    );
  }

  const turns: ((frames: Float64Array) => IAutoMovieResolvedJointAngles)[] = [];
  /** Place among `turns` of each joint that some shape follows, -1 without such angles. */
  const places: Map<string, number> = new Map();
  function placeOf(bone: string): number {
    const known: number | undefined = places.get(bone);
    if (known !== undefined) return known;
    const joint: IStagedJoint | undefined = joints.find(
      ({ id }): boolean => id === bone,
    );
    const turn: ReturnType<typeof prepareStagedAngles> = joint
      ? prepareStagedAngles(rig, joint, rests[bone])
      : null;
    const place: number = turn ? turns.push(turn) - 1 : -1;
    places.set(bone, place);
    return place;
  }
  function factor(
    declared: AutoMovieMorphTargetDriverFactor,
    names: ReadonlySet<string>,
  ): Read {
    const curve: (value: number) => number = AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(
      declared.curve,
    );
    if (declared.type === "expression") {
      const weight: Read = sum(driving(declared.target, names));
      return (values, angles): number => curve(weight(values, angles));
    }
    const place: number = placeOf(declared.bone);
    const { axis } = declared;
    // A joint that does not turn about this axis reads 0, as the driver states.
    return place === -1
      ? (): number => curve(0)
      : (_, angles): number => curve(angles[place]![axis]);
  }

  const outputs: { readonly read: Read; readonly write: (value: number) => void }[] = [];
  /** The targets that channels weigh, which a skin reads before it is solved. */
  const weighed: { readonly read: Read; readonly influences: number[]; readonly index: number }[] = [];
  object.traverse((node: THREE.Object3D): void => {
    if (
      !isMesh(node) || !node.morphTargetDictionary || !node.morphTargetInfluences
    )
      return;
    const { morphTargetDictionary: dictionary, morphTargetInfluences: influences } = node;
    const drivers: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[] = morphTargetDriversOf(node) ?? [];
    const names: ReadonlySet<string> = new Set(Object.keys(dictionary));
    for (const [name, index] of Object.entries(dictionary)) {
      const driver: IAutoMovieMeshMorphTarget["driver"] = drivers.find((
        item,
      ): boolean => item.name === name)?.driver;
      function write(value: number): void {
        influences[index] = value;
      }
      if (driver) {
        // The solver of a skin sets the targets that follow its joints itself.
        if ((node as IContactMesh)[CONTACT_BINDING] !== undefined) continue;
        const factors: readonly Read[] = driver.factors.map((one): Read => factor(one, names));
        outputs.push({ write, read: (values, angles): number => factors.reduce((
          product,
          read,
        ): number => product * read(values, angles), 1) });
        continue;
      }
      const shares: readonly IStagedOutputs.IShare[] = driving(name, names);
      if (!shares.length) {
        write(0);
        continue;
      }
      const read: Read = sum(shares);
      outputs.push({ write, read });
      weighed.push({ read, influences, index });
    }
  });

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
    const rest: number | undefined = those.find((one): boolean => one.rest !== undefined)?.rest;
    if (number)
      outputs.push({ write: number.write, read: sum(sharesOf(those), rest ?? number.rest) });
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
      const own: number | undefined = named.has(name) ? undefined : numbers.get(name);
      if (sink.names) {
        sharesOf(those);
        if (own !== undefined) shown.add(own);
      }
      outputs.push({
        write: (value): void => sink.setExpressionValue(name, value),
        read: sum([
          ...(own === undefined ? [] : [{ channel: own, factor: 1 }]),
          ...those.flatMap(({ channel, factor }): readonly IStagedOutputs.IShare[] => {
            const number: number | undefined = numbers.get(channel);
            return number === undefined ? [] : [{ channel: number, factor }];
          }),
        ]),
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
    silent: channels.filter(([, number]): boolean => !shown.has(number)).map(
      ([id]): string => id,
    ),
    write: ({ frames, values }): void => {
      const angles: readonly IAutoMovieResolvedJointAngles[] = turns.map(
        (turn): IAutoMovieResolvedJointAngles => turn(frames),
      );
      for (const { read, write } of outputs) write(read(values, angles));
    },
    during: (values, run): ReturnType<typeof run> => {
      const drawn: readonly number[] = weighed.map(
        ({ influences, index }): number => influences[index]!,
      );
      for (const { read, influences, index } of weighed)
        influences[index] = read(values, []);
      try {
        return run();
      } finally {
        for (const [i, { influences, index }] of weighed.entries())
          influences[index] = drawn[i]!;
      }
    },
    channelsOf: driving,
  };
}

/** Reads a number off the values of all coordinates and the angles of the joints that a shape follows. */
type Read = (
  values: Float64Array,
  angles: readonly IAutoMovieResolvedJointAngles[],
) => number;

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
