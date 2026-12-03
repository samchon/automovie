# Generated sound

<!-- @reference [Seedance task creation](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) and [Veo 3.1 capabilities](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) distinguish native sound output from the ability to take audio as an input. -->

When the selected video endpoint supplies commissioned sound, specify its lines, effects and ambience under [video prompts](../video/diffusion/prompts.md#sound). Check its audio input roles separately from native sound output.

If sound is outside scope, use the endpoint's mute option or omit its sound in assembly. Check the [delivered tracks](../production/project-context.md#the-delivery-profile).

When the model generates speech, allow time for the words, pauses and reaction. Check the speaker, wording and timing against the moving picture.

A description and seed can yield different voices across requests. Define each voice once in the [shared description](../video/diffusion/prompts.md#shared-description). Supply an accepted voice reference when the endpoint can bind it to the speaker and the scene needs that consistency.

Compare voices across cuts under [listening](listening.md#listening-and-acceptance). For drift, consider a retake or [performance conversion](diffusion/cloning.md#performance-conversion) if it preserves the approved performance and voice.

Keep the native take when its sound meets the commission. If a cue fails, keep the usable material and choose between a retake, a localized repair and a separate [source](acquisition.md). Record the choice and [sync the repair](../video/diffusion/finishing.md#partial-repair).
