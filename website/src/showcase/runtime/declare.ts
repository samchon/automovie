import type {
  IAutoMovieDeclaration,
  IAutoMovieHumanInput,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { type IActor, type ISceneRecipe, START, place, turn } from "../catalog/stage";

/** One standing actor, using the male survey mean with stature in mm and mass in kg. */
function actor({ id }: IActor): IAutoMovieHumanInput {
  return {
    id,
    type: "human",
    massKg: 78.5,
    prior: { type: "mass", ageYears: 27, massKg: 78.5 },
    parameters: { body: { anatomy: { sex: "male", stature: 1755.8 } } },
  };
}

function standing({ id, x, y = 0, z, facing, values }: IActor): IAutoMovieStagingBody {
  return {
    id,
    rig: { type: "reference", target: "human", id },
    start: {
      in: {
        type: "offset",
        from: { type: "offset", from: { type: "world" }, by: place(x, y, z, facing).place },
        by: { position: { x: 0.1, y: 0, z: 0.04 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
      },
      frame: "leftSole",
      place: place(0, 0, 0).place,
      ...(values === undefined ? {} : { values }),
    },
  };
}

/** The contact patch and slab share the top of the wooden stage. */
function floor(height = 0): IAutoMovieStagingBody {
  const radius = 10;
  const depth = 0.15;
  return {
    id: "floor", fixed: true, start: place(0, height, 0),
    rig: {
      type: "rig", id: "floor",
      materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0 }],
      links: [{
        id: "platform", mass: null,
        solids: [{
          id: "deck", kind: "box", material: "wood",
          halfExtents: { x: radius, y: depth, z: radius },
          transform: { position: { x: 0, y: -depth, z: 0 }, rotation: turn(0) },
        }],
      }],
      sites: [{
        id: "top", material: "wood",
        on: { type: "link", id: "platform", frame: place(0, 0, 0).place },
        surface: { type: "patch", outline: [
          { x: -radius, z: -radius }, { x: radius, z: -radius },
          { x: radius, z: radius }, { x: -radius, z: radius },
        ] },
      }],
    },
  };
}

export function declare(id: string, recipe: ISceneRecipe): {
  declarations: readonly IAutoMovieDeclaration[];
  staging: IAutoMovieStaging;
} {
  const { actors, props = [], bodies = [], end, statements } = recipe;
  return {
    declarations: [...actors.map(actor), ...props.map(({ model }) => model)],
    staging: {
      id, type: "staging", gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      clearance: null,
      end,
      bodies: [
        floor(recipe.floorY), ...actors.map(standing),
        ...props.map(({ model, ...body }): IAutoMovieStagingBody => ({
          ...body, id: model.id, rig: { type: "reference", id: model.id, target: "model" },
        })),
        ...bodies,
      ],
      statements: [{ ...START, at: { type: "second", second: 0 } }, ...statements],
    },
  };
}
