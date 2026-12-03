import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentModule,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieArchetypeEnvironment as Environment } from "../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { vclose } from "../internal/vclose";

/**
 * Resolves one environment placement frame and one building plan mode.
 *
 * Scenarios:
 *
 * 1. An absolute root and an anchor-relative offset give the same positions as
 *    their saved untagged forms.
 * 2. Mixed absolute and anchor coordinates, unknown placement tags, mixed building
 *    geometry and mixed passage references are not assignable to the typed
 *    inputs.
 */
export function test_environment_reference_modes(): void {
  const use: IAutoMovieEnvironmentModule =
    (): ReturnType<IAutoMovieEnvironmentModule> => ({});
  const actual: IAutoMovieEnvironment = Environment.create({
    id: "tagged",
    items: {
      first: { use, at: { type: "absolute", x: 2, y: 3, z: 4 } },
      second: {
        use,
        at: { type: "anchor", anchor: "first", offset: { x: 1, y: -1, z: 2 } },
      },
    },
  });
  const saved: IAutoMovieEnvironment = Environment.create({
    id: "saved",
    items: {
      first: { use, at: { x: 2, y: 3, z: 4 } },
      second: { use, at: { anchor: "first", offset: { x: 1, y: -1, z: 2 } } },
    },
  });
  TestValidator.predicate(
    "anchor offset is expressed in the anchored frame",
    vclose(actual.anchors.second!.translation, { x: 3, y: 2, z: 6 }, 0) &&
      vclose(saved.anchors.second!.translation, { x: 3, y: 2, z: 6 }, 0),
  );

  // Each mixed input type-checked before its modes were named, so these fail to compile there.
  const mixedModes: readonly [
    IMixedPlacement extends IAutoMovieEnvironmentItem.IPlacement ? true : false,
    IUnknownPlacement extends IAutoMovieEnvironmentItem.IPlacement
      ? true
      : false,
    IMixedPlan extends Environment.IBuildingProps ? true : false,
    IMixedOpening extends Environment.IBuildingOpening ? true : false,
    IMixedEndpoint extends Environment.IPassageEndpoint ? true : false,
  ] = [false, false, false, false, false];
  TestValidator.equals(
    "mixed and unknown reference modes are not assignable",
    mixedModes,
    [false, false, false, false, false],
  );
}

/** An absolute point carrying an anchor as well. */
interface IMixedPlacement {
  x: number;
  y: number;
  z: number;
  anchor: string;
}

/** A placement with a mode tag no reader handles. */
interface IUnknownPlacement {
  type: "other";
  x: number;
  y: number;
  z: number;
}

/** A level plan carrying an exterior footprint and height as well. */
interface IMixedPlan extends Omit<
  Environment.IBuildingLevelPlanProps,
  "footprint" | "height"
> {
  footprint: Environment.IBuildingExteriorProps["footprint"];
  height: number;
}

/** A window that also asks the door producer for a leaf. */
interface IMixedOpening extends Omit<
  Environment.IBuildingWindowOpening,
  "door"
> {
  door: Environment.IBuildingDoorOptions;
}

/** A plain anchor endpoint that also names a fitted opening. */
interface IMixedEndpoint {
  type: "anchor";
  anchor: string;
  opening: string;
}
