import type {
  IAutoMovieExportSource,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { IPlayedModel } from "./IPlayedModel";
import { playedAccuracy } from "./playedAccuracy";
import { playedFrames } from "./playedFrames";

/**
 * Bind a moving model to an export clip whose root has channels of its own.
 *
 * The root moves and turns, every bone turns in its parent, and every rigid part
 * moves and turns in the model. A part that carries a skin is moved by what its
 * skin is bound to. All channels are sampled: the exporter places keys until the
 * drawn model is within the bound.
 *
 * @param bound Largest distance in metres of any point from the source.
 * @todo The clip that a production makes of a staged body, `playStaged`, folds the root into
 *   each part. `readExportProp` measures a prop by the two tracks of one root, so it still
 *   needs this one. Once it reads the parts by their pointers, this goes.
 */
export function playedClip(
  played: IPlayedModel,
  bound: number,
): modelExport.IMeasuredClip {
  const { model, duration, times }: IPlayedModel = played;
  const source: readonly string[] = ["model", model.id];
  const opening: IPlayedModel.IFrame = played.read(0);
  const parts: number[] = opening.parts === undefined
    ? []
    : playedFrames(model).map((id: string): number =>
        model.parts.findIndex(
          (part: IAutoMovieModelPart): boolean => part.id === id,
        ),
      );
  const sampled = (
    path: "translation" | "rotation",
    ...subject: readonly string[]
  ): IAutoMovieExportSource.IChannel => ({
    source: [...source, ...subject],
    path,
    interpolation: "sampled",
    times,
  });
  return {
    id: "take",
    duration,
    accuracy: playedAccuracy(played, bound),
    channels: [
      sampled("translation"),
      sampled("rotation"),
      ...(opening.joints === undefined ? [] : model.skeleton!.bones.map((
        { bone },
      ): IAutoMovieExportSource.IChannel =>
        sampled("rotation", "joint", bone))),
      ...parts.flatMap((index: number): IAutoMovieExportSource.IChannel[] => [
        sampled("translation", "part", model.parts[index]!.id),
        sampled("rotation", "part", model.parts[index]!.id),
      ]),
    ],
    sample(seconds: number): number[][] {
      const frame: IPlayedModel.IFrame = played.read(seconds);
      return [
        point(frame.root.translation),
        turn(frame.root.rotation),
        ...(frame.joints ?? []).map(turn),
        ...parts.flatMap((index: number): number[][] => {
          const { translation, rotation } = frame.parts![index]!.transform ?? IDENTITY;
          return [point(translation), turn(rotation)];
        }),
      ];
    },
  };
}

const IDENTITY = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} as const;

function point({ x, y, z }: Readonly<IAutoMovieVector3>): number[] {
  return [x, y, z];
}

function turn({ x, y, z, w }: Readonly<IAutoMovieQuaternion>): number[] {
  return [x, y, z, w];
}
