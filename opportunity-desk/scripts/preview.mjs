import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';

await import('./build.mjs');
const { default: worker } = await import('../dist/server/index.js');
const sql = new DatabaseSync(':memory:');
sql.exec(await readFile('drizzle/0000_workspace.sql', 'utf8'));

const DB = {
  prepare(text) {
    const statement = sql.prepare(text);
    return {
      bind(...args) {
        return {
          first: async () => statement.get(...args),
          all: async () => ({ results: statement.all(...args) }),
          run: async () => ({ meta: statement.run(...args) })
        };
      }
    };
  }
};

const flag = name => {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
};

createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, 'http://' + incoming.headers.host);
    const headers = new Headers(incoming.headers);
    headers.set('oai-authenticated-user-id', 'local-preview');
    const request = new Request(url, {
      method: incoming.method, headers,
      ...(['GET', 'HEAD'].includes(incoming.method) ? {} : { body: Readable.toWeb(incoming), duplex: 'half' })
    });
    const response = await worker.fetch(request, { DB });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch (error) {
    outgoing.writeHead(500);
    outgoing.end('Preview error: ' + error.message);
  }
}).listen(Number(flag('--port') ?? process.env.PORT ?? 4173), flag('--host') ?? '127.0.0.1');
