import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

import { createClothDetailDriver } from "../../internal/cloth-detail/createClothDetailDriver";

/**
 * Choose how finely each actor's cloth is solved from how large it is drawn.
 *
 * Render measures the camera and the shown cloth. The planner it is given owns
 * the levels, their screen error and the order in which they change.
 */
export namespace AutoMovieRenderClothDetail {
  /** The camera a frame is drawn through. */
  export interface ICamera {
    /** World placement, looking down local -Z. */
    readonly camera: IAutoMovieResolvedCamera;
    /** Vertical field of view of the whole gate, degrees. */
    readonly fovY: number;
    /** Width over height of the whole gate. */
    readonly aspect: number;
    /** Near plane, metres. */
    readonly near: number;
    /** Far plane, metres. */
    readonly far: number;
    /** The delivered window of the gate; omitted, the whole gate. */
    readonly crop?: IAutoMovieDeliveryCrop;
    /** Height of the drawn picture, pixels, of the crop when there is one. */
    readonly height: number;
  }

  /** One actor whose cloth has levels. */
  export interface IActor {
    /** The actor's distinct identity. */
    readonly actor: string;
    /** The soft prop subjects of the garments the actor wears. */
    readonly layers: readonly string[];
    /** Whether the actor's cloth stays at full detail. */
    readonly priority?: boolean;
  }

  /** One actor's shown cloth, as the planner receives it. */
  export interface IMeasuredActor {
    /** The actor's identity. */
    readonly actor: string;
    /** World sphere around every shown layer, metres. */
    readonly sphere: {
      readonly center: IAutoMovieVector3;
      readonly radius: number;
    };
    /** Whether the actor's cloth stays at full detail. */
    readonly priority?: boolean;
  }

  /** One frame of planner input. */
  export interface IPlanProps<State> {
    /** The drawing camera. */
    readonly camera: ICamera;
    /** The actors with shown cloth, in declaration order. */
    readonly actors: readonly IMeasuredActor[];
    /**
     * The state of the preceding call, or null at the first frame, after a cut
     * and after the clock runs back.
     */
    readonly previous: State | null;
    /** Seconds since the preceding call, zero without a previous state. */
    readonly elapsed: number;
  }

  /** The least a planner says of one actor. */
  export interface IChoice {
    /** The actor's identity. */
    readonly actor: string;
    /** Whether the actor's cloth can be in the picture. */
    readonly visible: boolean;
    /** Diameter of the actor's sphere on the drawn picture, pixels. */
    readonly projectedPixels: number;
  }

  /** The planner's choices and the state its next call takes. */
  export interface IPlan<State, Choice extends IChoice> {
    /** One choice per given actor. */
    readonly actors: readonly Choice[];
    /** The state to hand to the next call. */
    readonly state: State;
  }

  /** The actors of one mount and the planner that chooses for them. */
  export interface IDriverProps<State, Choice extends IChoice> {
    /** The actors whose cloth has levels. */
    readonly actors: readonly IActor[];
    /** Chooses every actor's level for one frame. */
    readonly plan: (props: IPlanProps<State>) => IPlan<State, Choice>;
  }

  /** One surface as the scene last drew it. */
  export type IFrame = Pick<IAutoMovieRenderSoftPropFrame, "subject" | "surface">;

  /** One drawn frame. */
  export interface IUpdateProps {
    /** The camera the frame is drawn through. */
    readonly camera: THREE.PerspectiveCamera;
    /** Height of the drawn picture, pixels. */
    readonly height: number;
    /** The frame's second on the subject's clock. */
    readonly time: number;
    /** The surfaces last drawn or, before the first frame, the staged ones. */
    readonly frames: readonly IFrame[];
  }

  /** The planning of one mount, called once per frame. */
  export interface IDriver<Choice extends IChoice> {
    /**
     * Choose every actor's level for one frame. An actor with no surface among
     * `frames` gets no choice.
     */
    update(props: IUpdateProps): readonly Choice[];

    /**
     * Forget the preceding frame, at a camera cut, so its camera is not read as
     * motion.
     */
    cut(): void;
  }

  /**
   * Open the per-frame planning of one mount.
   *
   * @param props The actors and the planner.
   * @returns The frame call, which keeps the planner's state between frames.
   */
  export function createDriver<State, Choice extends IChoice>(
    props: IDriverProps<State, Choice>,
  ): IDriver<Choice> {
    return createClothDetailDriver(props);
  }
}
