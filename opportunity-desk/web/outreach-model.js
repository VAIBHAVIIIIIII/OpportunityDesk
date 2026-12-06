export const applicationStages = ['Watching', 'Drafting', 'Applied', 'Replied', 'Interview', 'Offer', 'Closed'];
export const researchMinimum = 30;

export function cleanText(value, limit) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

export function publicUrl(value) {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && !url.username && !url.password && url.hostname.includes('.') ? url.href : '';
  } catch {
    return '';
  }
}

export function domainOf(value) {
  const domain = publicUrl(value.includes('://') ? value : 'https://' + value);
  return domain ? new URL(domain).hostname.replace(/^www\./, '') : '';
}

export function normalizeResearchBatch(input) {
  const batchId = cleanText(input?.batchId, 72);
  const checkedAt = cleanText(input?.checkedAt, 35);
  if (!/^[a-z0-9][a-z0-9-]{3,71}$/.test(batchId) || !checkedAt.includes('T') || !Number.isFinite(Date.parse(checkedAt))) {
    throw new Error('Provide a unique lowercase batchId and an ISO timestamp in checkedAt.');
  }
  if (!Array.isArray(input.companies) || input.companies.length < researchMinimum || input.companies.length > 45) {
    throw new Error('A complete batch needs 30 to 45 companies.');
  }
  const seen = new Set();
  const reviewed = input.companies.map(item => {
    const record = {
      company: cleanText(item?.company, 100),
      domain: domainOf(cleanText(item?.domain, 180)),
      signal: cleanText(item?.signal, 1400),
      evidenceUrl: publicUrl(item?.evidenceUrl),
      challenge: cleanText(item?.challenge, 1400),
      proposal: cleanText(item?.proposal, 1900),
      outcome: cleanText(item?.outcome, 950),
      fit: cleanText(item?.fit, 950)
    };
    if (Object.values(record).some(value => !value)) throw new Error('Every company needs a public source, signal, inferred challenge, proposal, outcome and fit.');
    if (seen.has(record.domain)) throw new Error('Duplicate company domain in the same batch.');
    seen.add(record.domain);
    for (const [key, limit] of Object.entries({ subject: 160, hookIdea: 96, proof: 460 })) {
      const value = cleanText(item[key], limit);
      if (value) record[key] = value;
    }
    return record;
  });
  return { batchId, checkedAt: new Date(checkedAt).toISOString(), companies: reviewed };
}

export function proposalFor(company, index = 0) {
  const task = company.tasks[index] ?? company.tasks[0];
  const [sourceLabel, evidenceUrl] = company.sources[task.sources[0]];
  const notes = company.signals.filter(signal => task.sources.includes(signal.source));
  const domain = domainOf({ methdai: 'methdai.com', sarvam: 'sarvam.ai', appsmith: 'appsmith.com', postman: 'postman.com', zerodha: 'zerodha.com' }[company.id] ?? evidenceUrl);
  return {
    id: 'curated-' + company.id + '-' + index,
    company: company.name,
    domain,
    title: task.title,
    signal: notes.map(signal => signal.text).join(' ') || 'The company has public documentation for this workflow.',
    sourceLabel,
    evidenceUrl,
    challenge: task.hypothesis,
    proposal: 'I’d like to build ' + task.deliverable.charAt(0).toLowerCase() + task.deliverable.slice(1),
    outcome: task.weeks + '. ' + task.dependency,
    fit: '',
    hookIdea: task.title
  };
}

export function researchProposal(item) {
  return {
    ...item,
    id: 'research-' + item.domain,
    title: 'Engineering proposal',
    sourceLabel: 'Engineering evidence',
    hookIdea: item.hookIdea || 'a scoped engineering improvement'
  };
}

export function draftFor(item, solution, recipientName) {
  const company = item.company;
  const greeting = recipientName ? 'Hi ' + recipientName + ',' : 'Hi ' + company + ' team,';
  const subject = item.subject || (item.title && item.title !== 'Engineering proposal'
    ? item.title + ' for ' + company + ' | Summer internship'
    : 'A small engineering improvement I’d like to build at ' + company);
  const personalization = item.proof || (item.fit?.startsWith('I’ve') ? item.fit :
    'My relevant experience is [brief example with a measurable result].');
  const body = [
    greeting,
    ['I’m [Your name], a [degree] student at [university].', item.signal].filter(Boolean).join(' '),
    'I’d like to explore a small project with your team. ' + solution,
    item.evidenceUrl ? 'The work that prompted the idea: ' + item.evidenceUrl : '',
    personalization,
    'I’d like to build and validate this with your team during a May–July 2027 internship. I’d also be interested in exploring a longer-term opportunity if the work and team are a good fit. Is this a useful direction for your team, and would you be open to a short conversation?',
    'Best,\n[Your name]'
  ].filter(Boolean).join('\n\n');
  return { subject, body };
}

export function linkedInHook(item, note = '') {
  const topic = cleanText(note, 96) || item.hookIdea || 'a measurable improvement to your engineering workflow';
  const withTopic = 'Hi! I’m [Your name], a [degree] student at [university]. I’ve been looking at ' + item.company +
    ' and have a May–July 2027 internship idea around ' + topic + '. I’d love to connect and see if it fits your team’s priorities.';
  if (Array.from(withTopic).length <= 300) return withTopic;
  const briefCompany = Array.from(item.company).slice(0, 65).join('');
  return 'Hi! I’m [Your name], a [degree] student at [university]. I have a scoped engineering idea for ' +
    briefCompany + ' and would love to connect about a May–July 2027 internship.';
}

export function emailRecipients(value) {
  const addresses = value.split(/[,;\s]+/).filter(Boolean);
  const email = /^[^\s@<>]+@[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}$/;
  if (!addresses.length || addresses.length > 5 || addresses.some(address => !email.test(address))) return null;
  return [...new Set(addresses)];
}

export function gmailCompose(to, subject, body) {
  const url = new URL('https://mail.google.com/mail/');
  url.search = new URLSearchParams({ view: 'cm', fs: '1', to: to.join(','), su: subject, body });
  return url.href;
}

export function approvedMessage(record, draft) {
  const to = emailRecipients(draft.to);
  if (record?.decision !== 'approved' || record.solution.trim() !== draft.solution.trim() || !to || !draft.subject.trim() || !draft.body.trim()) return null;
  return { to, subject: draft.subject.trim(), body: draft.body.trim() };
}

