# Package photo assets

Keep offline training tools and the Node asset installer in `scripts/`, outside the published runtime source. Keep inference dependencies in `devDependencies`.

Bundle scripts and models through the [asset build](../../../scripts/preparePhotoAssets.ts). Include source and license notices. Serve the assets from the page's origin.

Run detection and segmentation in the calling page. Verify [session reuse and cleanup](sessions.md) on repeated reads and cancellation.
