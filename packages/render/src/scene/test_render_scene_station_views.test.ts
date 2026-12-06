import { AutoMovieArchetypeStorage } from "@automovie/archetypes";
import {
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineFraming,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMovieModel,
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
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { AutoMovieArchetypeEnvironment } from "../../../archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "../../../archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * `AutoMovieRenderInspectionCamera.stationViews` names one inspection view for
 * every observation station a composed environment's buildings owe.
 *
 * Scenarios:
 *
 * 1. A stock building with a living room and a bedroom, joined by a door, the
 *    living room also opening outdoors, yields eight stations per room plus one
 *    threshold per door: ten `station/ground/living/...` views and nine
 *    `station/ground/bedroom/...` views, in code-unit order.
 * 2. Each view, resolved through `resolveView`, puts the camera at its station's
 *    eye looking at its target, as the engine places the station clear of the
 *    wardrobe furnishing the bedroom's `+x -z` corner.
 * 3. Each eye stands where the rooms' wall-centreline extents put it at the 1.4 m
 *    reading height (half the 2.8 m storey): the living room's centre at (2.5,
 *    2), its `-x -z` corner walking (2.5t, 2t) until z reaches 0.25, so at
 *    (0.3125, 0.25), its front and inner doors 0.25 m in from their walls, and
 *    the bedroom's `-x -z` corner and inner door 0.25 m in from x = 5.
 * 4. The wardrobe's corner eye lies on its diagonal x + z = 9, exactly 0.3 m in
 *    plan from the wardrobe's box, and any point before it is nearer.
 * 5. The wardrobe moves only that corner's eye off the place it takes in a bare
 *    room, while the building's own walls, slabs and doors are no obstacle:
 *    every other eye stands where it stands in a bare room, so threshold eyes
 *    0.25 m in from a door are not pushed 0.3 m off the door's own wall.
 * 6. A production view with the same key wins once merged over the station views.
 * 7. A space whose id holds a space character is refused, naming the space and
 *    station, and so is a space id two buildings share.
 */
export function test_render_scene_station_views(): void {
  const wardrobe: IAutoMovieModel = AutoMovieArchetypeStorage.create({
    kind: "wardrobe",
  });
  const rest: IAutoMoviePropBox =
    AutoMovieEngineFraming.computeModelRestExtent(wardrobe)!;
  // The bedroom spans x 5…9 and z 0…4 on wall centrelines 0.15 m thick, so
  // the wardrobe's box meets the inner faces of the +x and -z walls.
  const corner: IAutoMovieVector3 = {
    x: 9 - 0.075 - rest.max.x,
    y: 0,
    z: 0.075 - rest.min.z,
  };
  function house(at: IAutoMovieVector3): IAutoMovieEnvironmentItem {
    return {
      at,
      use: AutoMovieArchetypeEnvironment.building({
        type: "levels",
        levels: [
          {
            id: "ground",
            rooms: {
              living: {
                type: "rectangle",
                value: { x: 0, z: 0, width: 5, depth: 4 },
              },
              bedroom: {
                type: "rectangle",
                value: { x: 5, z: 0, width: 4, depth: 4 },
              },
            },
            openings: [
              {
                id: "inner",
                kind: "door",
                between: { from: "living", to: "bedroom" },
              },
              {
                id: "front",
                kind: "door",
                between: { from: "living", to: null },
                edge: { from: { x: 0, z: 0 }, to: { x: 5, z: 0 } },
              },
            ],
          },
        ],
      }),
    };
  }
  const environment: IAutoMovieEnvironment =
    AutoMovieArchetypeEnvironment.create({
      id: "set",
      seed: 5,
      items: {
        land: {
          at: { x: -10, y: 0, z: -10 },
          use: AutoMovieArchetypeEnvironment.terrain({
            size: { width: 30, depth: 30 },
          }),
        },
        house: house({ x: 0, y: 0, z: 0 }),
        wardrobe: {
          at: corner,
          use: AutoMovieArchetypeEnvironmentFurnishing.prop({
            model: wardrobe,
          }),
        },
      },
    });
  const building: IAutoMovieBuiltEnvironment =
    environment.builtEnvironments[0]!;
  const box: IAutoMovieSubjectBox = {
    min: {
      x: corner.x + rest.min.x,
      y: corner.y + rest.min.y,
      z: corner.z + rest.min.z,
    },
    max: {
      x: corner.x + rest.max.x,
      y: corner.y + rest.max.y,
      z: corner.z + rest.max.z,
    },
  };
  function stations(
    space: string,
    obstacles: IAutoMovieSubjectBox[],
  ): IAutoMovieSpaceObservationStation[] {
    return AutoMovieEngineBuiltEnvironment.spaceObservationStations(
      building,
      space,
      { obstacles },
    );
  }
  const furnished: IAutoMovieSpaceObservationStation[] = [
    "ground/living",
    "ground/bedroom",
  ].flatMap((space: string): IAutoMovieSpaceObservationStation[] =>
    stations(space, [box]),
  );
  const bare: IAutoMovieSpaceObservationStation[] = [
    "ground/living",
    "ground/bedroom",
  ].flatMap((space: string): IAutoMovieSpaceObservationStation[] =>
    stations(space, []),
  );
  const views: Readonly<
    Record<string, (seconds: number) => IAutoMovieRenderDrawView>
  > = AutoMovieRenderInspectionCamera.stationViews(environment);
  const keys: string[] = Object.keys(views);
  const expected: string[] = [
    ...stations("ground/living", [box]).map(
      (station: IAutoMovieSpaceObservationStation): string =>
        `station/ground/living/${station.id}`,
    ),
    ...stations("ground/bedroom", [box]).map(
      (station: IAutoMovieSpaceObservationStation): string =>
        `station/ground/bedroom/${station.id}`,
    ),
  ];
  const film: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    40,
    2,
    0.1,
    100,
  );
  function resolve(
    key: string,
    from: Readonly<
      Record<string, (seconds: number) => IAutoMovieRenderDrawView>
    >,
  ): THREE.Camera {
    return AutoMovieRenderInspectionCamera.resolveView({
      view: AutoMovieRenderInspectionRequest.parseView(key),
      text: key,
      bounds: null,
      camera: film,
      views: from,
      seconds: 1.5,
      width: 100,
      height: 50,
    }).camera;
  }
  function renamed(
    rename: (space: IAutoMovieBuiltSpace) => string,
    second: boolean,
  ): IAutoMovieEnvironment {
    const moved: IAutoMovieBuiltEnvironment = {
      ...building,
      spaces: building.spaces.map(
        (space: IAutoMovieBuiltSpace): IAutoMovieBuiltSpace => ({
          ...space,
          id: rename(space),
        }),
      ),
    };
    return {
      ...environment,
      builtEnvironments: second
        ? [building, { ...building, id: "set/annex" }]
        : [moved],
    };
  }

  const facts: Record<string, boolean> = namedFacts([
    [
      "ten living-room and nine bedroom views, in code-unit order",
      (): boolean =>
        keys.length === 19 &&
        keys.filter((key: string): boolean =>
          key.startsWith("station/ground/living/"),
        ).length === 10 &&
        keys.filter((key: string): boolean =>
          key.startsWith("station/ground/bedroom/"),
        ).length === 9 &&
        JSON.stringify(keys) ===
          JSON.stringify(
            [...expected].sort((a: string, b: string): number =>
              a < b ? -1 : a > b ? 1 : 0,
            ),
          ) &&
        furnished.every(
          (station: IAutoMovieSpaceObservationStation): boolean =>
            station.pose !== null,
        ),
    ],
    [
      "each resolved camera stands at its station's eye looking at its target",
      (): boolean =>
        expected.every((key: string, index: number): boolean => {
          const pose: IAutoMovieSpaceObservationStation.IPose =
            furnished[index]!.pose!;
          const camera: THREE.Camera = resolve(key, views);
          return (
            vclose(camera.position, pose.position) &&
            vclose(
              camera.getWorldDirection(new THREE.Vector3()),
              pose.direction,
            )
          );
        }),
    ],
    [
      "each eye stands where the rooms and the 0.25 m wall clearance put it",
      (): boolean =>
        (
          [
            ["station/ground/living/center-x-plus", { x: 2.5, y: 1.4, z: 2 }],
            [
              "station/ground/living/corner-x-minus-z-minus",
              { x: 0.3125, y: 1.4, z: 0.25 },
            ],
            [
              "station/ground/living/threshold-ground/front",
              { x: 2.5, y: 1.4, z: 0.25 },
            ],
            [
              "station/ground/living/threshold-ground/inner",
              { x: 4.75, y: 1.4, z: 2 },
            ],
            ["station/ground/bedroom/center-z-minus", { x: 7, y: 1.4, z: 2 }],
            [
              "station/ground/bedroom/corner-x-minus-z-minus",
              { x: 5.25, y: 1.4, z: 0.25 },
            ],
            [
              "station/ground/bedroom/threshold-ground/inner",
              { x: 5.25, y: 1.4, z: 2 },
            ],
          ] as const
        ).every(
          ([key, position]: readonly [string, IAutoMovieVector3]): boolean =>
            views[key] !== undefined &&
            vclose(views[key]!(0).position, position),
        ),
    ],
    [
      "the wardrobe's corner eye is the first diagonal point 0.3 m clear",
      (): boolean => {
        const eye: IAutoMovieVector3 =
          views["station/ground/bedroom/corner-x-plus-z-minus"]!(0).position;
        // The walk from (9, 0) toward the anchor (7, 2) keeps x + z = 9.
        const back: IAutoMovieVector3 = {
          x: eye.x + 1e-6,
          y: eye.y,
          z: eye.z - 1e-6,
        };
        return (
          Math.abs(eye.x + eye.z - 9) <= 1e-9 &&
          Math.abs(planDistance(box, eye) - 0.3) <= 1e-9 &&
          planDistance(box, back) < 0.3
        );
      },
    ],
    [
      "the wardrobe moves its corner's eye; the building's pieces move none",
      (): boolean =>
        furnished.every(
          (
            station: IAutoMovieSpaceObservationStation,
            index: number,
          ): boolean =>
            (JSON.stringify(station) === JSON.stringify(bare[index])) ===
            (expected[index] !==
              "station/ground/bedroom/corner-x-plus-z-minus"),
        ),
    ],
    [
      "a production view of the same key wins once merged",
      (): boolean => {
        const own: IAutoMovieRenderDrawView = {
          position: { x: 1, y: 2, z: 3 },
          target: { x: 1, y: 2, z: 0 },
        };
        const camera: THREE.Camera = resolve(
          "station/ground/living/center-x-plus",
          {
            ...views,
            "station/ground/living/center-x-plus":
              (): IAutoMovieRenderDrawView => own,
          },
        );
        return vclose(camera.position, own.position);
      },
    ],
    [
      "a space id holding a space is refused by space and station",
      (): boolean =>
        throwsError(
          (): unknown =>
            AutoMovieRenderInspectionCamera.stationViews(
              renamed(
                (space: IAutoMovieBuiltSpace): string =>
                  space.id === "ground/bedroom" ? "ground/bed room" : space.id,
                false,
              ),
            ),
          'space "ground/bed room" station "center-x-minus"',
        ),
    ],
    [
      "a space id two buildings share is refused by space and station",
      (): boolean =>
        throwsError(
          (): unknown =>
            AutoMovieRenderInspectionCamera.stationViews(
              renamed((space: IAutoMovieBuiltSpace): string => space.id, true),
            ),
          'space "ground/living" station "center-x-minus"',
        ),
    ],
  ]);
  TestValidator.predicate(
    `station views: ${Object.entries(facts)
      .filter(([, ok]: [string, boolean]): boolean => !ok)
      .map(([name]: [string, boolean]): string => name)
      .join("; ")}`,
    Object.values(facts).every((ok: boolean): boolean => ok) &&
      Object.keys(facts).length === 8,
  );
}

/*
 * The plan distance from a point to a box's plan rectangle, zero inside it.
 */
function planDistance(
  box: IAutoMovieSubjectBox,
  point: IAutoMovieVector3,
): number {
  return Math.hypot(
    Math.max(box.min.x - point.x, 0, point.x - box.max.x),
    Math.max(box.min.z - point.z, 0, point.z - box.max.z),
  );
}
