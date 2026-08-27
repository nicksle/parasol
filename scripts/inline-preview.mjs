/* Folds the Vite build into one self-contained preview.html at the project
   root: no assets folder, no server, double-clickable. Runs automatically
   after `npm run build`. This is exactly how the shared preview link is made. */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const assets = join(root, 'dist', 'assets')

/* hashed filenames accumulate across builds — take the newest of each type */
const newest = (ext) =>
  readdirSync(assets)
    .filter((f) => f.endsWith(ext))
    .map((f) => ({ f, t: statSync(join(assets, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)[0]?.f

const cssFile = newest('.css')
const jsFile = newest('.js')
if (!cssFile || !jsFile) throw new Error('dist/assets is missing a build — run npm run build first')

const css = readFileSync(join(assets, cssFile), 'utf8')
const js = readFileSync(join(assets, jsFile), 'utf8').replaceAll('</script', '<\\/script')

writeFileSync(join(root, 'preview.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Parasol</title>
<style>
${css}
html, body { height: 100%; }
</style>
</head>
<body>
<div id="root"></div>
<script type="module">
${js}
</script>
</body>
</html>
`)

console.log(`preview.html written — ${cssFile} + ${jsFile} inlined`)
