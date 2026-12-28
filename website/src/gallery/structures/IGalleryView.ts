/**
 * One archetype as the gallery shows it: what was built, the numbers it was
 * built with and where a person meets it.
 */
export interface IGalleryView {
  /** The archetype's readable name, as the package gives it. */
  name: string;

  /** Side in metres of one cell of the floor grid it is drawn on, which gives the picture its scale. */
  grid: number;

  /** The dimensions and their bands, model figures or derived values. */
  dimensions: IGalleryView.IDimension[];

  /** The affordances, in the package's order; empty for an archetype that declares none. */
  affordances: IGalleryView.IAffordance[];

  /** Every joint that moves, a joint before the ones it carries. */
  joints: IGalleryView.IJoint[];
}
export namespace IGalleryView {
  /** One recorded dimension. */
  export interface IDimension {
    /** The dimension's name. */
    name: string;

    /** The dimension's value, in `unit`. */
    value: number;

    /** The band's least value, or the dimension's value without a band. */
    minimum: number;

    /** The band's greatest value, or the dimension's value without a band. */
    maximum: number;

    /** The unit: `m`, `kg`, `degrees`, `N`, or empty for a ratio or a count; a model's figure carries its dimension's. */
    unit: string;

    /** The band source, the axis and model a figure belongs to, or the derivation label. */
    source: string;
  }

  /** One affordance. */
  export interface IAffordance {
    /** The id an action attaches to. */
    id: string;

    /** What people call the joint, or else whether it is a `hinge` or a `slider`; null for a site that does not move. */
    kind: string | null;

    /**
     * The colour its mark is drawn in, as `#rrggbb`.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    color: string;
  }

  /** One joint. */
  export interface IJoint {
    /** The joint's id in the model. */
    id: string;

    /** How it moves, such as `hinge` or `ball`. */
    kind: string;

    /** The joint that sets it, or several with a comma between them; null for a joint the visitor moves. */
    follows: string | null;

    /** The axes the visitor moves it about or along; empty for a follower. */
    axes: IAxis[];
  }

  /** One free axis of a joint. */
  export interface IAxis {
    /**
     * Its key in the request's state: the joint's id for the first axis, and
     * the id and the axis's name for each further one.
     */
    key: string;

    /** The axis's name when the joint has several, such as `flexion`; null for the only one. */
    name: string | null;

    /** The least travel; minus half a turn for an axis that turns freely. */
    minimum: number;

    /** The greatest travel; half a turn for an axis that turns freely. */
    maximum: number;

    /** The rest coordinate where both ports meet; `0` when absent. */
    home?: number;

    /** `degrees` for a turn, `m` for a slide. */
    unit: string;
  }
}
