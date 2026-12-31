import type {
  IAutoMovieInspectionPass,
  IAutoMovieInspectionRequest,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawFilm,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import type * as THREE from "three";

import type { IInspectorPicture } from "./IInspectorPicture";

/**
 * Plan the pictures of one second, prepare each through the film drawing of the
 * draw page and place the shown layer last, so the mount's diagnostics, marks,
 * camera and every picture of one shot follow that shot. Resolves once the shown
 * layer is ready; a refused plan or a failed placement rejects.
 *
 * Several pictures, and a preview, share each placement of a layer held before
 * the shown one and draw it as one sample. With `delivered` the only picture is
 * prepared as a capture prepares it, with every sample of its shutter and lens.
 * Without a compositor nothing is held, and the mount draws the placed scene
 * itself.
 */
export async function placeInspectorPictures<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer,
>(
  pictures: readonly IPlacedInspectorPicture[],
  props: IPlaceInspectorPicturesProps<TRenderer>,
): Promise<void> {
  const { name, instance, compositor, seconds, delivered }: typeof props = props;
  const { plan, place: seek }: AutoMovieRenderDraw.IPreparedPicture =
    (props.preparePicture ?? AutoMovieRenderDraw.preparePicture)(
      name,
      instance,
      seconds,
    );
  // The layer and the second that the subject stands at.
  let stands = undefined as
    | { readonly layer: ILayer | null; readonly at: number }
    | undefined;
  async function place(layer: ILayer | null, at: number): Promise<void> {
    stands = undefined;
    await seek(layer, at);
    props.placed();
    stands = { layer, at };
  }
  const films: { readonly item: IPlacedInspectorPicture; readonly film: AutoMovieRenderDrawFilm<TRenderer> }[] = [];
  // Every pass uses this same plan. A partial layer needs no search, and a
  // window over a full-weight layer can contribute a second visible shot.
  let alone: string | null | undefined;
  for (const item of pictures) {
    const { picture, request, pass }: IPlacedInspectorPicture = item;
    const film: AutoMovieRenderDrawFilm<TRenderer> | null =
      compositor === null || picture.beauty === null
        ? null
        : new AutoMovieRenderDrawFilm<TRenderer>(
            {
              ...{ name, scene: instance, renderer: compositor, seconds },
              beauty: picture.beauty,
              ...{ pass, values: item.values, surface: item.surface },
              ...{ width: props.width, height: props.height },
              ...(props.side === 1 ? {} : { supersample: props.side }),
              transparent: pass.transparent === true,
              film: AutoMovieRenderDraw.blendsTransition(
                request,
                instance.passes,
              ),
              camera: item.camera,
              // The mount has sized the canvas for every picture of the second.
              configureRaster: (): void => {},
              restore: props.lift,
              ...(props.taken === undefined ? {} : { taken: props.taken }),
            },
            {
              plan,
              place: async (layer, at): Promise<void> => {
                await props.placing?.();
                await place(layer, at);
              },
            },
          );
    picture.filler = plan.filler;
    picture.shown = plan.shown;
    picture.composites = film?.composites === true;
    if (!picture.composites && alone === undefined) {
      const { shown, layers } = plan;
      alone = shown && (shown.weight < 1 ||
        layers?.some((layer) => layer !== shown && layer.weight > 0))
        ? shown.shot
        : null;
    }
    picture.alone = picture.composites ? null : alone ?? null;
    picture.draw = null;
    if (film !== null) films.push({ item, film });
  }
  if (delivered)
    for (const { item, film } of films)
      item.picture.draw = await film.prepare();
  // Without a film to prepare, the placement starts in the frame that asked for it.
  else if (films.length !== 0) {
    const shared: AutoMovieRenderDrawFilm.Shared[] =
      await AutoMovieRenderDrawFilm.share(films.map(({ film }) => film));
    for (const [index, result] of shared.entries()) {
      const { item } = films[index]!;
      if (result.success) item.picture.draw = result.draw;
      else item.failed(result.error);
    }
  }
  // A gap has no shot to place, and the samples of the shown layer leave it placed.
  if (
    plan.filler ||
    (stands?.at === seconds &&
      (stands.layer === plan.placed || stands.layer === plan.shown))
  )
    return;
  await place(plan.shown, seconds);
}

type ILayer = Pick<IAutoMoviePlaybackLayer, "entry" | "shot">;

/** One picture of a placement. */
interface IPlacedInspectorPicture {
  /** What the placement prepares. */
  readonly picture: IInspectorPicture;

  /** The inspection it is drawn with, in its pass. */
  readonly request: IAutoMovieInspectionRequest;

  /** The pass. */
  readonly pass: IAutoMovieRenderPass;

  /** A value for each parameter of the pass. */
  readonly values: IAutoMovieInspectionPass.IValues;

  /** Draw the placed scene in a pass that the film's response does not draw. */
  readonly surface: (camera: THREE.Camera) => void;

  /** The camera of a layer held or sampled before the shown picture, at a placed second. */
  readonly camera: (seconds: number) => THREE.Camera;

  /** Told why a layer of the picture could not be drawn. */
  readonly failed: (error: unknown) => void;
}

/** What `placeInspectorPictures` places. */
interface IPlaceInspectorPicturesProps<TRenderer extends AutoMovieRenderDrawFilm.IRenderer> {
  /** The subject's name, which a refusal names. */
  readonly name: string;

  /** The created subject. */
  readonly instance: IAutoMovieRenderDrawScene<TRenderer>;

  /** The renderer that composites, or null when there is none. */
  readonly compositor: TRenderer | null;

  /** The second painted. */
  readonly seconds: number;

  /** Drawn raster width in device pixels. */
  readonly width: number;

  /** Drawn raster height in device pixels. */
  readonly height: number;

  /** Drawn pixels per side of a pixel of the picture. */
  readonly side: number;

  /** Whether the only picture is drawn with the samples delivery averages. */
  readonly delivered: boolean;

  /** Put the scene back as placed, before a layer is placed for a picture. */
  readonly lift: () => void;

  /** Awaited before a layer is placed to be held or sampled. */
  readonly placing?: () => Promise<void>;

  /** Called after each placement; what it throws ends the pictures. */
  readonly placed: () => void;

  /** Told after each sample how many of a layer's are drawn, of how many. */
  readonly taken?: (drawn: number, of: number) => void;

  /** Local preparation hook overriding default `AutoMovieRenderDraw.preparePicture`. */
  readonly preparePicture?: typeof AutoMovieRenderDraw.preparePicture;
}
