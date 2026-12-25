import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";

/** A thing that is brought before somebody and stays there. */
export type IPresented = IPresented.IPlaced | IPresented.ILaid;
export namespace IPresented {
  /** It stands at a place and touches nothing there. */
  export interface IPlaced extends AutoMovieMotionReach.ITarget {
    /** The variant. */
    readonly type: "placed";
  }

  /** It is laid on a site. */
  export interface ILaid {
    /** The variant. */
    readonly type: "laid";

    /** What it touches, `a`, and the site of the thing, `b`. Both face each other. */
    readonly touch: IAutoMovieMotionJoin;
  }
}
