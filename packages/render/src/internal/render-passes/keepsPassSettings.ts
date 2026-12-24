import type { IAutoMovieInspectionPass } from "@automovie/interface";

/**
 * Whether a pass takes every setting of another at the same place, with the
 * same default and every value of a choice, so that a request written for the
 * other means the same.
 */
export function keepsPassSettings(
  pass: Pick<IAutoMovieInspectionPass, "parameters">,
  other: Pick<IAutoMovieInspectionPass, "parameters">,
): boolean {
  return other.parameters.every(
    (kept: IAutoMovieInspectionPass.IParameter, index: number): boolean => {
      const own: IAutoMovieInspectionPass.IParameter | undefined =
        pass.parameters[index];
      if (own?.id !== kept.id || own.default !== kept.default) return false;
      if (own.type === "number" && kept.type === "number")
        return (
          (own.minimum ?? -Infinity) <= (kept.minimum ?? -Infinity) &&
          (own.maximum ?? Infinity) >= (kept.maximum ?? Infinity)
        );
      if (own.type === "choice" && kept.type === "choice")
        return kept.choices.every(
          ({ id }: IAutoMovieInspectionPass.IOption): boolean =>
            own.choices.some(
              (offered: IAutoMovieInspectionPass.IOption): boolean =>
                offered.id === id,
            ),
        );
      return own.type === kept.type;
    },
  );
}
