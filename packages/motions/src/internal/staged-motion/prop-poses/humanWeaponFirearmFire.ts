import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";
import { stagedPropFireLaw } from "./HumanWeaponPresent";

/**
 * Fire one shot: `HumanWeaponPresent.fire` under its firearm name.
 */
export const humanWeaponFirearmFire: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWeaponPresent.IWield> =
  {
    ...stagedPropFireLaw,
    name: "fireFirearm",
  };
