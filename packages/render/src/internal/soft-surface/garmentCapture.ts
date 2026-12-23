import type {
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieMaterial,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

/** A missing layer aborts the frame before the scene can publish an incomplete outfit. */
export function garmentCapture(
  layers: readonly IAutoMovieGarmentLayer[],
): (
  t: number,
) => readonly IAutoMovieRenderSoftPropFrame[] {
  const subjects: Set<string> = new Set();
  const bound: { history: IAutoMovieGarmentHistory; material: IAutoMovieMaterial }[] = [];
  for (const { history,finish } of layers) {
    if (
      !history.subject.trim() ||
      subjects.has(history.subject) ||
      history.material !== finish.id
    )
      throw new Error("Invalid garment binding for " + history.subject);
    subjects.add(history.subject);
    const { r, g, b, a } = finish.baseColor;
    const opacity: number = finish.opacity ?? a ?? 1;
    if (![r, g, b, a ?? 1, opacity, finish.metallic, finish.roughness].every(
      (value: number): boolean => value >= 0 && value <= 1,
    )) throw new Error("Invalid garment finish for " + history.subject);
    bound.push({
      history,
      material: {
        // The inside of a hem or a cuff shows too.
        name: null, emissive: null, baseColorTexture: null, doubleSided: true,
        ...finish, baseColor: { ...finish.baseColor }, opacity,
      },
    });
  }
  return (t: number): readonly IAutoMovieRenderSoftPropFrame[] =>
    bound.map((
      { history, material },
    ): IAutoMovieRenderSoftPropFrame => {
      const frame: IAutoMovieGarmentHistory.IFrame | null = history.sample(t);
      if (
        !frame || frame.time !== t || frame.surface.domain !== history.subject
      )
        throw new Error("Missing garment pose for " + history.subject + " at " + t);
      return { subject: history.subject,surface: frame.surface,status: "derived", material };
    });
}
