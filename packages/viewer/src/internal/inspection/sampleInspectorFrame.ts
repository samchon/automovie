import type { IAutoMovieFilmOptics } from "@automovie/interface";
import {
  AutoMovieRenderDrawFilm,
  AutoMovieRenderInspectionCamera,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorStages } from "./IInspectorStages";

/**
 * Place a second and draw every moment of the shutter and point of the lens the
 * subject's optics average there, in the order the draw page draws them.
 *
 * The samples lie in the response stage, which the next picture of this second
 * is drawn from. The second itself is placed again after the last sample.
 *
 * @returns The optics the samples were drawn with, or undefined for a second
 *   whose optics average none.
 */
export async function sampleInspectorFrame(
  stages: Pick<IInspectorStages, "response" | "indirect" | "lens">,
  props: ISampleInspectorFrameProps,
): Promise<IAutoMovieFilmOptics | undefined> {
  const { renderer, instance, seconds, width, height }: typeof props = props;
  await props.seek(seconds);
  const optics: IAutoMovieFilmOptics | undefined = instance.optics?.(seconds);
  if (
    !AutoMovieRenderDrawFilm.admitSampleCamera(
      instance.camera,
      optics?.samples !== undefined,
    ) ||
    optics?.samples === undefined
  )
    return undefined;
  const lens: AutoMovieRenderInspectionCamera.ILens =
    AutoMovieRenderInspectionCamera.readLens(instance.camera);
  await AutoMovieRenderDrawFilm.accumulateSamples({
    stage: {
      accumulate: (
        sample: Parameters<IInspectorStages["response"]["accumulate"]>[0],
      ): void => {
        stages.response.accumulate(sample);
        props.taken(sample.index + 1, sample.count);
      },
    },
    ...{ renderer, scene: instance.scene, optics, seconds, width, height },
    fps: instance.fps,
    fovY: lens.type === "perspective" ? lens.fovDeg : null,
    seek: props.seek,
    camera: props.camera,
    scratch: stages.lens,
    around: (sample, draw: () => void): void =>
      stages.indirect.draw(
        {
          ...{ renderer, scene: instance.scene, width, height },
          camera: sample.camera,
          seconds: sample.seconds,
          sample: sample.index,
          samples: sample.count,
          shading: instance.shading?.(sample.seconds),
          optics: true,
        },
        draw,
      ),
  });
  return optics;
}

/** What one second of a paused picture is sampled with. */
interface ISampleInspectorFrameProps {
  /** The inspector's renderer. */
  renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;

  /** The created subject. */
  instance: Pick<
    IAutoMovieRenderDrawScene,
    "scene" | "camera" | "fps" | "optics" | "shading"
  >;

  /** The second of the picture. */
  seconds: number;

  /** Drawn raster width in pixels. */
  width: number;

  /** Drawn raster height in pixels. */
  height: number;

  /** Place the drawn shot at a second. */
  seek: (seconds: number) => Promise<void>;

  /** The camera at a placed second. */
  camera: (seconds: number) => THREE.Camera;

  /** Hear how many samples are drawn, of how many. */
  taken: (count: number, of: number) => void;
}
