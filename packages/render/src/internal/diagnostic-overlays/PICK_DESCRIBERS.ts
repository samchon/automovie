import type { IAutoMovieInspectionPickHit } from "@automovie/interface";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import type { IPickedBone } from "./IPickedBone";
import { boneAt } from "./boneAt";

/** What every scene tells of a hit, whoever built it, in reading order. */
export const PICK_DESCRIBERS: readonly IAutoMovieRenderPickDescriber[] = [
  {
    id: "node",
    describe: ({
      node,
    }: IAutoMovieRenderPickDescriber.IHit): IAutoMovieInspectionPickHit.IAttribute[] =>
      node === "" ? [] : [{ id: "node", label: "node", value: node }],
  },
  {
    id: "instance",
    describe: ({
      instance,
    }: IAutoMovieRenderPickDescriber.IHit): IAutoMovieInspectionPickHit.IAttribute[] =>
      instance === undefined
        ? []
        : [{ id: "instance", label: "instance", value: instance }],
  },
  {
    id: "bone",
    describe: (
      hit: IAutoMovieRenderPickDescriber.IHit,
    ): IAutoMovieInspectionPickHit.IAttribute[] => {
      const bone: IPickedBone | null = boneAt(hit);
      return bone === null
        ? []
        : [
            { id: "bone", label: "bone", value: bone.name },
            { id: "bone.weight", label: "bone weight", value: bone.weight },
          ];
    },
  },
  {
    id: "material",
    describe: ({
      material: { name, type },
    }: IAutoMovieRenderPickDescriber.IHit): IAutoMovieInspectionPickHit.IAttribute[] => [
      ...(name === "" ? [] : [{ id: "material", label: "material", value: name }]),
      { id: "material.type", label: "material type", value: type },
    ],
  },
];
