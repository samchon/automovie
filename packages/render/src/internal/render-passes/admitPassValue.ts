import type { IAutoMovieInspectionPass } from "@automovie/interface";

/**
 * Return a value a parameter takes. A choice that a subject may extend takes any
 * name, because the bodies of a picture decide what it shows.
 *
 * @throws When it is of another type, outside the range or no choice, naming
 *   the pass, the parameter and what is taken.
 */
export function admitPassValue(
  pass: string,
  parameter: IAutoMovieInspectionPass.IParameter,
  value: number | string | boolean,
): number | string | boolean {
  switch (parameter.type) {
    case "number": {
      const { minimum = -Infinity, maximum = Infinity }: typeof parameter =
        parameter;
      if (
        typeof value === "number" &&
        // The request must survive readInspectionNumber after serialization.
        Math.abs(value) <= Number.MAX_SAFE_INTEGER &&
        value >= minimum &&
        value <= maximum
      )
        return value;
      const unit: string = parameter.unit === "" ? "" : ` in ${parameter.unit}`;
      const least: string = minimum === -Infinity
        ? ""
        : ` of at least ${minimum}`;
      const most: string = maximum === Infinity ? "" : ` of at most ${maximum}`;
      return refuse(`a number${unit}${least}${most}`);
    }
    case "choice":
      if (
        (parameter.extensible === true &&
          typeof value === "string" &&
          value !== "") ||
        parameter.choices.some(
          ({ id }: IAutoMovieInspectionPass.IOption): boolean => id === value,
        )
      )
        return value;
      return refuse(
        `one of ${parameter.choices.map(({ id }: IAutoMovieInspectionPass.IOption): string => id).join(", ") || "no choice"}`,
      );
    case "switch":
      if (typeof value === "boolean") return value;
      return refuse("on or off");
  }
  function refuse(taken: string): never {
    throw new Error(
      `Inspection ${pass} ${parameter.id} "${String(value)}" is not ${taken}`,
    );
  }
}
