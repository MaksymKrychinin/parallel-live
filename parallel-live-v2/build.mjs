// Bundles the real-ES-module app (js/main.tsx and everything it imports)
// into a single browser-ready script. React/ReactDOM/Peer stay as CDN
// UMD globals (see index.html) — JSX compiles to the classic
// React.createElement runtime so it keeps using them, no `import React`.
import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

const options = {
  entryPoints: ['js/main.tsx'],
  outfile: 'dist/bundle.js',
  bundle: true,
  format: 'iife',
  target: 'es2019',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('Watching for changes...');
} else {
  await esbuild.build(options);
}
