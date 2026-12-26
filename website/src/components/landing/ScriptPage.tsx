import type { ReactElement } from "react";

import type { ILandingFilm } from "../../landing/ILandingFilm";

/**
 * An abridged screenplay scene with its beat headings.
 *
 * @param props The film.
 * @returns The page.
 */
export function ScriptPage(props: { film: ILandingFilm }): ReactElement {
  const { film }: { film: ILandingFilm } = props;
  return (
    <article className="am-script-page" aria-label="Abridged screenplay example">
      <p className="am-script-file">Abridged example · {film.file}</p>
      <h2 className="am-script-h1"># {film.heading}</h2>
      <p className="am-script-h2">
        ## {film.section.title}{" "}
        <span className="am-script-anchor">{`{#${film.section.anchor}}`}</span>
      </p>
      <ol className="am-script-beats">
        {film.beats.map(
          (beat: ILandingFilm.IBeat): ReactElement => (
            <li key={beat.anchor}>
              <p className="am-script-h3">
                ### {beat.title}{" "}
                <span className="am-script-anchor">{`{#${beat.anchor}}`}</span>
              </p>
              <p>{beat.text}</p>
            </li>
          ),
        )}
      </ol>
    </article>
  );
}
