# {{name}}

An AutoMovie production: the folder of one film, made with your coding agent.

## Start

Install, then open this folder in your coding agent.

```bash
pnpm install
pnpm run dev
```

In a workspace, run `pnpm install` at the workspace root instead, and open the workspace root in your coding agent. `dev` opens a page that plays your films. Tell your agent the film you want; it asks what you want to decide before it writes.

## Where to look

Where each part of the film is kept.

| What | Where |
| --- | --- |
| What you commissioned and decided | `PROJECT.md` |
| The screenplay, one file per scene | `docs/body/screenplay/` |
| The 3D film | The page `pnpm run dev` serves |
| Rendered videos | `media/automovie/<film>/videos/` |

AutoMovie owns `AGENTS.md` and `.agents/`, and replaces them when you update AutoMovie. Every other file is yours.

The [guide](https://automovie.dev/docs/first-film/) explains each step, from the first conversation to the finished video.
