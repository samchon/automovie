import { AutoMovieArchetypeStorage } from "@automovie/archetypes";
import { AutoMovieCoreBuiltEnvironment, AutoMovieCoreFraming } from "@automovie/core";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMoviePropBox,
  IAutoMovieSpaceObservationStation,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawView,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  AutoMovieArchetypeEnvironment,
  AutoMovieArchetypeEnvironmentFurnishing,
} from "../../../../packages/archetypes/src/environments";

/** Station views by key, as the render inspection camera publishes them. */
type Views = Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>>;

/** The stock furnished building and the station views the renderer reads from it. */
interface IFixture {
  /** The assembled set. */
  environment: IAutoMovieEnvironment;

  /** The set's one building. */
  building: IAutoMovieBuiltEnvironment;

  /** The wardrobe's placed rest box. */
  box: IAutoMovieSubjectBox;

  /** The living room's then the bedroom's stations, the wardrobe an obstacle. */
  furnished: IAutoMovieSpaceObservationStation[];

  /** The view key of each furnished station, in the same order. */
  keys: string[];

  /** The render inspection camera's station views of the set. */
  views: Views;

  /** The camera a view key resolves to at 1.5 s on a 100 by 50 picture. */
  resolve(key: string, views: Views): THREE.Camera;
}

let prepared: Readonly<IFixture> | undefined;

/**
 * A stock building of a 5 by 4 m living room and a 4 by 4 m bedroom, joined by
 * a door, the living room also opening outdoors, with a wardrobe in the
 * bedroom's `+x -z` corner. Built once on the first read and shared, frozen,
 * by every station scenario of the run; a reader that varies an input copies it.
 */
export function prepareArchetypeStationViews(): Readonly<IFixture> {
  return (prepared ??= Object.freeze(build()));
}

function build(): IFixture {
  const created: ReturnType<typeof AutoMovieArchetypeStorage.create> = AutoMovieArchetypeStorage.create({ kind: "wardrobe" });
  assert.ok(created.success);
  const wardrobe: NonNullable<typeof created.value> = created.value;
  const rest: IAutoMoviePropBox = AutoMovieCoreFraming.computeModelRestExtent(wardrobe)!;
  // The bedroom spans x 5 to 9 and z 0 to 4 on 0.15 m wall centrelines, so the
  // wardrobe's box meets the inner faces of the +x and -z walls.
  const corner: IAutoMovieVector3 = { x: 9 - 0.075 - rest.max.x, y: 0, z: 0.075 - rest.min.z };
  const house: IAutoMovieEnvironmentItem = {
    at: { x: 0, y: 0, z: 0 },
    use: AutoMovieArchetypeEnvironment.building({
      type: "levels",
      levels: [
        {
          id: "ground",
          rooms: {
            living: { type: "rectangle", value: { x: 0, z: 0, width: 5, depth: 4 } },
            bedroom: { type: "rectangle", value: { x: 5, z: 0, width: 4, depth: 4 } },
          },
          openings: [
            { id: "inner", kind: "door", between: { from: "living", to: "bedroom" } },
            { id: "front", kind: "door", between: { from: "living", to: null }, edge: { from: { x: 0, z: 0 }, to: { x: 5, z: 0 } } },
          ],
        },
      ],
    }),
  };
  const assembled: ReturnType<typeof AutoMovieArchetypeEnvironment.create> = AutoMovieArchetypeEnvironment.create({
    id: "set",
    seed: 5,
    items: {
      land: { at: { x: -10, y: 0, z: -10 }, use: AutoMovieArchetypeEnvironment.terrain({ size: { width: 30, depth: 30 } }) },
      house,
      wardrobe: { at: corner, use: AutoMovieArchetypeEnvironmentFurnishing.prop({ model: wardrobe }) },
    },
  });
  assert.ok(assembled.success);
  const environment: IAutoMovieEnvironment = assembled.value;
  const building: IAutoMovieBuiltEnvironment = environment.builtEnvironments[0]!;
  const box: IAutoMovieSubjectBox = {
    min: { x: corner.x + rest.min.x, y: corner.y + rest.min.y, z: corner.z + rest.min.z },
    max: { x: corner.x + rest.max.x, y: corner.y + rest.max.y, z: corner.z + rest.max.z },
  };
  const furnished: IAutoMovieSpaceObservationStation[] = ["ground/living", "ground/bedroom"].flatMap(
    (space: string): IAutoMovieSpaceObservationStation[] =>
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(building, space, { obstacles: [box] }),
  );
  const keys: string[] = furnished.map(
    (station: IAutoMovieSpaceObservationStation, index: number): string =>
      `station/${index < 10 ? "ground/living" : "ground/bedroom"}/${station.id}`,
  );
  return { environment, building, box, furnished, keys, views: AutoMovieRenderInspectionCamera.stationViews(environment), resolve };
}

function resolve(key: string, views: Views): THREE.Camera {
  return AutoMovieRenderInspectionCamera.resolveView({
    view: AutoMovieRenderInspectionRequest.parseView(key),
    text: key,
    bounds: null,
    camera: new THREE.PerspectiveCamera(40, 2, 0.1, 100),
    views,
    seconds: 1.5,
    width: 100,
    height: 50,
  }).camera;
}
