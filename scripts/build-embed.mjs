import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { build } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const outPath = process.argv[2]

if (!outPath) {
  console.error('Usage: node scripts/build-embed.mjs <output-html-path>')
  process.exit(1)
}

const pwaStubPlugin = {
  name: 'stub-virtual-pwa-register',
  resolveId(id) {
    if (id === 'virtual:pwa-register') return '\0virtual:pwa-register'
    return null
  },
  load(id) {
    if (id === '\0virtual:pwa-register') {
      return 'export function registerSW() { return async () => {}; }'
    }
    return null
  },
}

const tempOutDir = path.join(rootDir, 'node_modules', '.tmp-embed-dist')
fs.rmSync(tempOutDir, { recursive: true, force: true })

await build({
  root: rootDir,
  configFile: false,
  base: './',
  logLevel: 'warn',
  plugins: [pwaStubPlugin, react()],
  build: {
    outDir: tempOutDir,
    emptyOutDir: true,
    assetsInlineLimit: 1000000,
    cssCodeSplit: false,
    rollupOptions: {
      input: path.join(rootDir, 'src', 'main.tsx'),
      output: {
        format: 'iife',
        name: 'DinoZooTycoonApp',
        entryFileNames: 'bundle.js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
})

const jsCode = fs.readFileSync(path.join(tempOutDir, 'bundle.js'), 'utf8')
let cssCode = ''
const assetsDir = path.join(tempOutDir, 'assets')
if (fs.existsSync(assetsDir)) {
  for (const file of fs.readdirSync(assetsDir)) {
    if (file.endsWith('.css')) {
      cssCode += fs.readFileSync(path.join(assetsDir, file), 'utf8') + '\n'
    }
  }
}

const svgRaw = fs.readFileSync(path.join(rootDir, 'public', 'icons', 'icon.svg'), 'utf8')
const svgDataUri = `data:image/svg+xml;base64,${Buffer.from(svgRaw, 'utf8').toString('base64')}`

// Escape closing script tags inside JS string literals so HTML parser never terminates <script> early
const safeJs = jsCode.replace(/<\/script/gi, '<\\/script')

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="${svgDataUri}" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
    />
    <title>Dino Zoo Tycoon — Live Preview</title>
    <style>
${cssCode}
/* Explicit embed height override so inline <agent-embed> never collapses to 0px */
html, body, #root, .app-shell {
  height: 680px !important;
  min-height: 680px !important;
  max-height: 680px !important;
}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>
${safeJs}
    </script>
  </body>
</html>
`

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, html, 'utf8')
console.log(`Built self-contained IIFE preview (${(html.length / 1024).toFixed(1)} KiB) -> ${outPath}`)
