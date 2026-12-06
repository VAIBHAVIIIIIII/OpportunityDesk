
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' };
const writeTool = 'save_company_research';
const readTool = 'get_research_status';

function response(body, status = 200) {
  return Response.json(body, { status, headers });
}

async function readLimited(request, limit) {
  if (Number(request.headers.get('content-length')) > limit) throw new Error('Request too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('JSON body required.');
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error('Request too large.');
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

async function getRecentBatches(db, limit) {
  const { results } = await db.prepare(
    'SELECT payload FROM research_batches ORDER BY checked_at DESC LIMIT ?'
  ).bind(limit).all();
  const batches = results.map(row => JSON.parse(row.payload));
  if (!batches.some(batch => batch.batchId === initialResearch.batchId)) batches.push(initialResearch);
  return batches.sort((left, right) => right.checkedAt.localeCompare(left.checkedAt)).slice(0, limit);
}

async function addBatch(db, body) {
  const batch = normalizeResearchBatch(body);
  const payload = JSON.stringify(batch);
  await db.prepare('INSERT INTO research_batches (batch_id, checked_at, payload) VALUES (?, ?, ?) ON CONFLICT(batch_id) DO NOTHING')
    .bind(batch.batchId, batch.checkedAt, payload).run();
  const saved = await db.prepare('SELECT payload FROM research_batches WHERE batch_id = ?').bind(batch.batchId).first();
  if (saved?.payload !== payload) throw new Error('This batch ID already belongs to different content. Reuse it only for an identical retry.');
  return { batchId: batch.batchId, checkedAt: batch.checkedAt, count: batch.companies.length };
}

const researchItemSchema = {
  type: 'object', additionalProperties: false,
  required: ['company', 'domain', 'signal', 'evidenceUrl', 'challenge', 'proposal', 'outcome', 'fit'],
  properties: Object.fromEntries(Object.entries({
    company: 'Company name', domain: 'Official company domain, for deduplication',
    signal: 'Verified, attributable observation about current work', evidenceUrl: 'Direct public source',
    challenge: 'Inferred friction or opportunity, as a hypothesis', proposal: 'Specific, realistic summer contribution',
    outcome: 'Measurable deliverable or acceptance test', fit: 'Tie to a relevant skill or work-style preference and note summer timing uncertainty',
    subject: 'Optional concise email subject tied to the proposal',
    hookIdea: 'Optional short focus phrase for a LinkedIn note',
    proof: 'Optional truthful first-person skill tie-in for the email'
  }).map(([key, description]) => [key, { type: 'string', description }]))
};

const researchTools = [
  {
    name: readTool,
    description: 'Read the last three batches and manually prioritized company names and websites. Read before each scheduled run and after saving.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: writeTool,
    description: 'Save a complete private company research batch. This adds proposals for review and has no outreach capability.',
    inputSchema: {
      type: 'object', required: ['batchId', 'checkedAt', 'companies'], additionalProperties: false,
      properties: {
        batchId: { type: 'string', description: 'Lowercase idempotency key unique to this research run' },
        checkedAt: { type: 'string', description: 'ISO timestamp of the research run' },
        companies: { type: 'array', minItems: 30, maxItems: 45, items: researchItemSchema }
      }
    }
  }
];

function toolResult(value, isError = false) {
  return { content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }], isError };
}

async function mcp(request, db) {
  let call;
  try { call = await readLimited(request, 440000); }
  catch { return response({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON' } }, 400); }
  if (call?.jsonrpc !== '2.0' || typeof call.method !== 'string') {
    return response({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } }, 400);
  }
  if (call.id == null) return new Response(null, { status: 202, headers });
  const reply = result => response({ jsonrpc: '2.0', id: call.id, result });
  if (call.method === 'server/discover') {
    return reply({ supportedVersions: ['2026-07-28'], capabilities: { tools: {} } });
  }
  if (call.method === 'initialize') {
    return reply({
      protocolVersion: call.params?.protocolVersion ?? '2026-07-28',
      capabilities: { tools: {} },
      serverInfo: { name: 'Opportunity Desk Research', version: '1.0.0' }
    });
  }
  if (call.method === 'ping') return reply({});
  if (call.method === 'tools/list') return reply({ tools: researchTools });
  if (call.method === 'tools/call') {
    try {
      if (call.params?.name === readTool) {
        const batches = await getRecentBatches(db, 3);
        const { results } = await db.prepare(
          "SELECT json_extract(entry.value, '$.name') AS company, json_extract(entry.value, '$.domain') AS domain, json_extract(entry.value, '$.url') AS website FROM workspace, json_each(workspace.payload, '$.tracker') AS entry WHERE json_extract(entry.value, '$.priority') = 1 LIMIT 30"
        ).bind().all();
        return reply(toolResult({
          batches: batches.map(batch => ({
            batchId: batch.batchId, checkedAt: batch.checkedAt, count: batch.companies.length,
            domains: batch.companies.map(company => company.domain)
          })),
          priorityCompanies: results
        }));
      }
      if (call.params?.name === writeTool) return reply(toolResult(await addBatch(db, call.params.arguments)));
      return reply(toolResult('Unknown tool.', true));
    } catch (error) {
      return reply(toolResult(String(error.message).slice(0, 350), true));
    }
  }
  return response({ jsonrpc: '2.0', id: call.id, error: { code: -32601, message: 'Unknown method' } }, 404);
}

async function userWorkspace(request, db, userId) {
  if (request.method === 'GET') {
    const row = await db.prepare('SELECT revision, payload FROM workspace WHERE user_id = ?').bind(userId).first();
    return response({ revision: row?.revision ?? 0, data: row ? JSON.parse(row.payload) : {} });
  }
  let input;
  try { input = await readLimited(request, 850000); }
  catch { return response({ error: 'Invalid or oversized workspace data.' }, 400); }
  if (!Number.isSafeInteger(input?.revision) || input.revision < 0 || !input.data ||
      typeof input.data !== 'object' || Array.isArray(input.data)) {
    return response({ error: 'Invalid workspace revision or record.' }, 400);
  }
  const payload = JSON.stringify(input.data);
  const next = input.revision + 1;
  const statement = input.revision === 0
    ? db.prepare('INSERT INTO workspace (user_id, revision, payload) VALUES (?, ?, ?) ON CONFLICT(user_id) DO NOTHING').bind(userId, next, payload)
    : db.prepare('UPDATE workspace SET revision = ?, payload = ? WHERE user_id = ? AND revision = ?').bind(next, payload, userId, input.revision);
  const result = await statement.run();
  return result.meta.changes === 1 ? response({ revision: next }) :
    response({ error: 'Your workspace changed in another tab. Reload before saving further edits.' }, 409);
}

export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url);
    const userId = request.headers.get('oai-authenticated-user-id');
    if (pathname === '/mcp' || pathname === '/research-service') {
      if (request.method !== 'POST' || request.headers.has('Origin')) return response({ error: 'MCP requests must be server-to-server POSTs.' }, 405);
      // Sites enforces owner-only access for this service route before requests reach the worker.
      try { return await mcp(request, env.DB); }
      catch { return response({ error: 'Research data is temporarily unavailable.' }, 503); }
    }
    if (pathname.startsWith('/api/')) {
      if (!userId) return response({ error: 'Sign in with your site owner account to open the workspace.' }, 401);
      if (request.method !== 'GET' && request.headers.get('Origin') !== origin) return response({ error: 'Invalid request origin.' }, 403);
      try {
        if (pathname === '/api/workspace' && ['GET', 'PUT'].includes(request.method)) return await userWorkspace(request, env.DB, userId);
        if (pathname === '/api/research' && request.method === 'GET') return response({ batches: await getRecentBatches(env.DB, 12) });
        if (pathname === '/api/research' && request.method === 'POST') {
          try { return response(await addBatch(env.DB, await readLimited(request, 440000))); }
          catch (error) { return response({ error: String(error.message).slice(0, 350) }, 400); }
        }
      } catch {
        return response({ error: 'The private workspace data is temporarily unavailable. Try again shortly.' }, 503);
      }
      return response({ error: 'Unknown endpoint.' }, 404);
    }
    if (pathname === '/hero-marble.webp' && ['GET', 'HEAD'].includes(request.method)) {
      return new Response(request.method === 'HEAD' ? null : marble, {
        headers: { ...headers, 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=3600' }
      });
    }
    const asset = pathname === '/' ? '/index.html' : pathname;
    if (!['GET', 'HEAD'].includes(request.method) || !Object.hasOwn(assets, asset)) {
      return response({ error: 'Page not found.' }, 404);
    }
    const mime = asset.endsWith('.js') ? 'text/javascript' : asset.endsWith('.css') ? 'text/css' : 'text/html';
    return new Response(request.method === 'HEAD' ? null : assets[asset], {
      headers: { ...headers, 'Content-Type': mime + '; charset=utf-8', 'Referrer-Policy': 'no-referrer' }
    });
  }
};

