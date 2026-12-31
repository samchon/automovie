import type { IPhotoControlEstimate } from "../../../photo/runtime/IPhotoControlEstimate";
import type { IPhotoControl } from "./IPhotoControl";
import type { IPhotoControlErrors } from "./IPhotoControlErrors";
import type { IPhotoFitReader } from "./IPhotoFitReader";

/** Estimate synthetic mesh controls from a prepared silhouette coefficient reader. */
export async function estimatePhotoFitControls(
  reader: IPhotoFitReader,
  profile: (number | null)[],
): Promise<IPhotoControlEstimate | null> {
  let errors: number[] | null = null;
  const [controls] = await reader.predict(
    [profile],
    (row: IPhotoControlErrors): void => {
      errors = row.values.slice();
    },
  );
  if (!controls || errors === null) return null;
  return {
    names: reader.fit.controls.map(({ name }: IPhotoControl): string => name),
    controls,
    errors,
  };
}
