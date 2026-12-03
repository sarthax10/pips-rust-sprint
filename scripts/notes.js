// Bundles the notes editor (CodeMirror 6 + marked + DOMPurify) into src/notes.bundle.js and copies its CSS.
const path = require('path'), fs = require('fs');
const src = path.join(__dirname, '..', 'src');
require('esbuild').buildSync({
  entryPoints: [path.join(src, 'notes', 'app.js')],
  bundle: true, minify: true, format: 'iife', target: 'chrome130', legalComments: 'eof',
  outfile: path.join(src, 'notes.bundle.js')
});
fs.copyFileSync(path.join(src, 'notes', 'notes.css'), path.join(src, 'notes.css'));
console.log('notes.bundle.js written,', fs.statSync(path.join(src, 'notes.bundle.js')).size, 'bytes');
