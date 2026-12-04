export function restore(read, companies) {
  const fresh = { saved: [], compare: [], tasks: {} };
  try {
    const stored = JSON.parse(read());
    if (!stored || typeof stored !== 'object') return fresh;
    const validIds = new Set(companies.map(company => company.id));
    const clean = values => Array.isArray(values) ? [...new Set(values.filter(id => validIds.has(id)))] : [];
    const tasks = {};
    for (const company of companies) {
      const index = stored.tasks?.[company.id];
      if (Number.isInteger(index) && index >= 0 && index < company.tasks.length) tasks[company.id] = index;
    }
    return { saved: clean(stored.saved), compare: clean(stored.compare).slice(0, 3), tasks };
  } catch {
    return fresh;
  }
}

function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function findCompanies(companies, filters) {
  const words = normalize(filters.query ?? '').split(' ').filter(Boolean);
  return companies.filter(company => {
    if (filters.fit && company.fit.status !== filters.fit) return false;
    if (filters.capacity && company.capacity.status !== filters.capacity) return false;
    if (filters.signal && !company.signals.some(signal => signal.kind === filters.signal)) return false;
    const companyText = [
      company.name, company.location, company.sector, company.summary, company.fit.label,
      ...company.signals.map(signal => signal.text)
    ].join(' ');
    return company.tasks.some(task => {
      if (filters.track && task.track !== filters.track) return false;
      if (filters.tech && !task.tech.includes(filters.tech)) return false;
      if (!words.length) return true;
      const text = normalize([companyText, task.track, task.title, task.skills, task.hypothesis, task.deliverable, ...task.tech].join(' '));
      return words.every(word => text.includes(word));
    });
  });
}

export function sortCompanies(companies, mode) {
  const fitPriority = { confirmed: 4, direct: 3, route: 2, unverified: 1 };
  const capacityPriority = { signal: 3, limited: 2, unknown: 1 };
  const signalVariety = company => new Set(company.signals.map(signal => signal.kind)).size;
  const byName = (left, right) => left.name.localeCompare(right.name, 'en');
  if (mode === 'name') return [...companies].sort(byName);
  if (mode === 'activity') {
    return [...companies].sort((left, right) => signalVariety(right) - signalVariety(left) || byName(left, right));
  }
  return [...companies].sort((left, right) =>
    fitPriority[right.fit.status] - fitPriority[left.fit.status] ||
    capacityPriority[right.capacity.status] - capacityPriority[left.capacity.status] ||
    byName(left, right)
  );
}

