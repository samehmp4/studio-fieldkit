const transitions = {
  submit: [['Draft', 'Changes requested'], 'In review'],
  approve: [['In review'], 'Approved'],
  return: [['In review'], 'Changes requested'],
  publish: [['Approved'], 'Published'],
};

export function movePost(post, action) {
  if (!Object.hasOwn(transitions, action)) {
    throw new Error('Choose a workflow action.');
  }
  const [from, state] = transitions[action];
  if (!from.includes(post.state)) {
    throw new Error('This action is unavailable at the current stage.');
  }
  return { ...post, state };
}

function readMetric(value) {
  if (value == null || value === '') return null;
  if (!/^\d{1,10}$/.test(String(value))) {
    throw new Error('Enter whole numbers from 0 to 9,999,999,999.');
  }
  return Number(value);
}

export function recordResults(post, { impressions, clicks, conversions }) {
  if (post.state !== 'Published') {
    throw new Error('Mark the post published before recording results.');
  }
  const results = {
    impressions: readMetric(impressions),
    clicks: readMetric(clicks),
    conversions: readMetric(conversions),
  };
  if (Object.values(results).every(value => value === null)) {
    throw new Error('Enter at least one measured result.');
  }
  return { ...post, results };
}

export function totalImpressions(posts) {
  return posts
    .filter(post => post.state === 'Published')
    .reduce((total, post) => total + (post.results?.impressions ?? 0), 0);
}

export function applyCaseAction(entry, action) {
  if (entry.state === 'Resolved') {
    throw new Error('This case is resolved.');
  }
  switch (action) {
    case 'claim':
      if (entry.assigned) throw new Error('This case is already claimed.');
      return { ...entry, assigned: true, history: [...entry.history, 'Case claimed'] };
    case 'release':
      if (!entry.assigned || entry.state !== 'Open') throw new Error('Only an open, claimed case can be released.');
      return { ...entry, assigned: false, history: [...entry.history, 'Returned to the queue'] };
    case 'escalate':
      if (!entry.assigned || entry.state !== 'Open') throw new Error('Claim the open case first.');
      return { ...entry, state: 'Review requested', history: [...entry.history, 'Second review requested'] };
    case 'review':
      if (entry.state !== 'Review requested') throw new Error('A review must be requested first.');
      return { ...entry, state: 'Open', history: [...entry.history, 'Second review recorded'] };
    case 'resolve':
      if (!entry.assigned || entry.state !== 'Open') throw new Error('A claimed case with no pending review can be resolved.');
      return { ...entry, state: 'Resolved', history: [...entry.history, 'Case resolved'] };
    default:
      throw new Error('Choose a case action.');
  }
}
