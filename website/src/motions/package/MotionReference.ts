import {
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGrammar,
} from "@automovie/motions";

import type { IMotionReference } from "../structures/IMotionReference";
import { MotionInventory } from "./MotionInventory";

/**
 * The motion vocabulary as the reference pages list it, read from the installed
 * `@automovie/motions` while the site is exported: the actions of
 * `AutoMovieMotionHumanActions`, the lexicon's families and rows from
 * `HUMAN_LEXICON`, and the grammar from `AutoMovieMotionHumanGrammar`. A table
 * the installed release lacks is left empty, so a release that adds one fills
 * the pages with no change here.
 */
export namespace MotionReference {
  /**
   * Everything the reference lists.
   *
   * @returns The reference.
   */
  export function read(): IMotionReference {
    const lexicon: unknown = MotionInventory.lexicon();
    const families: Record<string, { name: string }[]> =
      typeof lexicon === "object" && lexicon !== null
        ? (lexicon as Record<string, { name: string }[]>)
        : {};
    const grammar: unknown = AutoMovieMotionHumanGrammar;

    // A row is the same law object its public owner exports, such as
    // `AutoMovieMotionHumanInstrument.bowViolin`, so that owner names it.
    function row(name: string, law?: unknown): IMotionReference.IRow {
      return {
        name,
        namespace: law === undefined ? null : MotionInventory.namespace(law),
      };
    }
    // A closed chain method keeps its chain page. Any other action is linked
    // to the public owner that exports its law.
    const chain: Readonly<Record<string, unknown>> =
      AutoMovieMotionHumanChain.subject("a") as unknown as Readonly<
        Record<string, unknown>
      >;
    const laws: ReturnType<typeof MotionInventory.exported> =
      MotionInventory.exported();
    return {
      actions: Object.keys(AutoMovieMotionHumanActions).map(
        (name: string): IMotionReference.IRow =>
          typeof chain[name] === "function"
            ? row(name)
            : row(name, laws.get(name)),
      ),
      families: Object.entries(families).map(
        ([name, members]: [
          string,
          { name: string }[],
        ]): IMotionReference.IFamily => ({
          name,
          rows: members.map(
            (member: { name: string }): IMotionReference.IRow =>
              row(member.name, member),
          ),
        }),
      ),
      grammar:
        typeof grammar === "object" && grammar !== null
          ? (grammar as IMotionReference["grammar"])
          : null,
    };
  }
}
