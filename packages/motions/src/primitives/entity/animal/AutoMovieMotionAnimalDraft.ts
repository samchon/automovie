import type {
  IAutoMovieMotionAnimalDraft,
  IAutoMovieMotionMovementVehicle,
} from "@automovie/interface";

/** Draft animal and cart action on the same film clock. */
export namespace AutoMovieMotionAnimalDraft {
  /**
   * Move a draft animal and keep a cart on its displayed hitch.
   *
   * The animal walks its own gait along its path and the cart is drawn by the
   * hitch site from the animal's first second to its last.
   */
  export function prepare<
    Gait extends string,
    Effector extends string,
    Animal extends string,
    Cart extends string,
  >(
    props: IAutoMovieMotionAnimalDraft.IProps<Gait, Effector, Animal, Cart>,
  ): IAutoMovieMotionMovementVehicle {
    const { entity, vehicle, site } = props.cart;
    return {
      type: "vehicle",
      entity,
      vehicle,
      guide: {
        type: "leader",
        leader: { type: "legged", ...props.animal },
        site,
      },
    };
  }
}
