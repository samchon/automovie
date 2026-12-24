import type {
  AutoMovieWaterFeatureMode,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidSurface,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IBuildFluidSprayObjectProps } from "../../internal/soft-surface/IBuildFluidSprayObjectProps";
import type { IBuildFluidSurfaceObjectProps } from "../../internal/soft-surface/IBuildFluidSurfaceObjectProps";
import { buildFluidSpray } from "../../internal/soft-surface/buildFluidSpray";
import { buildFluidSurface } from "../../internal/soft-surface/buildFluidSurface";
import type { IAutoMovieRenderFluidSprayObject } from "./IAutoMovieRenderFluidSprayObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "./IAutoMovieRenderFluidSurfaceObject";

/** Public operations for Auto Movie Render Fluid Surface. */
export namespace AutoMovieRenderFluidSurface {
  /**
   * Project one engine-derived spray sample into drops.
   *
   * Each particle is one instance of a sphere at its position, with its
   * declared size as the diameter, so guide passes, shadows and masks treat the
   * drops as any other instanced mesh. The object borrows a supplied material
   * and owns its default material. A supplied shader can read each drop's age
   * ratio from the instanced attribute `aAge`, to fade or shrink it over its
   * life.
   */
  export function buildSprayObject(
    props: IBuildFluidSprayObjectProps,
  ): IAutoMovieRenderFluidSprayObject {
    return buildFluidSpray(props);
  }

  /**
   * Project one engine-derived free surface into a `three.js` mesh.
   *
   * Positions, normals, UVs, the per-vertex flow vector and triangle indices
   * come from the Engine surface. Each update copies their values into
   * compatible owned buffers when available. A supplied shader can read
   * `aFlow` and `flowing`.
   *
   * Each update puts the supplied wet bounds on the mesh for framing and
   * culling. A dry surface stays hidden.
   */
  export function buildFluidSurfaceObject(
    props: IBuildFluidSurfaceObjectProps,
  ): IAutoMovieRenderFluidSurfaceObject {
    return buildFluidSurface(props);
  }

  /** Inputs for projecting one spray sample into drops. */
  export interface IBuildSprayProps {
    /** The engine-derived spray sample with its bounded particles. */
    sample: IAutoMovieFluidSpraySample;
    /** Drop material; without one the neutral default is drawn, with a fault. */
    material?: THREE.Material;
  }

  /** Inputs for projecting one free surface into a mesh. */
  export interface IBuildSurfaceProps {
    /** The engine-derived free surface the mesh copies. */
    surface: IAutoMovieFluidSurface;
    /** Liquid's material; without one the neutral default is drawn, with a fault. */
    material?: THREE.Material;
    /**
     * Feature mode recorded as flowing metadata; a supplied shader may consume
     * it.
     */
    mode?: AutoMovieWaterFeatureMode;
  }
}
