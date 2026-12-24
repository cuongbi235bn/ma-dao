// Gói cả game (code, Three.js, phông chữ) thành một file HTML bấm đúp là chạy: npm run build
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync } from 'node:fs'
import { mark } from './intro.js'

const RANGE = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'
}
const face = (name, pkg, wght, sub, file = `-variable/${pkg}/files/${pkg}-${sub}-wght-normal`) => `@font-face{font-family:'${name}';font-weight:${wght};font-display:swap;unicode-range:${RANGE[sub]};src:url(data:font/woff2;base64,${read(`node_modules/@fontsource${file}.woff2`, 'base64')}) format('woff2')}`
const fonts = Object.keys(RANGE).flatMap(sub => [face('Baloo 2', 'baloo-2', '400 800', sub), face('Nunito', 'nunito', '200 1000', sub), face('Sigmar One', '', 400, sub, `/sigmar-one/files/sigmar-one-${sub}-400-normal`)]).join('\n')

const js = (await build({ entryPoints: ['main.js'], bundle: true, minify: true, format: 'esm', write: false })).outputFiles[0].text
const css = (await build({ entryPoints: ['bundle.css'], bundle: true, loader: { '.svg': 'dataurl' }, minify: true, write: false })).outputFiles[0].text

const src = read('index.html', 'utf8'), HEAD = /<!-- dev -->[\s\S]*<!-- \/dev -->/
if (!HEAD.test(src)) throw Error('index.html thiếu khối <!-- dev -->')
writeFileSync('Ma-Dao.html', src.replace(HEAD, () => `<style>${fonts}\n${css}</style>\n<script type="module">${js}</script>`))
writeFileSync('beestudio.svg', mark)
console.log('Ma-Dao.html', Math.round(read('Ma-Dao.html').length / 1024) + ' KB')
