# C++ compiler launcher

`emception.js` and `worker-entry.js` are the published `@gameguild/emception-browser` 3.8.0 package
(https://github.com/gameguild-gg/gameguild, folder `tools/emception/packages/browser`), bundled into two files.
jsDelivr cannot bundle this package itself, and a browser only starts a worker from the site's own address, so the
launcher is served from here. The compiler (about 52 MB) is downloaded from
`https://cdn.jsdelivr.net/npm/emception@3.8.0/cdn/` when a learner first runs code that needs it.

The terminal part of the package is left out, because this site shows output in its own panel.

How the files were made: esbuild, `--bundle --format=esm --minify --target=es2022 --drop:console --loader:.py=text`,
from `dist/createEmception.js` + `dist/presets.js` and from `dist/worker-entry.js`.

License: MIT, as stated in the package.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
