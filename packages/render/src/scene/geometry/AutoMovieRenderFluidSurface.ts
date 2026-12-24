import type { IBuildFluidDropsObjectProps } from "../../internal/soft-surface/IBuildFluidDropsObjectProps";
import type { IBuildFluidSurfaceObjectProps } from "../../internal/soft-surface/IBuildFluidSurfaceObjectProps";
import { buildFluidDrops } from "../../internal/soft-surface/buildFluidDrops";
import { buildFluidSurface } from "../../internal/soft-surface/buildFluidSurface";
import type { IAutoMovieRenderFluidDropsObject } from "./IAutoMovieRenderFluidDropsObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "./IAutoMovieRenderFluidSurfaceObject";

/** Public operations for Auto Movie Render Fluid Surface. */
export namespace AutoMovieRenderFluidSurface {
  /**
   * Project one engine-derived sample of drops into instanced spheres.
   *
   * Each particle is one instance of a sphere at its position, with its
   * declared size as the diameter, so guide passes, shadows and masks treat the
   * drops as any other instanced mesh. The object borrows a supplied material
   * and owns its default material. A supplied shader can read each drop's age
   * ratio from the instanced attribute `aAge`, to fade or shrink it over its
   * life.
   */
  export function buildDropsObject(
    props: IBuildFluidDropsObjectProps,
  ): IAutoMovieRenderFluidDropsObject {
    return buildFluidDrops(props);
  }

  /**
   * Project one engine-derived free surface into a `three.js` mesh.
   *
   * Positions, normals, UVs, the per-vertex flow vector and triangle indices
   * come from the Engine surface. Each update copies their values into
   * compatible owned buffers when available. A supplied shader can read
   * `aFlow`.
   *
   * Each update puts the supplied wet bounds on the mesh for framing and
   * culling. A dry surface stays hidden.
   */
  export function buildFluidSurfaceObject(
    props: IBuildFluidSurfaceObjectProps,
  ): IAutoMovieRenderFluidSurfaceObject {
    return buildFluidSurface(props);
  }

  /** Inputs for projecting one sample of drops into instanced spheres. */
  export type IBuildDropsProps = IBuildFluidDropsObjectProps;

  /** Inputs for projecting one free surface into a mesh. */
  export type IBuildSurfaceProps = IBuildFluidSurfaceObjectProps;
}
