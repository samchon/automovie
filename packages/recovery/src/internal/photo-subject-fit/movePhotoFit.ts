import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoFitState } from "./IPhotoFitState";
import { listPhotoCameraMoves } from "./listPhotoCameraMoves";

/** Move every unknown by one step. A parameter stops at its limit. */
export function movePhotoFit(
  parameters: readonly IPhotoSubjectModel.IParameter[],
  state: IPhotoFitState,
  step: readonly number[],
): IPhotoFitState {
  let at: number = 0;
  const values: number[] = parameters.map(
    (
      { step: size, minimum = -Infinity, maximum = Infinity }: IPhotoSubjectModel.IParameter,
      j: number,
    ): number =>
      Math.min(
        maximum,
        Math.max(minimum, state.values[j]! + size * step[at++]!),
      ),
  );
  const cameras: IPhotoSubjectView.ICamera[] = state.cameras.map(
    (camera: IPhotoSubjectView.ICamera): IPhotoSubjectView.ICamera => {
      let moved: IPhotoSubjectView.ICamera = camera;
      for (const { apply } of listPhotoCameraMoves(camera))
        moved = apply(moved, step[at++]!);
      return moved;
    },
  );
  return { values, cameras };
}
