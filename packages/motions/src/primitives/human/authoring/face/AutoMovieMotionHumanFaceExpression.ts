import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

/** Declares what a person's face shows while they act. */
export namespace AutoMovieMotionHumanFaceExpression {
  /**
   * Declare an expression over the instants of an action.
   *
   * The part moves no bone, so it stands beside any operation of the body. Give
   * a resting mood the priority `base` and a brief trace over it `micro`.
   *
   * @param props The expression with its envelope or keys, and what of the face
   *   it takes.
   * @returns The operation.
   */
  export function expression<Instant extends string>(
    props: IAutoMovieMotionHumanPartExpression<Instant>["props"],
  ): IAutoMovieMotionHumanPartExpression<Instant> {
    return { type: "expression", props };
  }

  /** What {@link composeFace} joins. */
  export interface IComposition {
    /** What the whole shows, for its findings. */
    readonly name: string;

    /** The recipes to add, each with the share of it that shows. */
    readonly recipes: readonly {
      readonly recipe: IAutoMovieExpressionRecipe;
      readonly weight: number;
    }[];
  }

  /**
   * Declare one expression as the sum of others. The compiler adds them channel
   * by channel and stops every channel at 1.
   *
   * @param props The recipes and their shares.
   * @returns A recipe usable wherever a single one is.
   */
  export function composeFace(props: IComposition): IAutoMovieExpressionRecipe {
    return {
      name: props.name,
      bases: props.recipes.map(({ recipe, weight }) => ({
        type: "recipe",
        recipe,
        weight,
      })),
      channels: {},
    };
  }
}
