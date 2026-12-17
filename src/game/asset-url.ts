// Public-dir assets live at /assets in dev and under the deploy base path in
// production (GitHub Pages project site serves /sa-hatch-a-pet/). Prefixing
// with import.meta.env.BASE_URL keeps both correct.
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
}

// CSS can't call assetUrl, so components pass resolved url() values in via
// custom properties (see .meadow / .guard-scene backgrounds).
export function cssUrl(path: string): string {
  return `url("${assetUrl(path)}")`
}
