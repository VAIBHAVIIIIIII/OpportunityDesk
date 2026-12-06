import { companies } from './data.js';
import { applicationStages, approvedMessage, draftFor, gmailCompose, linkedInHook, proposalFor, publicUrl, researchProposal } from './outreach-model.js';

const initialState = () => ({ reviews: {}, tracker: {}, manual: {} });
const region = () => document.querySelector('#view');
const companyMap = Object.fromEntries(companies.map(company => [company.id, company]));
let workspace = initialState();
let batches = [];
let revision = 0;
let loaded;
let pending = false;
let activeView;
let current;
let draftFields = {};
let editedBody = false;
let filter = '';
let reviewFilter = 'all';
let stageFilter = '';
let external;
let notify;

const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const dateLabel = value => value ? new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short'
}).format(new Date(value)) : '';

async function api(path, options) {
  const result = await fetch(path, options);
  const body = await result.json();
  if (!result.ok) throw new Error(body.error ?? 'The workspace could not be loaded.');
  return body;
}

async function initialLoad() {
  const [storage, research] = await Promise.allSettled([api('/api/workspace'), api('/api/research')]);
  if (storage.status === 'rejected') throw storage.reason;
  revision = storage.value.revision;
  workspace = { ...initialState(), ...storage.value.data };
  if (research.status === 'fulfilled') batches = research.value.batches;
  else notify('Research batches could not be loaded. Reload to try again.', true);
}

function load() {
  if (!loaded) loaded = initialLoad().catch(error => {
    loaded = undefined;
    throw error;
  });
  return loaded;
}

async function update(fn) {
  if (pending) throw new Error('A change is being saved. Try again in a moment.');
  pending = true;
  const next = structuredClone(workspace);
  try {
    fn(next);
    const result = await api('/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision, data: next })
    });
    revision = result.revision;
    workspace = next;
  } finally {
    pending = false;
  }
}

function statusLabel(record) {
  return { approved: 'Approved', rejected: 'Rejected', draft: 'Edited' }[record?.decision] ?? 'To review';
}

function sourceLink(item) {
  const url = publicUrl(item.evidenceUrl);
  return url ? `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(item.sourceLabel || 'Source')}</a>` : '';
}

function recordSnapshot() {
  return {
    ...current,
    title: current.title,
    solution: draftFields.solution,
    note: draftFields.note,
    to: draftFields.to,
    recipientName: draftFields.recipientName,
    subject: draftFields.subject,
    body: draftFields.body,
    updatedAt: new Date().toISOString()
  };
}

async function saveReview(decision) {
  const snapshot = recordSnapshot();
  if (decision !== 'rejected' && !snapshot.solution.trim()) throw new Error('Add a proposal before saving or approving.');
  const company = { name: current.company, domain: current.domain, url: current.evidenceUrl };
  await update(next => {
    next.reviews[current.id] = { ...snapshot, decision };
    if (decision === 'approved' && !next.tracker[current.domain]) {
      next.tracker[current.domain] = { ...company, stage: 'Drafting', since: '', notes: '' };
    }
  });
  refreshDialogueStatus();
  notify({ approved: 'Proposal approved. Review the exact email and recipients before opening Gmail.',
    rejected: 'Proposal rejected.', draft: 'Edits saved. Review and approve when ready.' }[decision], true);
}

function editorDialog() {
  return document.querySelector('#proposal');
}

function refreshDialogueStatus() {
  const dialog = editorDialog();
  const record = workspace.reviews[current.id];
  dialog.querySelector('[data-proposal-status]').textContent = statusLabel(record);
  const stage = workspace.tracker[current.domain]?.stage;
  dialog.querySelector('[data-mark-applied]').hidden = record?.decision !== 'approved' || ['Applied', 'Replied', 'Interview', 'Offer', 'Closed'].includes(stage);
  const send = dialog.querySelector('[data-open-send]');
  send.disabled = !approvedMessage(record, draftFields);
}

function fillDraft() {
  const next = draftFor(current, draftFields.solution, draftFields.recipientName);
  draftFields = { ...draftFields, ...next };
  editorDialog().querySelector('[name="subject"]').value = next.subject;
  editorDialog().querySelector('[name="body"]').value = next.body;
}

function openEditor(item, opener) {
  current = item;
  const saved = workspace.reviews[item.id];
  const solution = saved?.solution ?? item.proposal;
  const template = draftFor(item, solution, saved?.recipientName ?? '');
  draftFields = {
    solution, note: saved?.note ?? '', to: saved?.to ?? '',
    recipientName: saved?.recipientName ?? '', subject: saved?.subject ?? template.subject, body: saved?.body ?? template.body
  };
  editedBody = Boolean(saved?.body && saved.body !== template.body);
  external = opener;
  const dialog = editorDialog();
  dialog.innerHTML = `<div class="profile-bar">
    <div><p class="company-meta">${esc(item.company)} · May–July 2027</p><h2 id="proposal-title" class="profile-title">Review proposal</h2></div>
    <div class="pills"><span class="pill inferred" data-proposal-status></span><button type="button" class="icon-button" data-close-proposal aria-label="Close proposal">×</button></div>
  </div>
  <div class="profile-body proposal-body">
    <p class="local-feedback" role="status" data-proposal-feedback hidden></p>
    <h3>${esc(item.title)}</h3>
    <div class="profile-cards evidence-grid">
      <section class="profile-card"><span class="pill verified">${item.id.startsWith('manual-') ? 'Your observation' : 'Verified signal'}</span><p>${esc(item.signal || 'Add a source in your company record before treating this as verified.')}</p>${sourceLink(item)}</section>
      <section class="profile-card"><span class="pill inferred">Inferred challenge</span><p>${esc(item.challenge || 'No challenge has been documented yet.')}</p></section>
    </div>
    <form id="proposal-form">
      <label for="solution" class="field-label">Your proposed contribution</label>
      <textarea name="solution" id="solution" rows="4" maxlength="3000" required>${esc(solution)}</textarea>
      ${item.outcome ? `<p class="proposal-extra"><strong>Scope and outcome</strong> ${esc(item.outcome)}</p>` : ''}
      ${item.fit ? `<p class="proposal-extra"><strong>Why it fits</strong> ${esc(item.fit)}</p>` : ''}
      <label for="proposal-note" class="field-label">Your private notes or additions</label>
      <textarea name="note" id="proposal-note" rows="2" maxlength="2500">${esc(draftFields.note)}</textarea>
      <div class="proposal-actions">
        <button type="button" class="button" data-review="draft">Save edits</button>
        <button type="button" class="button" data-review="rejected">Reject</button>
        <button type="button" class="button primary" data-review="approved">Approve proposal</button>
      </div>

      <div class="outreach-head">
        <div><h3>Outreach email</h3><p class="company-meta">Use a verified work address for the relevant engineering lead, founder or recruiter.</p></div>
        <button type="button" class="button" data-refresh-draft>Regenerate from proposal</button>
      </div>
      ${item.contacts?.length ? `<div class="people-note">${item.contacts.map(group => `
        <p><strong>${esc(group.name)}</strong> ${group.contacts.map(contact => publicUrl(contact.url)
          ? `<a href="${esc(publicUrl(contact.url))}" rel="noopener noreferrer" target="_blank">${esc(contact.name)}</a>`
          : esc(contact.name)).join(' · ')}</p>`).join('')}</div>` : ''}
      <div class="outreach-fields">
        <label class="field-label">To <input name="to" maxlength="800" placeholder="name@company.com" value="${esc(draftFields.to)}"></label>
        <label class="field-label">Greeting name <input name="recipientName" maxlength="100" placeholder="Optional" value="${esc(draftFields.recipientName)}"></label>
      </div>
      <label class="field-label">Subject <input name="subject" maxlength="240" value="${esc(draftFields.subject)}"></label>
      <label class="field-label">Email body <textarea name="body" rows="10" maxlength="8500">${esc(draftFields.body)}</textarea></label>
      <p class="field-help">You approve the final recipients, subject and body here, then send from Gmail. A draft only counts as applied when you record it.</p>
      <div class="proposal-actions">
        <button type="button" class="button" data-copy-email>Copy email</button>
        <button type="button" class="button primary" data-open-send>Review final email</button>
        <button type="button" class="button" data-mark-applied hidden>Record as applied</button>
      </div>
      <div data-final-email class="final-email" hidden></div>

      <div class="outreach-head"><div><h3>LinkedIn connection note</h3><p class="company-meta">Copy it and send from your LinkedIn account.</p></div><button type="button" class="button" data-copy-hook>Copy note</button></div>
      <p id="connection-note" class="note-preview"></p>
      <small id="connection-count"></small>
    </form>
  </div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('modal-open');
  dialog.querySelector('[data-close-proposal]').focus();
  const hook = linkedInHook(item);
  dialog.querySelector('#connection-note').textContent = hook;
  dialog.querySelector('#connection-count').textContent = Array.from(hook).length + '/300 characters';
  refreshDialogueStatus();
}

function researchItems() {
  const all = new Map();
  for (const company of companies) {
    company.tasks.forEach((task, index) => {
      const proposal = proposalFor(company, index);
      all.set(proposal.id, proposal);
    });
  }
  for (const batch of batches) {
    for (const company of batch.companies) {
      const proposal = researchProposal(company);
      if (!all.has(proposal.id)) all.set(proposal.id, proposal);
    }
  }
  for (const item of Object.values(workspace.manual)) all.set(item.id, item);
  for (const item of Object.values(workspace.reviews)) {
    if (!all.has(item.id)) all.set(item.id, item);
  }
  return all;
}

function renderResearch(reset = false) {
  if (reset) {
    region().innerHTML = `<section class="comparison">
      <div class="list-top"><div><h2>Research queue</h2><p id="research-status"></p></div>
      <button type="button" class="button" data-read-batches>Refresh research</button></div>
      <div class="outreach-fields queue-controls">
        <label class="field-label">Find a company or idea <input type="search" id="research-query" placeholder="Company, challenge, or proposal" value="${esc(filter)}"></label>
        <label class="field-label">Review status <select id="research-filter">
          <option value="all">All proposals</option><option value="new">To review</option>
          <option value="draft">Edited</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
        </select></label>
      </div>
      <div id="research-cards" class="cards"></div>
      <details class="import-research"><summary>Import research results</summary>
        <p class="field-help">Import a batch JSON with a batch ID, check timestamp and at least 30 unique company records.</p>
        <label class="field-label">Research batch JSON <input id="research-upload" type="file" accept="application/json,.json"></label>
      </details>
    </section>`;
    document.querySelector('#research-filter').value = reviewFilter;
  }
  const status = document.querySelector('#research-status');
  status.textContent = batches.length
    ? 'Latest batch · ' + batches[0].companies.length + ' companies · ' + dateLabel(batches[0].checkedAt) + ' IST'
    : 'No research batch has been imported yet.';
  const query = filter.trim().toLowerCase();
  const proposals = [...researchItems().values()].filter(item => {
    const decision = workspace.reviews[item.id]?.decision ?? 'new';
    return (reviewFilter === 'all' || reviewFilter === decision) &&
      [item.company, item.title, item.signal, item.challenge, item.proposal].join(' ').toLowerCase().includes(query);
  });
  document.querySelector('#research-cards').innerHTML = proposals.length ? proposals.map(item => {
    const decision = workspace.reviews[item.id];
    return `<article class="card">
      <div><div class="company-meta">${esc(item.company)} · ${esc(item.domain)}</div><h3>${esc(item.title)}</h3></div>
      <p class="summary">${esc(item.challenge || 'Add context and review your idea.')}</p>
      <div class="pills"><span class="pill ${decision?.decision === 'approved' ? 'verified' : 'inferred'}">${statusLabel(decision)}</span></div>
      <div class="card-actions"><button type="button" class="button primary" data-proposal-id="${esc(item.id)}">Review proposal</button>${sourceLink(item)}</div>
    </article>`;
  }).join('') : '<div class="empty"><h3>No matching proposals</h3><p>Change the search or review status.</p></div>';
}

function renderTracker() {
  const rows = Object.values(workspace.tracker);
  const visible = rows.filter(row => !stageFilter || row.stage === stageFilter);
  const option = (value, chosen) => `<option value="${esc(value)}" ${value === chosen ? 'selected' : ''}>${esc(value)}</option>`;
  region().innerHTML = `<section class="comparison">
    <div class="list-top"><div><h2>Application tracker</h2><p>${rows.length} tracked · ${rows.filter(row => row.since).length} applied</p></div>
    <button type="button" class="button primary" data-manual-add>Add company</button></div>
    <div class="tracker-filter"><label class="field-label">Application stage
      <select id="tracker-filter"><option value="">All stages</option>${applicationStages.map(stage => option(stage, stageFilter)).join('')}</select>
    </label></div>
    ${visible.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Tracked applications"><table>
      <thead><tr><th scope="col">Company</th><th scope="col">Stage</th><th scope="col">Applied on</th><th scope="col">Details</th></tr></thead>
      <tbody>${visible.map(row => `<tr><th scope="row">${esc(row.name)}</th>
        <td><label class="sr-only" for="stage-${esc(row.domain)}">Stage for ${esc(row.name)}</label><select id="stage-${esc(row.domain)}" data-track-stage="${esc(row.domain)}">
          ${applicationStages.map(stage => option(stage, row.stage)).join('')}</select></td>
        <td>${esc(row.since || '—')}</td>
        <td><button class="button" type="button" data-manual-edit="${esc(row.domain)}">View details</button></td></tr>`).join('')}</tbody>
    </table></div>` : '<div class="empty"><h3>No applications in this view</h3><p>Add a company manually, or approve a proposal to start tracking it.</p></div>'}
    </section>`;
}

function renderManual(domain, opener) {
  const saved = workspace.tracker[domain] ?? {};
  const manual = workspace.manual['manual-' + domain] ?? {};
  const dialog = editorDialog();
  const options = applicationStages.map(stage => `<option ${stage === saved.stage ? 'selected' : ''}>${stage}</option>`).join('');
  external = opener;
  dialog.innerHTML = `<div class="profile-bar"><h2 id="proposal-title" class="profile-title">${saved.name ? 'Company details' : 'Add company'}</h2>
      <button type="button" class="icon-button" data-close-proposal aria-label="Close company editor">×</button></div>
    <form class="profile-body" id="manual-form" data-domain="${esc(domain ?? '')}">
      <p class="local-feedback" role="status" data-proposal-feedback hidden></p>
      <div class="outreach-fields">
        <label class="field-label">Company name <input name="company" value="${esc(saved.name)}" required maxlength="100"></label>
        <label class="field-label">Company website <input name="website" placeholder="https://company.com" value="${esc(saved.url)}" ${domain ? '' : 'required'}></label>
        <label class="field-label">Stage <select name="stage">${options}</select></label>
        <label class="field-label">Applied on <input type="date" name="since" value="${esc(saved.since)}"></label>
      </div>
      <label class="research-priority"><input name="priority" type="checkbox" ${saved.priority ? 'checked' : ''}> Prioritize this company in future research</label>
      <label class="field-label">Private notes <textarea name="notes" rows="3" maxlength="2500">${esc(saved.notes)}</textarea></label>
      <details ${manual.id ? 'open' : ''}><summary>Add an idea to the research queue</summary>
        <label class="field-label">Evidence URL <input name="evidence" type="url" value="${esc(manual.evidenceUrl)}"></label>
        <label class="field-label">Observed work <textarea name="signal" rows="2" maxlength="1400">${esc(manual.signal)}</textarea></label>
        <label class="field-label">Inferred challenge <textarea name="challenge" rows="2" maxlength="1400">${esc(manual.challenge)}</textarea></label>
        <label class="field-label">Proposed contribution <textarea name="proposal" rows="3" maxlength="3000">${esc(manual.proposal)}</textarea></label>
      </details>
      <div class="proposal-actions"><button class="button primary" type="submit">Save company</button></div>
    </form>`;
  dialog.showModal();
  document.body.classList.add('modal-open');
}

function reviewFinalEmail() {
  const record = workspace.reviews[current.id];
  const message = approvedMessage(record, draftFields);
  if (!message) throw new Error('Approve the proposal and enter a valid work address, subject, and email body.');
  const destination = editorDialog().querySelector('[data-final-email]');
  destination.hidden = false;
  destination.innerHTML = `<h4>Confirm this email</h4>
    <p><strong>To</strong> ${esc(message.to.join(', '))}</p><p><strong>Subject</strong> ${esc(message.subject)}</p>
    <p class="note-preview">${esc(message.body)}</p>
    <a class="button primary" href="${esc(gmailCompose(message.to, message.subject, message.body))}" target="_blank" rel="noopener noreferrer">Approve email and open Gmail</a>`;
  destination.querySelector('a').focus();
}

function companyProposal(id, index) {
  const company = companyMap[id];
  const item = proposalFor(company, index);
  item.contacts = [['Engineering & leadership', company.decision], ['Recruiting', company.recruiting]]
    .filter(([, contacts]) => contacts.length)
    .map(([name, contacts]) => ({
      name, contacts: contacts.map(([label, role, key]) => ({ name: label + ' (' + role + ')', url: company.sources[key][1] }))
    }));
  return item;
}

export function activateOutreach(sendNotice) {
  notify = sendNotice;
  editorDialog().addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    if (activeView === 'research') renderResearch();
    if (activeView === 'tracker') renderTracker();
    if (external?.isConnected) external.focus({ preventScroll: true });
  });
  document.addEventListener('input', event => {
    const target = event.target;
    if (target.id === 'research-query') {
      filter = target.value;
      renderResearch();
    }
    if (!target.closest('#proposal-form') || !Object.hasOwn(draftFields, target.name)) return;
    draftFields[target.name] = target.value;
    const finalEmail = editorDialog().querySelector('[data-final-email]');
    finalEmail.hidden = true;
    finalEmail.replaceChildren();
    if (target.name === 'body') editedBody = true;
    if (!editedBody && (target.name === 'solution' || target.name === 'recipientName')) fillDraft();
    refreshDialogueStatus();
    if (target.name === 'solution' && draftFields.solution.trim() !== workspace.reviews[current.id]?.solution?.trim()) {
      editorDialog().querySelector('[data-open-send]').disabled = true;
      editorDialog().querySelector('[data-proposal-status]').textContent = 'Unsaved edits';
    }
  });
  document.addEventListener('change', async event => {
    const target = event.target;
    try {
      if (target.id === 'research-filter') {
        reviewFilter = target.value;
        renderResearch();
      }
      if (target.id === 'tracker-filter') {
        stageFilter = target.value;
        renderTracker();
      }
      if (target.dataset.trackStage) {
        const domain = target.dataset.trackStage;
        await update(next => {
          const row = next.tracker[domain];
          row.stage = target.value;
          if (['Applied', 'Replied', 'Interview', 'Offer'].includes(row.stage) && !row.since) {
            row.since = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format();
          }
        });
        renderTracker();
        notify('Application stage saved.', true);
      }
      if (target.id === 'research-upload' && target.files[0]) {
        const file = target.files[0];
        if (file.size > 440000) throw new Error('Research file is too large.');
        const payload = JSON.parse(await file.text());
        const result = await api('/api/research', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        batches = (await api('/api/research')).batches;
        renderResearch();
        notify(result.count + ' company proposals imported.', true);
      }
    } catch (error) { notify(error.message, true); }
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    try {
      if (data.proposalId) {
        await load();
        const item = researchItems().get(data.proposalId);
        if (item?.id.startsWith('curated-')) {
          const [, company, index] = item.id.split('-');
          openEditor(companyProposal(company, Number(index)), button);
        } else if (item) openEditor(item, button);
      }
      if (data.reviewCompany) {
        await load();
        document.querySelector('#detail').close();
        openEditor(companyProposal(data.reviewCompany, Number(data.index)), null);
      }
      if ('closeProposal' in data) editorDialog().close();
      if (data.review) {
        const finalEmail = editorDialog().querySelector('[data-final-email]');
        finalEmail.hidden = true;
        finalEmail.replaceChildren();
        await saveReview(data.review);
      }
      if ('refreshDraft' in data) {
        editedBody = false;
        fillDraft();
        editorDialog().querySelector('[data-final-email]').hidden = true;
        notify('Email updated from your proposed contribution.', true);
      }
      if ('copyHook' in data) {
        await navigator.clipboard.writeText(editorDialog().querySelector('#connection-note').textContent);
        notify('LinkedIn note copied.', true);
      }
      if ('copyEmail' in data) {
        await navigator.clipboard.writeText(draftFields.subject + '\n\n' + draftFields.body);
        notify('Email draft copied.', true);
      }
      if ('openSend' in data) reviewFinalEmail();
      if ('markApplied' in data) {
        await update(next => {
          const row = next.tracker[current.domain];
          row.stage = 'Applied';
          row.since ||= new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format();
        });
        refreshDialogueStatus();
        notify('Application recorded.', true);
      }
      if ('manualAdd' in data || 'manualEdit' in data) renderManual(data.manualEdit, button);
      if ('readBatches' in data) {
        batches = (await api('/api/research')).batches;
        renderResearch();
        notify('Research queue refreshed.', true);
      }
    } catch (error) { notify(error.message, true); }
  });
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id === 'proposal-form') event.preventDefault();
    if (form.id !== 'manual-form') return;
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    const url = publicUrl(fields.website.includes('://') ? fields.website : 'https://' + fields.website);
    if (!url) {
      notify('Enter the full company website, including https://.', true);
      return;
    }
    const domain = form.dataset.domain || new URL(url).hostname.replace(/^www\./, '');
    try {
      await update(next => {
        next.tracker[domain] = { name: fields.company.trim(), domain, url, stage: fields.stage, since: fields.since, notes: fields.notes, priority: fields.priority === 'on' };
        if (fields.proposal.trim()) {
          const id = 'manual-' + domain;
          next.manual[id] = {
            id, company: fields.company.trim(), domain, title: 'Your project idea', signal: fields.signal.trim(),
            evidenceUrl: publicUrl(fields.evidence), challenge: fields.challenge.trim(), proposal: fields.proposal.trim(),
            sourceLabel: 'Your source', outcome: '', fit: '', hookIdea: 'a scoped engineering improvement'
          };
        }
      });
      editorDialog().close();
      notify('Company saved.', true);
    } catch (error) { notify(error.message, true); }
  });
}

export async function renderOutreach(view) {
  activeView = view;
  if (!['research', 'tracker'].includes(view)) return;
  region().innerHTML = '<p class="field-help" role="status">Loading your private workspace…</p>';
  try {
    await load();
    if (activeView !== view) return;
    if (view === 'research') renderResearch(true);
    if (view === 'tracker') renderTracker();
  } catch (error) {
    if (activeView === view) region().innerHTML = `<div class="empty"><h3>Workspace unavailable</h3><p>${esc(error.message)}</p></div>`;
  }
}

