import { build } from 'esbuild';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const functions = ['fn-operativa', 'fn-financiera', 'fn-migracion', 'fn-registro'];

for (const name of functions) {
  const outdir = join(root, 'dist', name);
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  await build({
    entryPoints: [join(root, name, 'src', 'handler.ts')],
    outfile: join(outdir, 'index.js'),
    bundle: true,
    platform: 'node',
    target: 'node24',
    format: 'cjs',
    sourcemap: false,
    // fn-registro usa el SDK de Cognito incluido en el runtime de Lambda.
    external: ['pg-native', 'cloudflare:sockets', '@aws-sdk/client-cognito-identity-provider'],
    loader: { '.sql': 'text', '.pem': 'text' },
    logLevel: 'warning',
  });
  // `sam build` necesita un manifiesto; el código ya va empaquetado.
  await writeFile(
    join(outdir, 'package.json'),
    JSON.stringify({ name, version: '1.0.0', private: true }, null, 2),
  );
}
