import type { IPlaygroundRefusal, ITake } from "@automovie/gallery";

/** What computing a composition gives. */
export type ITakeResult =
  | {
      /** The composition plans. */
      kind: "take";

      /** Its take. */
      take: ITake;
    }
  | {
      /** It does not play as declared. */
      kind: "refusal";

      /** What is wrong, in the packages' words. */
      refusal: IPlaygroundRefusal;

      /** What is drawn all the same, or null when nothing can be. */
      value: ITake | null;
    };
