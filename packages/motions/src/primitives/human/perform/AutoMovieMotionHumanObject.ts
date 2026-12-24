import type {
  IAutoMovieCompilerNode,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSoftCord,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTextile,
} from "@automovie/interface";

/** Stage objects by declaration. All targets name the placement, not the asset. */
export namespace AutoMovieMotionHumanObject {
  /** The compiler resolves the declared asset's sites in the placement frame. */
  export type IPlacement = Omit<IAutoMovieMotionPerformance.IProp, "points" | "soft" | "subject"> &
    Required<Pick<IAutoMovieMotionPerformance.IProp, "subject">> &
    Partial<Pick<IAutoMovieMotionPerformance.IProp, "points">>;

  /** Place an asset with optional authored points and joint tracks. */
  export function prop(props: IPlacement): IAutoMovieMotionPerformance.IProp {
    return { ...props, points: props.points ?? {} };
  }

  /** Suspend the cord between the endpoints of the owner's named span. */
  export function cord(
    span: string,
    props: IAutoMovieCompilerNode & Omit<IAutoMovieMotionHumanSoftCord, "type" | "span" | "owner"> & {
      readonly owner: IAutoMovieMotionPerformance.IProp;
    },
  ): IAutoMovieMotionPerformance.IProp {
    const { id, location, owner, ...material } = props;
    return {
      id,
      location,
      frame: owner.frame,
      points: {},
      soft: { type: "cord", owner: owner.id, span, ...material },
    };
  }

  /** Resolution, material contact and boundaries of a textile. */
  export type ITextile = Omit<IAutoMovieMotionTextile, "type" | "model">;

  /** Use the placed model for dimensions, thickness and mass. */
  export function textile(
    placement: IPlacement,
    props: ITextile,
  ): IAutoMovieMotionPerformance.IProp {
    return { ...prop(placement), soft: { type: "textile", ...props } };
  }

  /** Select an opening by id or require the prop to have exactly one. */
  export function aperture(
    subject: string,
    id?: string,
  ): IAutoMovieMotionHumanPartKeepClear.IAperture {
    return {
      type: "aperture",
      entity: subject,
      ...(id === undefined ? {} : { id }),
    };
  }

  /** Select a seat by id or require the carrier to have exactly one. */
  export function prepareSeat(
    carrier: string,
    point?: string,
  ): IAutoMovieMotionHumanSeated.ISeat {
    return point === undefined ? { carrier } : { carrier, point };
  }

  /** Follow a grip socket or the bone carrying a worn object. */
  export function prepareGrip(
    grip: IAutoMovieMotionHumanObject.IGrip,
    performer?: string,
  ): IAutoMovieMotionFrameTarget {
    const owner = performer === undefined ? {} : { entity: performer };
    return grip.bone === undefined
      ? {
          type: "site",
          ...owner,
          site: grip.side === "left" ? "gripLeft" : "gripRight",
        }
      : { type: "link", ...owner, link: grip.bone };
  }
}
