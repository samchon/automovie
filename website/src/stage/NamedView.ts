import type { IScene } from "@automovie/gallery";

/**
 * The views a scene record or a button names, one for every drawing of the
 * site: the still, the looping figures, the scene player and the archetype page
 * look from the same side.
 *
 * The angles are those of `render`'s named viewpoints, and a test holds the two
 * together. This module loads no drawing library, so the landing page can use
 * it.
 *
 * @todo Read the angles from `render`, once it publishes its named viewpoints
 *   apart from the drawing library. Then `ANGLES` goes.
 */
export namespace NamedView {
  /** A view's name. */
  export type Name = IScene.ICamera["view"] | "back" | "right" | "left";

  /** Where a view stands about its subject, degrees. */
  export interface IAngles {
    /** About the vertical, 0 on +Z and 90 on +X. */
    azimuth: number;

    /** Above the horizon. */
    elevation: number;
  }

  /** Each view's place; `side` is the right profile. */
  export const ANGLES: Readonly<Record<Name, IAngles>> = {
    "three-quarter": { azimuth: 45, elevation: 20 },
    front: { azimuth: 0, elevation: 0 },
    side: { azimuth: 90, elevation: 0 },
    right: { azimuth: 90, elevation: 0 },
    back: { azimuth: 180, elevation: 0 },
    left: { azimuth: 270, elevation: 0 },
    top: { azimuth: 0, elevation: 90 },
  };

  /**
   * The direction from a subject's middle to a view.
   *
   * @param name The view.
   * @returns The unit direction, world axes.
   */
  export function toward(name: Name): [x: number, y: number, z: number] {
    const { azimuth, elevation }: IAngles = ANGLES[name];
    const turn: number = (azimuth * Math.PI) / 180;
    const rise: number = (elevation * Math.PI) / 180;
    return [
      Math.sin(turn) * Math.cos(rise),
      Math.sin(rise),
      Math.cos(turn) * Math.cos(rise),
    ];
  }

  /**
   * What a button that takes a view says.
   *
   * @param name The view.
   * @returns Its name with a capital.
   */
  export function label(name: Name): string {
    return name[0]!.toUpperCase() + name.slice(1);
  }
}
