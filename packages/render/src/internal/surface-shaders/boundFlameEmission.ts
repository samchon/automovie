import { AutoMovieCoreFlame } from "@automovie/core";
import { AutoMovieFilmRenderNode } from "@automovie/film";
import type {
  IAutoMovieClip,
  IAutoMovieFlameCue,
  IAutoMovieLight,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import type { IFlameEmission } from "./IFlameEmission";

/**
 * A bound flame's colour and luminance from the light its binding drives: the
 * light clip with the binding's id names the light by its intensity pointer
 * `/lights/<id>/intensity`, whose escaped id is unescaped per RFC 6901.
 */
export function boundFlameEmission(
  cue: IAutoMovieFlameCue,
  props: IAutoMovieRenderPrepareFlamesProps,
): IFlameEmission {
  const clip: IAutoMovieClip | undefined = props.shot.lightMotions?.find(
    (entry: IAutoMovieClip): boolean => entry.id === cue.light,
  );
  const pointer: string | undefined = clip?.tracks
    .map((track: IAutoMovieTrack): string | undefined =>
      track.channel.kind === "pointer" ? track.channel.pointer : undefined,
    )
    .find(
      (entry: string | undefined): boolean =>
        entry !== undefined && entry.endsWith("/intensity"),
    );
  const match: RegExpExecArray | null =
    pointer === undefined ? null : /^\/lights\/(.+)\/intensity$/.exec(pointer);
  const id: string | undefined = match?.[1]
    ?.replaceAll("~1", "/")
    .replaceAll("~0", "~");
  const light: IAutoMovieLight | undefined = props.scene.lights.find(
    (entry: IAutoMovieLight): boolean => entry.id === id,
  );
  if (light === undefined)
    throw new Error(
      `Flame "${AutoMovieFilmRenderNode.autoMovieFlameNodeName(cue.node, cue.id)}" names light binding "${cue.light}", which drives no staged light`,
    );
  const mean: number = AutoMovieCoreFlame.compileAutoMovieFlameFlicker(
    cue,
    props.shot.duration,
  ).mean;
  return { color: light.color, luminance: light.intensity / mean };
}
