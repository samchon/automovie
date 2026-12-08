import type { IAutoMovieScheduleCue } from "@automovie/interface";

export interface ITracks {
  has(subject: string): boolean;
  read(subject: string): readonly IAutoMovieScheduleCue[];
}
