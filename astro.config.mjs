import { defineConfig } from 'astro/config'
// BASE is set by the GitHub Pages workflow, where the site lives in a sub-folder.
export default defineConfig({ base: process.env.BASE || '/', trailingSlash: 'always', devToolbar: { enabled: false } })
