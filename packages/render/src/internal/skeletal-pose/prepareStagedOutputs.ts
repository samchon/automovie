import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type {
  AutoMovieMorphTargetDriverFactor,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedJointAngles,
  IAutoMovieResolvedRig,
  IAutoMovieRestFrame,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { isMesh } from "../three-kinds/isMesh";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactMesh } from "./IContactMesh";
import type { IStagedJoint } from "./IStagedJoint";
import type { IStagedOutputs } from "./IStagedOutputs";
import { morphTargetDriversOf } from "./morphTargetDriversOf";
import { prepareStagedAngles } from "./prepareStagedAngles";

/**
 * Bind the channels of a rig and the shapes that follow its joints to the outputs
 * of a model, and return what writes one sample.
 *
 * A channel drives every morph target and every sink that has its id. A sink that
 * does not list its names gets every channel, and none counts as shown by it. A target
 * has it when the names are equal, or else when they differ in the case of their
 * letters alone. An output that several channels drive gets their sum. A target
 * without a channel is written once, as 0.
 *
 * A shape that follows a joint is read from the angle of that joint, whatever the
 * coordinates are that the rig turns it by.
 *
 * @todo A model does not say which of its outputs a channel drives, such as a
 *   light, a value of a material or the scale of a skin. Once it does, its list
 *   replaces the equal names here.
 */
export function prepareStagedOutputs(
  { object, expressionTargets = [] }: Pick<IAutoMovieRenderModelObject, "object" | "expressionTargets">,
  rig: IAutoMovieResolvedRig,
  joints: readonly IStagedJoint[],
  rests: Readonly<Record<string, IAutoMovieRestFrame | undefined>>,
): IStagedOutputs {
  const channels: readonly (readonly [id: string, number: number])[] = rig.coordinates.flatMap(
    ({ of, motion }, i) => motion === "channel" ? [[of, i] as const] : [],
  );
  const shown: Set<number> = new Set();
  /** Numbers of the channels that drive an output, by its name among the names of its owner. */
  function driving(
    name: string,
    names: ReadonlySet<string>,
  ): readonly number[] {
    const numbers: readonly number[] = channels
      .filter(([id]): boolean => id === name || (!names.has(id) && id.toLowerCase() === name.toLowerCase()))
      .map(([, number]): number => number);
    for (const number of numbers) shown.add(number);
    return numbers;
  }
  function sum(numbers: readonly number[]): Read {
    return (values): number => numbers.reduce(
      (total, number): number => total + values[number]!,
      0,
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
      const numbers: readonly number[] = driving(name, names);
      if (!numbers.length) {
        write(0);
        continue;
      }
      const read: Read = sum(numbers);
      outputs.push({ write, read });
      weighed.push({ read, influences, index });
    }
  });
  for (const sink of expressionTargets) for (const [id, number] of channels) {
    if (sink.names) {
      if (!sink.names.has(id)) continue;
      shown.add(number);
    }
    outputs.push({
      write: (value): void => sink.setExpressionValue(id, value),
      read: (values): number => values[number]!,
    });
  }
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
