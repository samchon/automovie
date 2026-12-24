import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

/** Refuse one stated part of a garment. */
export function createGarmentError(
  declaration: Pick<IAutoMovieGarmentDeclaration, "name">,
  axis: string,
  value: unknown,
  reason: string,
  fix: string = `correct "${axis}" or the figures it was written from`,
  feasible: IAutoMovieArchetypeError["feasible"] = null,
): IAutoMovieArchetypeError {
  return {
    domain: "archetype",
    severity: "error",
    path: axis,
    expected: reason,
    kind: "parameter",
    archetype: declaration.name,
    axis,
    value,
    feasible,
    reason,
    fix,
  };
}
