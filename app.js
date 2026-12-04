import { companies, reviewedOn } from './data.js';
import { activateOutreach, renderOutreach } from './outreach.js';
import { findCompanies, restore, sortCompanies } from './logic.js';

const state = restore(() => localStorage.getItem('opportunity-desk-2027'), companies);
const filters = { query: '', track: '', tech: '', fit: '', capacity: '', signal: '', sort: 'pursuit' };
const views = new Set(['explore', 'shortlist', 'compare', 'research', 'tracker']);
const profileSections = { tasks: 'Intern tasks', signals: 'Verified evidence', fit: 'Feasibility', people: 'People' };
const fields = {
  size: 'Team structure',
  mentor: 'Mentorship',
  capacity: 'Hiring capacity',
  history: 'Internship history',
  urgency: 'Urgency',
  fit: 'May–July 2027 fit'
};

const region = document.querySelector('#view');
const dialog = document.querySelector('#detail');
const tray = document.querySelector('#tray');
const list = Object.fromEntries(companies.map(company => [company.id, company]));
let activeView = 'explore';
let activeProfile;
let activeSection = 'tasks';
let restoreFocus;
let toastTimer;

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const icon = name => `<span class="icon ${name}" aria-hidden="true"></span>`;
const pill = (label, type = '') => `<span class="pill ${type}">${escape(label)}</span>`;

function updateSavedState() {
  try {
    localStorage.setItem('opportunity-desk-2027', JSON.stringify(state));
  } catch {
    announce('Browser storage is unavailable. Changes will last for this visit.', true);
  }
}

function announce(message, showToast = false) {
  document.querySelector('#announcement').textContent = message;
  if (showToast) {
    const local = document.querySelector('#proposal[open] [data-proposal-feedback]');
    if (local) {
      local.textContent = message;
      local.hidden = false;
      return;
    }
    const toast = document.querySelector('#toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
  }
}

function links(company, ids) {
  if (!ids?.length) return '';
  return `<div class="sources">${ids.map(id => {
    const [label, url] = company.sources[id];
    return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
  }).join('')}</div>`;
}

function mark(company) {
  return `<span aria-hidden="true" class="company-mark ${company.color}">${escape(company.mark)}</span>`;
}

function actionButton(company, type, extra = '') {
  const selected = (type === 'save' ? state.saved : state.compare).includes(company.id);
  if (type === 'save') {
    return `<button class="icon-button" data-action="save" data-id="${company.id}" type="button"
      aria-pressed="${selected}" aria-label="Shortlist ${escape(company.name)}" title="Shortlist ${escape(company.name)}">${icon('bookmark')}</button>`;
  }
  return `<button class="button ${selected ? 'selected' : ''} ${extra}" data-action="compare" data-id="${company.id}" type="button"
    aria-pressed="${selected}" aria-label="Compare ${escape(company.name)}">${icon(selected ? 'check' : 'plus')} ${selected ? 'Added' : 'Compare'}</button>`;
}

function profileButton(company, label = 'View profile') {
  return `<button class="button primary" data-action="open" data-id="${company.id}" type="button">${label}</button>`;
}

function companyCard(company) {
  const matchedTaskCount = company.tasks.filter(task =>
    (!filters.track || task.track === filters.track) && (!filters.tech || task.tech.includes(filters.tech))
  ).length;
  const taskLabel = filters.track || filters.tech
    ? `${matchedTaskCount} matching ${matchedTaskCount === 1 ? 'task' : 'tasks'}`
    : `${company.tasks.length} inferred tasks`;
  return `<article class="card">
    <div class="card-header">
      <div class="identity">
        ${mark(company)}
        <div><h3>${escape(company.name)}</h3><div class="company-meta">${escape(company.sector)} · ${escape(company.location)}</div></div>
      </div>
      ${actionButton(company, 'save')}
    </div>
    <p class="summary">${escape(company.summary)}</p>
    <div class="pills">${pill(`${company.signals.length} verified signals`, 'verified')} ${pill(taskLabel, 'inferred')}</div>
    <div class="sides">
      <div><span class="caption">Summer path</span><span class="value">${escape(company.fit.label)}</span></div>
      <div><span class="caption">Hiring capacity</span><span class="value">${escape(company.capacity.label)}</span></div>
    </div>
    <div class="card-actions">${profileButton(company)} ${actionButton(company, 'compare')}</div>
  </article>`;
}

function options(values) {
  return values.map(([value, label]) => `<option value="${escape(value)}">${escape(label)}</option>`).join('');
}

function filterField(key, label, values) {
  return `<div><label for="filter-${key}">${label}</label><select id="filter-${key}" data-filter="${key}">${options(values)}</select></div>`;
}

const taskValues = key => [...new Set(companies.flatMap(company => company.tasks.flatMap(task => task[key])))].sort();
const pairs = values => values.map(value => [value, value]);
const filterFields = [
  ['track', 'Engineering track', [['', 'All tracks'], ...pairs(taskValues('track'))]],
  ['tech', 'Technology', [['', 'All technologies'], ...pairs(taskValues('tech'))]],
  ['fit', 'Summer path', [['', 'Any summer path'], ['direct', 'Direct conversation'], ['route', 'Intern route documented'], ['unverified', 'Timing unverified']]],
  ['capacity', 'Hiring capacity', [['', 'Any capacity evidence'], ['signal', 'Engineering hiring signal'], ['limited', 'Limited public signal'], ['unknown', 'Unknown']]],
  ['signal', 'Verified signal type', [['', 'All signal types'], ...pairs([...new Set(companies.flatMap(company => company.signals.map(signal => signal.kind)))].sort())]]
];

function renderDirectory() {
  const saved = activeView === 'shortlist';
  region.innerHTML = `<div class="workspace">
    <aside class="filters" aria-labelledby="filter-title">
      <div class="filters-top"><h2 id="filter-title">Filters</h2><button class="quiet-button" type="button" data-action="reset">Reset all</button></div>
      <div class="field-grid">${filterFields.map(field => filterField(...field)).join('')}</div>
      <p class="field-help">Track and technology must match the same task. Pursuit priority puts direct conversations and documented intern routes first, then hiring evidence.</p>
    </aside>
    <section aria-labelledby="directory-title">
      <div class="list-top">
        <div><h2 id="directory-title">${saved ? 'Your shortlist' : 'Explore companies'}</h2><p id="result-count" role="status" aria-live="polite"></p></div>
        <div class="sort"><label class="sr-only" for="sort">Sort companies</label><select id="sort" data-filter="sort">
          ${options([['pursuit', 'Pursuit priority'], ['name', 'Company A–Z'], ['activity', 'Signal variety']])}
        </select></div>
      </div>
      <div class="search-wrap">${icon('search-icon')}<label class="sr-only" for="company-search">Search companies, tasks or technologies</label>
        <input type="search" id="company-search" placeholder="Search companies, tasks, or tech" autocomplete="off"></div>
      <div id="card-list" class="cards"></div>
      <div class="legend">
        <span>${pill('Verified', 'verified')} Publicly documented signal</span>
        <span>${pill('Inferred', 'inferred')} Proposed intern scope</span>
        <span>Sources checked ${reviewedOn}</span>
      </div>
    </section>
  </div>`;
  document.querySelector('#company-search').value = filters.query;
  region.querySelectorAll('[data-filter]').forEach(select => { select.value = filters[select.dataset.filter]; });
  updateResults();
}

function updateResults() {
  const pool = activeView === 'shortlist' ? state.saved.map(id => list[id]) : companies;
  const matches = sortCompanies(findCompanies(pool, filters), filters.sort);
  document.querySelector('#result-count').textContent = `${matches.length} of ${pool.length} ${pool.length === 1 ? 'company' : 'companies'}`;
  const cards = document.querySelector('#card-list');
  cards.classList.toggle('cards', Boolean(matches.length));
  cards.innerHTML = matches.length ? matches.map(companyCard).join('') : activeView === 'shortlist' && !pool.length
    ? '<div class="empty"><h3>No shortlisted companies yet</h3><p>Use the bookmark button on a company to save it on this device.</p><a class="button primary" href="#explore">Explore companies</a></div>'
    : '<div class="empty"><h3>No matching companies</h3><p>Try a different search term or clear the filters.</p><button class="button" data-action="reset" type="button">Clear filters</button></div>';
}

function comparisonRow(label, selected, makeCell) {
  return `<tr><th scope="row">${label}</th>${selected.map(company => `<td>${makeCell(company)}</td>`).join('')}</tr>`;
}

function selectedTask(company) {
  return company.tasks[state.tasks[company.id] ?? 0];
}

function feasibilityCell(company, field) {
  const item = company[field];
  return `<strong>${escape(item.label)}</strong><span class="reason">${escape(item.detail)}</span>${links(company, item.sources)}`;
}

function renderCompare() {
  const selected = state.compare.map(id => list[id]);
  const rows = [
    ['Task to compare', company => `<label class="sr-only" for="task-${company.id}">Task for ${escape(company.name)}</label>
      <select id="task-${company.id}" data-task="${company.id}">${company.tasks.map((task, index) =>
        `<option value="${index}" ${selectedTask(company) === task ? 'selected' : ''}>${escape(task.title)}</option>`
      ).join('')}</select>
      <span class="reason">${pill('Inferred', 'inferred')} ${escape(selectedTask(company).weeks)}</span>`],
    ['Deliverable', company => escape(selectedTask(company).deliverable)],
    ['Technology & skills', company => `<div class="pills">${selectedTask(company).tech.map(value => pill(value)).join('')}</div><span class="reason">${escape(selectedTask(company).skills)}</span>`],
    ['Task evidence', company => `${escape(selectedTask(company).hypothesis)}${links(company, selectedTask(company).sources)}`],
    ['Needs from the team', company => escape(selectedTask(company).dependency)],
    ...['fit', 'mentor', 'capacity', 'history', 'urgency', 'size'].map(field => [fields[field], company => feasibilityCell(company, field)]),
    ['Next move', company => escape(company.next)]
  ];
  region.innerHTML = `<section class="comparison" aria-labelledby="compare-title">
    <h2 id="compare-title">Compare opportunities</h2>
    <p class="description">Select a task per company and compare its scope, dependencies and summer feasibility.</p>
    ${selected.length ? `${selected.length === 1 ? '<p class="description">Add another company to compare side by side. <a href="#explore">Explore companies</a></p>' : ''}
    <div class="table-wrap" tabindex="0" role="region" aria-label="Opportunity comparison table">
      <table>
        <thead><tr><th scope="col">Decision criteria</th>${selected.map(company => `<th scope="col"><div class="identity">
          ${mark(company)} ${escape(company.name)}</div><div class="table-actions">${profileButton(company, 'Profile')}
          <button type="button" class="button" data-action="compare" data-id="${company.id}" aria-label="Remove ${escape(company.name)} from comparison">Remove</button>
          </div></th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label, makeCell]) => comparisonRow(label, selected, makeCell)).join('')}</tbody>
      </table>
    </div>` : '<div class="empty"><h3>No companies selected</h3><p>Add up to three companies using the Compare button on their cards.</p><a href="#explore" class="button primary">Explore companies</a></div>'}
  </section>`;
}

function renderProfile() {
  const company = list[activeProfile];
  let content;
  switch (activeSection) {
    case 'signals':
      content = `<h3>Verified engineering evidence</h3>
        <p class="panel-intro">Public sources checked ${reviewedOn}.</p>
        <div class="profile-cards">${company.signals.map(signal => `<article class="profile-card">
          <div class="pills">${pill('Verified', 'verified')} ${pill(signal.kind)} ${signal.date ? pill(signal.date) : ''}</div>
          <p>${escape(signal.text)}</p>${links(company, [signal.source])}</article>`).join('')}</div>`;
      break;
    case 'fit':
      content = `<h3>Internship feasibility</h3>
        <p class="panel-intro">Summer dates, stipend and a named supervisor are confirmed only when a source explicitly documents them.</p>
        <div class="profile-cards">${Object.entries(fields).map(([field, label]) => `<article class="profile-card">
          <div class="field-label" style="margin-top:0">${label}</div>${feasibilityCell(company, field)}</article>`).join('')}</div>`;
      break;
    case 'people':
      content = `<h3>Decision-makers and recruiting</h3>
        <div class="profile-cards">${[['Engineering & leadership', company.decision], ['Recruiting & people operations', company.recruiting]].map(([label, people]) => `
          <section class="profile-card people-list"><h4>${label}</h4>
          ${people.length ? people.map(([name, role, source]) => `<div><strong>${escape(name)}</strong>
            <p>${escape(role)}</p>${links(company, [source])}</div>`).join('') : '<p class="unknown">A named recruiter or public recruiting channel was unavailable in the sources reviewed.</p>'}
          </section>`).join('')}</div>`;
      break;
    default:
      content = `<h3>Proposed summer scopes</h3>
        <p class="panel-intro">These are project proposals based on public engineering signals. Technologies are suggested for the scope.</p>
        <div class="profile-cards">${company.tasks.map((task, index) => `<article class="profile-card">
          <div class="pills">${pill('Inferred', 'inferred')} ${pill(task.weeks)} ${pill(task.track)}</div>
          <h4>${escape(task.title)}</h4>
          <p>${escape(task.hypothesis)}</p>
          <div class="pills">${task.tech.map(tech => pill(tech)).join('')}</div>
          <p><strong>Skills</strong><br>${escape(task.skills)}</p>
          <p><strong>Deliverable</strong><br>${escape(task.deliverable)}</p>
          <p><strong>Needs from the team</strong><br>${escape(task.dependency)}</p>
          <strong>Supporting evidence</strong>${links(company, task.sources)}
          <button class="button primary proposal-link" type="button" data-review-company="${company.id}" data-index="${index}">Review and draft outreach</button>
        </article>`).join('')}</div>`;
  }
  dialog.innerHTML = `<div class="profile-bar">
    <div class="identity">${mark(company)}<div><h2 id="detail-title" class="profile-title">${escape(company.name)}</h2>
      <div class="company-meta">${escape(company.sector)} · ${escape(company.location)}</div></div></div>
    <div class="pills">${actionButton(company, 'save')} ${actionButton(company, 'compare')}
      <button type="button" class="icon-button" data-action="close" aria-label="Close company profile">${icon('close')}</button>
    </div>
  </div>
  <div class="profile-body">
    ${pill(company.fit.label, company.fit.status)}
    <p class="summary">${escape(company.summary)}</p>
    <div class="profile-nav" role="group" aria-label="Profile sections">
      ${Object.entries(profileSections).map(([key, label]) => `<button type="button" data-section="${key}" aria-pressed="${activeSection === key}">${label}</button>`).join('')}
    </div>
    <section class="profile-panel">${content}</section>
    <aside class="next-step"><strong>Next move</strong><p>${escape(company.next)}</p></aside>
  </div>`;
}

function updateChrome() {
  document.querySelectorAll('nav [data-view]').forEach(link => {
    if (link.dataset.view === activeView) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('#saved-count').textContent = state.saved.length;
  document.querySelector('#compare-count').textContent = state.compare.length;
  tray.hidden = !state.compare.length || activeView === 'compare';
  tray.innerHTML = `<div class="shell tray-inner"><div class="tray-list">
    <strong>Compare ${state.compare.length}/3</strong>
    ${state.compare.map(id => `<button type="button" class="tray-chip" data-action="compare" data-id="${id}" aria-label="Remove ${escape(list[id].name)} from comparison">
      ${escape(list[id].name)} ${icon('close')}</button>`).join('')}</div>
    <a class="button primary" href="#compare">View comparison</a>
  </div>`;
}

function switchView(moveFocus = false) {
  const hash = location.hash.slice(1);
  activeView = views.has(hash) ? hash : 'explore';
  const outreach = ['research', 'tracker'].includes(activeView);
  document.body.classList.toggle('outreach-page', outreach);
  renderOutreach(activeView);
  if (activeView === 'compare') renderCompare();
  else if (!outreach) renderDirectory();
  updateChrome();
  if (moveFocus) {
    window.scrollTo(0, 0);
    region.focus({ preventScroll: true });
  }
}

function recoverFocus(container, query) {
  (container.querySelector(query) ?? container.querySelector('button, a, input, select') ?? region).focus({ preventScroll: true });
}

function changeSelection(button, action, id) {
  const key = action === 'save' ? 'saved' : 'compare';
  const entries = state[key];
  const isSelected = entries.includes(id);
  if (!isSelected && key === 'compare' && entries.length >= 3) {
    announce('Compare up to three companies. Remove a selection to add another.', true);
    return;
  }
  const inDialog = dialog.contains(button);
  const inTray = tray.contains(button);
  state[key] = isSelected ? entries.filter(entry => entry !== id) : [...entries, id];
  updateSavedState();
  updateChrome();
  if (activeView === 'compare') renderCompare();
  else updateResults();
  if (inDialog) renderProfile();
  const actionQuery = `[data-action="${action}"][data-id="${id}"]`;
  if (inTray && tray.hidden) recoverFocus(region, actionQuery);
  else recoverFocus(inDialog ? dialog : inTray ? tray : region, actionQuery);
  const target = action === 'save' ? 'shortlist' : 'comparison';
  announce(`${list[id].name} ${isSelected ? 'removed from' : 'added to'} ${target}.`);
}

document.querySelector('#metrics').innerHTML = [
  [companies.length, 'Companies researched'],
  [companies.reduce((sum, company) => sum + company.signals.length, 0), 'Verified signals'],
  [companies.reduce((sum, company) => sum + company.tasks.length, 0), 'Inferred tasks'],
  [companies.filter(company => company.fit.status === 'confirmed').length, 'Confirmed summer slots']
].map(([number, label]) => `<div class="metric"><strong>${number}</strong><span>${label}</span></div>`).join('');

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { id, action, section } = button.dataset;
  if (section && dialog.open) {
    activeSection = section;
    renderProfile();
    recoverFocus(dialog, `[data-section="${section}"]`);
    return;
  }
  switch (action) {
    case 'reset':
      Object.assign(filters, { query: '', track: '', tech: '', fit: '', capacity: '', signal: '', sort: 'pursuit' });
      renderDirectory();
      region.querySelector('#company-search').focus();
      break;
    case 'open':
      activeProfile = id;
      activeSection = 'tasks';
      restoreFocus = button;
      renderProfile();
      dialog.showModal();
      dialog.scrollTop = 0;
      document.body.classList.add('modal-open');
      dialog.querySelector('[data-action="close"]').focus();
      break;
    case 'close':
      dialog.close();
      break;
    case 'save':
    case 'compare':
      changeSelection(button, action, id);
      break;
  }
});

dialog.addEventListener('close', () => {
  if (document.querySelector('#proposal').open) return;
  document.body.classList.remove('modal-open');
  if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true });
  else recoverFocus(region, `[data-action="open"][data-id="${activeProfile}"]`);
});

document.addEventListener('input', event => {
  if (event.target.id === 'company-search') {
    filters.query = event.target.value;
    updateResults();
  }
});

document.addEventListener('change', event => {
  const { filter, task } = event.target.dataset;
  if (filter) {
    filters[filter] = event.target.value;
    updateResults();
  }
  if (task) {
    const wrap = region.querySelector('.table-wrap');
    const scroll = wrap.scrollLeft;
    state.tasks[task] = Number(event.target.value);
    updateSavedState();
    renderCompare();
    region.querySelector('.table-wrap').scrollLeft = scroll;
    recoverFocus(region, `[data-task="${task}"]`);
    announce(`Comparison updated for ${list[task].name}.`);
  }
});

activateOutreach(announce);
window.addEventListener('hashchange', () => switchView(true));
switchView();

