import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';

const filenames = ['index.html', 'style.css', 'app.js', 'data.js', 'logic.js', 'outreach.js', 'outreach-model.js'];
const assets = Object.fromEntries(await Promise.all(filenames.map(async name => [
  '/' + name,
  await readFile('web/' + name, 'utf8')
])));
const marble = (await readFile('web/hero-marble.webp')).toString('base64');
const models = await readFile('web/outreach-model.js', 'utf8');
const initialResearch = JSON.parse(await readFile('worker/initial-research.json', 'utf8'));
const worker = await readFile('worker/index.js', 'utf8');

await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
await writeFile('dist/server/index.js', 'const assets = ' + JSON.stringify(assets) + ';\n' +
  'const marble = Uint8Array.from(atob(' + JSON.stringify(marble) + '), char => char.charCodeAt(0));\n' +
  'const initialResearch = ' + JSON.stringify(initialResearch) + ';\n' + models.replace(/^export /gm, '') + '\n' + worker);
