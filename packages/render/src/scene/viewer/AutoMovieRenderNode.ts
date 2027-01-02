import type {
  IAutoMovieCompiledEffect,
  IAutoMovieFlameCue,
  IAutoMovieRenderDrawable,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";

import { effectDrawable } from "../../internal/semantic-mask/effectDrawable";
import { effectNodeName } from "../../internal/semantic-mask/effectNodeName";
import { flameDrawable } from "../../internal/semantic-mask/flameDrawable";
import { flameNodeName } from "../../internal/semantic-mask/flameNodeName";
import { fluidSurfaceNodeName } from "../../internal/semantic-mask/fluidSurfaceNodeName";
import { populationNodeName } from "../../internal/semantic-mask/populationNodeName";
import { surfaceGraphicDrawable } from "../../internal/semantic-mask/surfaceGraphicDrawable";
import { surfaceGraphicNodeName } from "../../internal/semantic-mask/surfaceGraphicNodeName";

/** Names of what a render draws outside declared scene nodes, and what the semantic mask reads of them. */
export namespace AutoMovieRenderNode {
  /** `flame:<node>/<cue id>` with `%` and `/` in the cue id escaped as `%25` and `%2F`. */
  export function autoMovieFlameNodeName(node: string, cue: string): string {
    return flameNodeName(node, cue);
  }

  /** Name of the viewer mesh drawing the particles of one effect. */
  export function autoMovieEffectNodeName(
    zone: string,
    effect: string,
  ): string {
    return effectNodeName(zone, effect);
  }

  /** One flame cue as a semantic-mask drawable belonging to its node. */
  export function flame(
    cue: Pick<IAutoMovieFlameCue, "id" | "node">,
  ): IAutoMovieRenderDrawable {
    return flameDrawable(cue);
  }

  /** One surface graphic track as a semantic-mask drawable belonging to its node. */
  export function surfaceGraphic(
    track: Pick<IAutoMovieSurfaceGraphicTrack, "node" | "surface">,
  ): IAutoMovieRenderDrawable {
    return surfaceGraphicDrawable(track);
  }

  /** One compiled effect as a semantic-mask drawable. */
  export function effect(
    compiled: Pick<IAutoMovieCompiledEffect, "id" | "zone" | "kind">,
  ): IAutoMovieRenderDrawable {
    return effectDrawable(compiled);
  }

  /** Name of the viewer object drawing one fluid domain's free surface. */
  export function autoMovieFluidSurfaceNodeName(domain: string): string {
    return fluidSurfaceNodeName(domain);
  }

  /** Name of the viewer group drawing the members of one population. */
  export function autoMoviePopulationNodeName(population: string): string {
    return populationNodeName(population);
  }

  /** Name of the viewer object drawing one surface graphic track (`surface-graphic:<node>/<surface>`). */
  export function autoMovieSurfaceGraphicNodeName(
    node: string,
    surface: string,
  ): string {
    return surfaceGraphicNodeName(node, surface);
  }
}
