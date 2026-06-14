import type { NextConfig } from "next";

/**
 * Static export for GitHub Pages.
 *
 * On GitHub Pages a project site is served from https://<user>.github.io/<repo>,
 * so assets must be prefixed with the repo name. We drive that from an env var
 * (set in CI) so local `next dev`/`next build` keep working at the root path.
 *
 * Set NEXT_PUBLIC_BASE_PATH="/<repo>" in the GitHub Actions workflow.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Static export cannot use the default (server) image optimizer.
  images: { unoptimized: true },
  // Emit /path/index.html so deep links resolve on a static host.
  trailingSlash: true,
};

export default nextConfig;
