import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";

/**
 * Whether a performer leads each entity: whether it reads a performer, or an
 * entity a performer leads, taken in plan order.
 */
export function leading(
  input: IAutoMovieMotionHumanPerformance.IInput,
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  order: readonly number[],
): readonly boolean[] {
  const led: boolean[] = entities.map((): boolean => false);
  for (const index of order)
    led[index] = (entities[index]!.reads ?? []).some(
      (read: string): boolean =>
        input.performers.some(
          (p: IAutoMovieMotionHumanPerformer): boolean => p.subject === read,
        ) ||
        entities.some(
          (e: IAutoMovieMotionHumanPerformance.IEntity, i: number): boolean =>
            e.id === read && led[i]!,
        ),
    );
  return led;
}
