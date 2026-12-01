import type {
  IAutoMovieMotionStride,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A leg's range of motion on the ground, as the box towr's kinematic model
 * declares for each foot (ethz-adrl/towr d6c6787,
 * towr/include/towr/models/kinematic_model.h). towr gives each robot's box as
 * numbers; here it bounds the disc the leg's soft reach cuts from the ground at
 * the standing height: its centre is the sole under the leg's first joint, and
 * its fore-and-aft deviation the disc's half chord along the nominal stance's
 * side line.
 */
export namespace leggedRange {
  export interface IProps {
    /* The leg's first joint at rest, in the body's frame. */
    joint: IAutoMovieVector3;
    /* The tip's joint at rest, in the body's frame. */
    tip: IAutoMovieVector3;
    /* The sole at rest, in the body's frame. */
    sole: IAutoMovieVector3;
    /* How far the tip's joint may lie from the first joint. */
    reach: number;
  }

  /* The box, or nothing for a leg that stands beyond its soft reach. */
  export function read(
    props: IProps,
  ): IAutoMovieMotionStride.IRange | undefined {
    const { joint, tip, sole, reach } = props;
    const height: number = joint.y - tip.y;
    const square: number = reach * reach - height * height;
    const side: number = joint.x - tip.x;
    if (!(square > side * side)) return undefined;
    return {
      nominal: {
        x: joint.x + (sole.x - tip.x),
        y: sole.y,
        z: joint.z + (sole.z - tip.z),
      },
      deviation: {
        x: Math.sqrt(square),
        y: 0,
        z: Math.sqrt(square - side * side),
      },
    };
  }
}
