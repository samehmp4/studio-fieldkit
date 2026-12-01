import { applyCaseAction, movePost, recordResults, totalImpressions } from './workflows.mjs';

const sections = [...document.querySelectorAll('main > section')];
const links = [...document.querySelectorAll('nav a')];
const announcement = document.querySelector('#announcement');

function showSection() {
  const selected = sections.find(section => '#' + section.id === location.hash) ?? sections[0];
  for (const section of sections) section.hidden = section !== selected;
  for (const link of links) {
    if (link.hash === '#' + selected.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', showSection);
showSection();

const cases = [
  {
    id: 'Q-101', type: 'Game feedback', title: 'A lobby sign clips on phones', state: 'Open', assigned: false,
    summary: 'The welcome sign runs past the edge on a narrow screen. Check it at the smallest supported viewport.',
    history: ['Sample report opened'],
  },
  {
    id: 'Q-102', type: 'Accessibility', title: 'A menu loses keyboard focus', state: 'Open', assigned: true,
    summary: 'Closing the settings panel leaves focus at the top of the page. Verify that it returns to the settings button.',
    history: ['Sample report opened', 'Case claimed'],
  },
  {
    id: 'Q-103', type: 'Playtest', title: 'The tutorial exit needs review', state: 'Review requested', assigned: true,
    summary: 'Two playtest notes disagree about where the exit cue appears. Review the steps before closing the case.',
    history: ['Sample report opened', 'Case claimed', 'Second review requested'],
  },
];

const posts = [
  {
    id: 'P-201', title: 'Playtest announcement', channel: 'Community', state: 'Published',
    summary: 'A short introduction to the new playtest with a schedule and sign-up details.',
    results: { impressions: 2400, clicks: 86, conversions: 19 },
  },
  {
    id: 'P-202', title: 'What changed this week', channel: 'Devlog', state: 'Draft',
    summary: 'A recap of updated levels, accessibility fixes, and the next round of playtesting.',
  },
  {
    id: 'P-203', title: 'Weekend reminder', channel: 'Community', state: 'In review',
    summary: 'A reminder for the next playtest window with a short checklist for participants.',
  },
];

const caseList = document.querySelector('#case-list');
const postList = document.querySelector('#post-list');
const caseDetail = document.querySelector('#case-detail');
const postDetail = document.querySelector('#post-detail');
let caseIndex = 0;
let postIndex = 0;
const formatNumber = new Intl.NumberFormat('en');

function fillList(list, records, selected) {
  // Record titles and labels come from the sample data built into the demo.
  list.innerHTML = records.map((record, index) => `
    <li><button type="button" class="record" data-index="${index}" aria-pressed="${index === selected}">
      <span class="record-meta">${record.id} · ${record.type ?? record.channel}</span>
      <span class="record-title">${record.title}</span>
      <span class="badge">${record.state}</span>
    </button></li>`).join('');
}

function actionButton([key, label], index) {
  return `<button type="button" class="${index === 0 ? 'primary' : ''}" data-action="${key}">${label}</button>`;
}

function caseActions(entry) {
  if (entry.state === 'Resolved') return [];
  if (entry.state === 'Review requested') return [['review', 'Record second review']];
  if (!entry.assigned) return [['claim', 'Claim case']];
  return [['escalate', 'Request second review'], ['resolve', 'Resolve case'], ['release', 'Return to queue']];
}

function renderCase() {
  const entry = cases[caseIndex];
  fillList(caseList, cases, caseIndex);
  caseDetail.innerHTML = `
    <div class="detail-top"><span class="record-meta">${entry.id}</span><span class="badge">${entry.state}</span></div>
    <h2 id="case-heading" tabindex="-1">${entry.title}</h2>
    <p>${entry.summary}</p>
    <p class="assignment">${entry.assigned ? 'Assigned to the demo reviewer' : 'Unassigned'}</p>
    <div class="actions">${caseActions(entry).map(actionButton).join('')}</div>
    <h3>Activity</h3>
    <ol class="timeline">${entry.history.map(event => `<li>${event}</li>`).join('')}</ol>`;
}

const postActions = {
  Draft: [['submit', 'Submit for review']],
  'Changes requested': [['submit', 'Resubmit for review']],
  'In review': [['approve', 'Approve'], ['return', 'Request changes']],
  Approved: [['publish', 'Mark published']],
  Published: [],
};
const metricLabels = { impressions: 'Impressions', clicks: 'Clicks', conversions: 'Conversions' };

function metricsForm(results = {}) {
  return `<form id="metrics-form">
    <h3>Record results</h3>
    <p class="hint">Enter cumulative totals. Leave unmeasured results blank.</p>
    <div class="metric-inputs">${Object.entries(metricLabels).map(([key, label]) => `
      <label>${label}<input inputmode="numeric" name="${key}" pattern="[0-9]{1,10}"
        maxlength="10" value="${results[key] ?? ''}"></label>`).join('')}</div>
    <button type="submit" class="primary">Save results</button>
    <p class="error" role="alert"></p>
  </form>`;
}

function renderMarketing() {
  const post = posts[postIndex];
  fillList(postList, posts, postIndex);
  postDetail.innerHTML = `
    <div class="detail-top"><span class="record-meta">${post.id}</span><span class="badge">${post.state}</span></div>
    <h2 id="post-heading" tabindex="-1">${post.title}</h2>
    <p>${post.summary}</p>
    <p class="assignment">${post.channel}</p>
    <div class="actions">${postActions[post.state].map(actionButton).join('')}</div>
    ${post.state === 'Published' ? metricsForm(post.results) : ''}`;

  const progress = document.querySelector('#campaign-progress');
  const total = totalImpressions(posts);
  progress.value = total;
  document.querySelector('#campaign-total').value = formatNumber.format(total) + ' / ' + formatNumber.format(progress.max);
}

function selectRecord(event, list, update) {
  const button = event.target.closest('button[data-index]');
  if (!button) return;
  const index = Number(button.dataset.index);
  update(index);
  list.querySelector(`[data-index="${index}"]`).focus();
}

caseList.addEventListener('click', event => selectRecord(event, caseList, index => {
  caseIndex = index;
  renderCase();
}));
postList.addEventListener('click', event => selectRecord(event, postList, index => {
  postIndex = index;
  renderMarketing();
}));

caseDetail.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const updated = applyCaseAction(cases[caseIndex], button.dataset.action);
  cases[caseIndex] = updated;
  renderCase();
  document.querySelector('#case-heading').focus();
  announcement.textContent = updated.history.at(-1);
});

postDetail.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const updated = movePost(posts[postIndex], button.dataset.action);
  posts[postIndex] = updated;
  renderMarketing();
  document.querySelector('#post-heading').focus();
  announcement.textContent = 'Post status is now ' + updated.state;
});

postDetail.addEventListener('submit', event => {
  event.preventDefault();
  try {
    posts[postIndex] = recordResults(posts[postIndex], Object.fromEntries(new FormData(event.target)));
  } catch (error) {
    event.target.querySelector('.error').textContent = error.message;
    return;
  }
  renderMarketing();
  document.querySelector('#metrics-form button').focus();
  announcement.textContent = 'Campaign results updated';
});

renderCase();
renderMarketing();
