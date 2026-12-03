# Image prompting

Write the visual change the request must make. Use the chosen [endpoint's](models.md) syntax for roles, exclusions and settings.

## Structure

<!-- @reference [GPT Image prompting](https://developers.openai.com/api/docs/guides/image-prompting) and [FLUX text to image](https://docs.bfl.ml/flux_3/flux3_image_generate.md) show subject, framing and lighting in generation prompts. -->

For a new image, name its use and subject. Describe where the camera sees the subject, which forms overlap and what the viewer should notice first. Add the materials, palette and light that distinguish the intended look.

Use shot size, angle or focus language to describe the picture. Carry required camera geometry or occlusion through [conditioning](conditioning.md). Set size and aspect through the request fields when available.

Describe the visible alternative for an exclusion. Use a negative-prompt field when the endpoint supports it.

For a revision, write the [edit](editing.md) against an identified base image. For operations such as an exact resize, use the tool's settings.

## Input images

<!-- @reference [FLUX image editing](https://docs.bfl.ml/flux_3/flux3_image_layout.md) distinguishes the base, ordered references and box constraints. The [Scenario image editing skill](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-image-editing/SKILL.md) separates prompt-driven edits from tools that read settings. -->

Name each input with a label the endpoint can resolve. Say what it supplies, such as identity, wardrobe, palette or geometry. Bind each reference to its subject when several appear.

Use the endpoint's documented input order and controls. The first image may select the edit base, mask target or output aspect. If a reference competes with the shot, choose a better view or narrow what it supplies.

For a shot frame with a pose guide and a wardrobe reference, adapt the following wording to the endpoint.

> Use image 1 for framing and pose. Keep the counter in front of the potter's hands. Use image 2 for her face and ochre apron. Keep the potter in focus and the shelves soft.

## Lettering

Quote exact lettering and specify its position, typeface and permitted surrounding text. Read the resulting text at delivery size. Composite fixed lettering if the generator cannot preserve it.

## Rewriting and grounding

When wording or visible facts are fixed, disable optional rewriting or grounding that can change them. If either is used, retain the revised prompt and grounding sources when exposed. Record what the endpoint leaves unobservable.
