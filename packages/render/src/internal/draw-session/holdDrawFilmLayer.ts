import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { readPassTraits } from "../render-passes/readPassTraits";
import { paintDrawFilmLayer } from "./paintDrawFilmLayer";
import { placeDrawFilmLayer } from "./placeDrawFilmLayer";
import { sampleDrawFilmLayer } from "./sampleDrawFilmLayer";

/**
 * Place, draw and hold one layer drawn before the shown one: with its samples
 * for a pass that averages them, and by {@link paintDrawFilmLayer}.
 */
export async function holdDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  drawing: AutoMovieRenderDraw.ICompositeLayer,
  place?: AutoMovieRenderDraw.IPreparedPicture["place"],
): Promise<void> {
  props.restore();
  props.configureRaster();
  let sampled: IAutoMovieFilmOptics | undefined;
  if (readPassTraits(props.pass).samples) {
    sampled = await sampleDrawFilmLayer(props, drawing.layer, place);
    props.configureRaster();
  } else await placeDrawFilmLayer(props, drawing.layer, place)(props.seconds);
  paintDrawFilmLayer(props, drawing, sampled);
}
