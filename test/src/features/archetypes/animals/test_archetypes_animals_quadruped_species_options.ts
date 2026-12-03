import {
  AutoMovieArchetypeDonkey as Donkey,
  AutoMovieArchetypeMule as Mule,
  AutoMovieArchetypePony as Pony,
  AutoMovieArchetypeQuadruped as Quadruped,
} from "@automovie/archetypes";
import type { IAutoMovieModelPart } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

type PonySex = { kind: "pony"; sex: "male" };
type MuleBreed = { kind: "mule"; breed: "shetland" };
type DonkeyBreed = { kind: "donkey"; breed: "shetland" };

type RejectedSpeciesOptions = readonly [
  PonySex extends Quadruped.IParams ? true : false,
  MuleBreed extends Quadruped.IParams ? true : false,
  DonkeyBreed extends Quadruped.IParams ? true : false,
];

/**
 * Keeps species-exclusive options on their actual producer.
 *
 * Scenarios:
 *
 * 1. A pony breed, a mule sex and a donkey ID pass through to their direct
 *    creators. The same seed preserves drawn dimensions and model geometry.
 * 2. Variables with an incompatible breed or sex cannot be assigned to the public
 *    quadruped options.
 */
export function test_archetypes_animals_quadruped_species_options(): void {
  const seed: number = 43;
  const pony: Quadruped.IPonyParams = { kind: "pony", breed: "shetland" };
  const mule: Quadruped.IMuleParams = { kind: "mule", sex: "male" };
  const donkey: Quadruped.IDonkeyParams = { kind: "donkey", id: "donkey" };
  const controls: readonly (readonly [
    ReturnType<typeof Quadruped.create>,
    ReturnType<typeof Quadruped.create>,
  ])[] = [
    [Quadruped.create(pony, seed), Pony.create(pony, seed)],
    [Quadruped.create(mule, seed), Mule.create(mule, seed)],
    [Quadruped.create(donkey, seed), Donkey.create(donkey, seed)],
  ];
  for (const [actual, expected] of controls) {
    TestValidator.equals("seeded identity", actual.id, expected.id);
    TestValidator.equals(
      "drawn part IDs",
      actual.parts.map((part: IAutoMovieModelPart): string => part.id),
      expected.parts.map((part: IAutoMovieModelPart): string => part.id),
    );
    TestValidator.predicate(
      "withers and named trunk match direct creation",
      nclose(
        actual.dimensions.withersHeight!,
        expected.dimensions.withersHeight!,
        0,
      ) &&
        vclose(
          actual.parts.find(
            (part: IAutoMovieModelPart): boolean => part.id === "trunk",
          )!.transform!.translation,
          expected.parts.find(
            (part: IAutoMovieModelPart): boolean => part.id === "trunk",
          )!.transform!.translation,
          0,
        ),
    );
  }
  const rejected: RejectedSpeciesOptions = [false, false, false];
  TestValidator.equals("exclusive options reject structural inputs", rejected, [
    false,
    false,
    false,
  ]);
}
