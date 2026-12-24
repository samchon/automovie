import type { ReactElement } from "react";

import type { ILandingFilm } from "../../landing/ILandingFilm";

/**
 * A screenplay scene file as a production holds it, with its beats.
 *
 * @param props The film.
 * @returns The page.
 */
export function ScriptPage(props: { film: ILandingFilm }): ReactElement {
  const { film }: { film: ILandingFilm } = props;
  return (
    <article className="am-script-page" aria-label="The screenplay scene file">
      <p className="am-script-file">{film.file}</p>
      <h3 className="am-script-h1"># {film.heading}</h3>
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
