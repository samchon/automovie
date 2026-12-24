/** The scene the landing page follows, and the documents a production holds for it. */
export interface ILandingFilm {
  /** The screenplay scene file's path in a production. */
  file: string;

  /** The scene file's H1. */
  heading: string;

  /** The section the beats belong to, its H2. */
  section: { anchor: string; title: string };

  /** The beats, H3s, in order. */
  beats: ILandingFilm.IBeat[];

  /** A brief file the beats cite. */
  brief: { file: string; text: string[] };

  /** The brief decisions the beats cite, as the graph labels them, such as `ren.md#stance`. */
  decisions: string[];

  /** The scene modules and the beats they stage. */
  modules: { file: string; beats: string[] }[];

  /** The first beat's record, as the screenplay writes it. */
  record: string[];
}
export namespace ILandingFilm {
  /** One beat of the screenplay. */
  export interface IBeat {
    /** Its anchor. */
    anchor: string;

    /** Its heading. */
    title: string;

    /** What happens, as the screenplay says it. */
    text: string;

    /** The brief decisions the beat's record cites, by their labels in `decisions`. */
    cites: string[];
  }
}
