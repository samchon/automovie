import type { AutoMovieMotionHumanChainCore } from "../chain/AutoMovieMotionHumanChainCore";

type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding" | "role">;

/** Name a specialization of an authored composition. */
export namespace AutoMovieMotionHumanActionRow {
  /**
   * Supply the fixed parameters last so a caller cannot change the row's identity.
   * Run the owner once at authoring time. Its full composition, including any
   * grips, support and partner role, goes to the compiler as data.
   */
  export function of<Input extends object, Fixed extends object>(
    name: string,
    owner: (params: Input & Fixed) => Play,
    fixed: Fixed,
  ): (params: Input) => Play {
    return (params: Input): Play => {
      const play = owner({ ...params, ...fixed });
      return {
        ...play,
        name,
        binding: { ...play.binding, family: play.binding?.family ?? play.name },
      };
    };
  }
}
