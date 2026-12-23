// Static export: the prototype has no server, so it can be hosted anywhere (GitHub Pages, Vercel, S3).
// ASSET_PREFIX is set by the deploy workflow, because Pages serves the app from /<repository>/.
const prefix = process.env.ASSET_PREFIX;
export default { output: 'export', ...(prefix ? { assetPrefix: prefix } : {}) };
