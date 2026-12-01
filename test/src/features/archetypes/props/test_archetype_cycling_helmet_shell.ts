import { AutoMovieArchetypeCyclingHelmet } from "@automovie/archetypes";
import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { archetypeExtent } from "../../internal/archetypeExtent";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pins the material walls, open rim, and named contacts of the stock cycling
 * helmet.
 *
 * Scenarios:
 *
 * 1. Both fixed size extremes and the saved draw retain the visible red exterior,
 *    published dimensions and total mass.
 * 2. Collider rays enter from the open rim, stop at the crown, and still hit the
 *    lateral shell. Visible and physical cells share their boundaries across
 *    the seams between neighboring panels and the crown.
 * 3. The hold takes the right side wall (-X): it sits on the shell's outer
 *    surface there, faces out of the wall with the fingers up toward the
 *    crown, and is a power grip; the brace mirrors it on the left wall (+X).
 *    The downward wear socket sits on the material above the free head space.
 */
export function test_archetype_cycling_helmet_shell(): void {
  const cases: readonly IHelmetCase[] = [
    {
      params: {
        id: "lower-helmet",
        width: 0.2,
        depth: 0.26,
        height: 0.14,
        mass: 0.22,
      },
    },
    { params: { id: "saved-helmet" }, seed: 1 },
    {
      params: {
        id: "upper-helmet",
        width: 0.22,
        depth: 0.28,
        height: 0.16,
        mass: 0.3,
      },
    },
  ];
  for (const row of cases) {
    const model: ReturnType<typeof AutoMovieArchetypeCyclingHelmet.create> =
      AutoMovieArchetypeCyclingHelmet.create(row.params, row.seed);
    const label: string = model.id;
    const width: number = model.dimensions.width!;
    const depth: number = model.dimensions.depth!;
    const height: number = model.dimensions.height!;
    const mass: number = model.dimensions.mass!;
    const roof: number = height - 0.02;
    const shapes: IAutoMoviePhysicalShape[] = model.shapes();
    const cap: IAutoMoviePhysicalShape | undefined = shapes.find(
      (shape: IAutoMoviePhysicalShape): boolean => shape.id === "shell",
    );
    const x: ReturnType<typeof archetypeExtent> = archetypeExtent(shapes, "x");
    const y: ReturnType<typeof archetypeExtent> = archetypeExtent(shapes, "y");
    const z: ReturnType<typeof archetypeExtent> = archetypeExtent(shapes, "z");
    TestValidator.predicate(
      label + " keeps the original exterior, material and body mass",
      label === row.params.id &&
        cap !== undefined &&
        nclose(x.low, -width / 2) &&
        nclose(x.high, width / 2) &&
        nclose(y.low, 0) &&
        nclose(y.high, height) &&
        nclose(z.low, -depth / 2) &&
        nclose(z.high, depth / 2) &&
        model.physicalMaterial === "composite" &&
        nclose(model.properties.mass, mass) &&
        nclose(model.properties.centerOfMass.x, 0) &&
        nclose(model.properties.centerOfMass.z, 0) &&
        [
          model.properties.inertia.xx,
          model.properties.inertia.yy,
          model.properties.inertia.zz,
        ].every(
          (moment: number): boolean => Number.isFinite(moment) && moment > 0,
        ),
    );
    TestValidator.predicate(
      label +
        " uses the same material and solid boundary for each visible part",
      shapes.length === model.parts.length &&
        model.parts.every(function supported(
          part: IAutoMovieModelPart,
        ): boolean {
          const material: IAutoMovieMaterial | undefined = model.materials.find(
            (candidate: IAutoMovieMaterial): boolean =>
              candidate.id === part.material,
          );
          return (
            material !== undefined &&
            nclose(material.baseColor.r, RED.r) &&
            nclose(material.baseColor.g, RED.g) &&
            nclose(material.baseColor.b, RED.b) &&
            model.convexCells.get(part.id)?.geometry === part.geometry &&
            shapes.some(
              (shape: IAutoMoviePhysicalShape): boolean => shape.id === part.id,
            )
          );
        }),
    );

    TestValidator.predicate(
      label + " joins neighboring wall cells and cap without gaps or overlaps",
      cap !== undefined && joined(shapes, cap),
    );

    for (const offset of MOUTH_POINTS)
      TestValidator.predicate(
        label + " keeps the underside head entry and cavity open",
        separation(
          shapes,
          { ...offset, y: -0.01 },
          { ...offset, y: roof - 0.003 },
        ) > 0,
      );
    TestValidator.predicate(
      label + " preserves the side wall and the underside of the crown",
      separation(
        shapes,
        { x: 0, y: height / 4, z: 0.001 },
        { x: width, y: height / 4, z: 0.001 },
      ) < 0 &&
        nclose(separation(shapes, { x: 0, y: roof, z: 0 }), 0) &&
        separation(shapes, { x: 0, y: roof + 0.003, z: 0 }) < 0,
    );

    const hold: ReturnType<typeof model.affordance> = model.affordance("hold");
    const brace: ReturnType<typeof model.affordance> =
      model.affordance("brace");
    const wear: ReturnType<typeof model.affordance> = model.affordance("wear");
    // A side hold: a power grip on the outer wall of its side, facing out of
    // the wall with the fingers (the frame's +X) up toward the crown.
    function side(
      site: ReturnType<typeof model.affordance>,
      sign: number,
    ): boolean {
      const marker: IAutoMovieVector3 = site.frame.translation;
      const aperture: number = site.aperture ?? Number.NaN;
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        site.frame.rotation,
        UP,
      );
      const fingers: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        site.frame.rotation,
        { x: 1, y: 0, z: 0 },
      );
      return (
        site.kind === "handle" &&
        site.grip === "power" &&
        aperture > 0 &&
        aperture < height &&
        sign * marker.x > 0 &&
        nclose(marker.z, 0) &&
        marker.y > 0 &&
        marker.y < height &&
        sign * normal.x > 0 &&
        nclose(normal.z, 0) &&
        fingers.y > 0 &&
        -sign * fingers.x > 0 &&
        nclose(separation(shapes, marker), 0) &&
        separation(
          shapes,
          AutoMovieEngineVector3.addScaled(marker, normal, 0.001),
        ) > 0 &&
        // A millimetre into the wall, off the seam the hold lies on between
        // two wall cells (z = 0), is material.
        separation(
          shapes,
          AutoMovieEngineVector3.addScaled(
            AutoMovieEngineVector3.addScaled(marker, normal, -0.001),
            { x: 0, y: 0, z: 1 },
            0.002,
          ),
        ) < 0
      );
    }
    TestValidator.predicate(
      label + " publishes the side grips and downward wear socket",
      side(hold, -1) &&
        side(brace, 1) &&
        vclose(brace.frame.translation, {
          ...hold.frame.translation,
          x: -hold.frame.translation.x,
        }) &&
        wear.kind === "socket" &&
        vclose(wear.frame.translation, { x: 0, y: roof, z: 0 }) &&
        vclose(
          AutoMovieEngineQuaternion.rotateVector(wear.frame.rotation, UP),
          DOWN,
        ),
    );
  }
}

interface IHelmetCase {
  params: AutoMovieArchetypeCyclingHelmet.IParams;
  seed?: number;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const RED: IAutoMovieColor =
  AutoMovieEngineMath.srgbHexToLinearColor("#d33f2f");
const MOUTH_POINTS: readonly IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: -0.018, y: 0, z: 0 },
  { x: 0.018, y: 0, z: 0 },
  { x: 0, y: 0, z: -0.018 },
  { x: 0, y: 0, z: 0.018 },
];

function separation(
  shapes: readonly IAutoMoviePhysicalShape[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3 = from,
): number {
  let nearest: number = Infinity;
  for (const shape of shapes)
    nearest = Math.min(
      nearest,
      AutoMovieEnginePhysics.physicalShapeSegmentDistance(
        IDENTITY,
        shape,
        from,
        to,
      ),
    );
  return nearest;
}

function joined(
  shapes: readonly IAutoMoviePhysicalShape[],
  cap: IAutoMoviePhysicalShape,
): boolean {
  const named: ReadonlyMap<string, IAutoMoviePhysicalShape> = new Map(
    shapes.map(function byId(
      shape: IAutoMoviePhysicalShape,
    ): [string, IAutoMoviePhysicalShape] {
      return [shape.id, shape];
    }),
  );
  for (let band: number = 0; band < 3; ++band) {
    for (let sector: number = 0; sector < 12; ++sector) {
      const wall: IAutoMoviePhysicalShape | undefined = panel(band, sector);
      const next: IAutoMoviePhysicalShape | undefined = panel(
        band,
        (sector + 1) % 12,
      );
      const above: IAutoMoviePhysicalShape | undefined =
        band === 2 ? cap : panel(band + 1, sector);
      if (
        wall === undefined ||
        next === undefined ||
        above === undefined ||
        !touches(wall, next) ||
        !touches(wall, above)
      )
        return false;
    }
  }
  return true;

  function panel(
    band: number,
    sector: number,
  ): IAutoMoviePhysicalShape | undefined {
    return named.get("shell-wall-" + band + "-" + sector);
  }
}

function touches(
  first: IAutoMoviePhysicalShape,
  second: IAutoMoviePhysicalShape,
): boolean {
  return nclose(
    AutoMovieEnginePhysics.physicalShapePairDistance(
      IDENTITY,
      first,
      IDENTITY,
      second,
    ),
    0,
  );
}
