import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieAffordance,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A quadruped's entity stands its four feet on the floor, chains each from its
 * shoulder blade or femur, and carries every contact where the model has it.
 *
 * Scenarios:
 *
 * 1. A horse's entity is admitted with four hoof effectors named for its limbs and
 *    a dog's with four paws.
 * 2. Posed at rest at the origin, every sole lies on the floor, its `+Y` pointing
 *    down.
 * 3. A fore chain runs scapula, humerus, radius, cannon, pastern and a hind chain
 *    femur, tibia, cannon, pastern.
 * 4. Every site posed at rest lies at its affordance's frame in the model.
 * 5. A root placed 2 m along `+X` and turned a quarter turn moves every sole
 *    rigidly with it.
 * 6. The link bodies weigh the whole horse, every model part rides exactly one
 *    link, and the model drawn at rest keeps every part where it is.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the effectors, the soles at rest, the chains, the sites' frames and the rigid root placement checked.
 * @evidence contracts/development/testing.md#behavioral-verification Derives real entities from a built horse and dog and poses them through the engine's entity reader.
 * @evidence contracts/development/testing.md#independent-expectations A floor-standing archetype has its origin on the floor, so a sole at rest is at height 0; a half turn about the forward axis sends `+Y` to `-Y`; a site's posed frame is the model's affordance frame; a rigid placement rotates and translates every point alike.
 */
export function test_archetypes_animals_quadruped_entity(): void {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> =
    AutoMovieArchetypeQuadrupedEntity.of(horse);
  TestValidator.equals(
    "a horse stands on four hooves named for its limbs",
    entity.effectors.map(
      (e: IAutoMovieEffector<AutoMovieQuadrupedLink>): [string, string] => [
        e.id,
        e.kind,
      ],
    ),
    [
      ["leftFore", "hoof"],
      ["rightFore", "hoof"],
      ["leftHind", "hoof"],
      ["rightHind", "hoof"],
    ],
  );
  TestValidator.predicate(
    "a dog stands on four paws",
    AutoMovieArchetypeQuadrupedEntity.of(
      AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 1),
    ).effectors.every((e: IAutoMovieEffector): boolean => e.kind === "paw"),
  );

  const prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string> =
    AutoMovieEngineEntity.prepare(entity);
  const atRest: IAutoMovieEntity.IPosed<AutoMovieQuadrupedLink, string> =
    prepared.pose({
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {},
      travels: {},
    });
  TestValidator.predicate(
    "every sole lies on the floor at rest, its +Y down",
    entity.effectors.every((e: IAutoMovieEffector): boolean => {
      const sole: IAutoMovieRigidTransform = atRest.effectors[e.id]!;
      const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        sole.rotation,
        {
          x: 0,
          y: 1,
          z: 0,
        },
      );
      return (
        nclose(sole.position.y, 0, 1e-9) &&
        vclose(up, { x: 0, y: -1, z: 0 }, 1e-9)
      );
    }),
  );
  TestValidator.equals(
    "the chains run from the shoulder blade or femur to the pastern",
    [entity.effectors[0]!.chain, entity.effectors[2]!.chain],
    [
      [
        "leftForeScapula",
        "leftForeHumerus",
        "leftForeRadius",
        "leftForeCannon",
        "leftForePastern",
      ],
      ["leftHindFemur", "leftHindTibia", "leftHindCannon", "leftHindPastern"],
    ],
  );
  TestValidator.predicate(
    "every site lies at its affordance's frame in the model",
    entity.sites.length > 0 &&
      entity.sites.every(
        (site: IAutoMovieSite<AutoMovieQuadrupedLink>): boolean => {
          const affordance: IAutoMovieAffordance | undefined =
            horse.affordances.find(
              (a: IAutoMovieAffordance): boolean => a.id === site.id,
            );
          return (
            affordance !== undefined &&
            vclose(
              atRest.sites[site.id]!.position,
              affordance.frame.translation,
              1e-9,
            )
          );
        },
      ),
  );

  const turn: number = Math.SQRT1_2;
  const placed: IAutoMovieEntity.IPosed<AutoMovieQuadrupedLink, string> =
    prepared.pose({
      root: {
        position: { x: 2, y: 0, z: 0 },
        rotation: { x: 0, y: turn, z: 0, w: turn },
      },
      links: {},
      travels: {},
    });
  TestValidator.predicate(
    "a placed root moves every sole rigidly",
    entity.effectors.every((e: IAutoMovieEffector): boolean => {
      const before: IAutoMovieVector3 = atRest.effectors[e.id]!.position;
      const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        { x: 0, y: turn, z: 0, w: turn },
        before,
      );
      return vclose(
        placed.effectors[e.id]!.position,
        { x: turned.x + 2, y: turned.y, z: turned.z },
        1e-9,
      );
    }),
  );

  // 6. Link bodies.
  const total: number = entity.bodies.reduce(
    (sum: number, body: IAutoMovieEntity["bodies"][number]): number =>
      sum + body.body.mass,
    0,
  );
  TestValidator.predicate(
    "the links weigh the whole horse",
    Math.abs(total - horse.properties.mass) <= 1e-9 * horse.properties.mass,
  );
  const riders: string[] = entity.bodies.flatMap(
    (body: IAutoMovieEntity["bodies"][number]): string[] => body.parts,
  );
  TestValidator.equals(
    "every part rides exactly one link",
    riders.sort(AutoMovieEngineText.compareCodeUnits),
    horse.parts
      .map((part: IAutoMovieModelPart): string => part.id)
      .sort(AutoMovieEngineText.compareCodeUnits),
  );
  const drawn: IAutoMovieModel = AutoMovieEngineEntity.draw(horse, prepared, {
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    links: {},
    travels: {},
  });
  TestValidator.predicate(
    "drawn at rest, every part stays where the model has it",
    drawn.parts.every((part: IAutoMovieModelPart, k: number): boolean => {
      const own: IAutoMovieVector3 = horse.parts[k]!.transform?.translation ?? {
        x: 0,
        y: 0,
        z: 0,
      };
      return vclose(
        part.transform?.translation ?? { x: 0, y: 0, z: 0 },
        own,
        1e-9,
      );
    }),
  );
}
