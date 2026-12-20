import type {
  IAutoMovieMotionMovementGait,
  IAutoMovieMotionMovementVehicle,
} from "@automovie/interface";

/** Draft animal and cart action on the same film clock. */
export namespace AutoMovieMotionAnimalDraft {
  /** The cart follows a named hitch on the moving animal. */
  export interface IProps {
    animal: Omit<IAutoMovieMotionMovementGait, "type">;
    cart: ICart;
  }

  export interface ICart {
    readonly model: IAutoMovieMotionMovementVehicle["model"];
    readonly site: string;
  }

  /**
   * Move a draft animal and keep a cart on its displayed hitch.
   *
   * The animal walks its own gait along its path and the cart is drawn by the
   * hitch site from the animal's first second to its last.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieMotionMovementVehicle {
    const { model, site } = props.cart;
    return {
      type: "vehicle",
      model,
      guide: {
        type: "leader",
        leader: { type: "legged", ...props.animal },
        site,
      },
    };
  }
}
