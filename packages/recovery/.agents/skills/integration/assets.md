# Package photo assets

Keep offline training tools and the Node asset installer in `scripts/`, outside the published runtime source. Keep inference dependencies in `devDependencies`.

Bundle workers and models through the [asset build](../../../scripts/preparePhotoAssets.ts). Include source and license notices. Serve the assets from the page's origin.
