import {
  checkDetails, compare, createCheck, createReview, ensureCapacity, evidenceFromFile,
  gateLabels, handoff, importReviews, maxAttachments, maxChecks, maxPacketBytes, mergeRun, packet,
  readPacket, reviewDetails, seedWorkspace, statusLabels, summarize, templates,
} from './model.mjs';
import { loadWorkspace, openWorkspace, saveWorkspace } from './storage.mjs';
import { maxRunBytes, readRun } from './verification.mjs';

const $ = id => document.getElementById(id);
const view = $('view');
const reviewList = $('review-list');
const message = $('workspace-message');
const reviewForm = $('review-form');
const reviewDialog = $('review-dialog');
const checkDialog = $('check-dialog');
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const runDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const resultOrder = ['pass', 'fail', 'blocked', 'pending'];

let db;
let workspace;
let revision = 0;
let checkId;
let filter = 'all';
let reviewMode = 'new';
let dirty = false;
let saving = false;

function escape(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function say(text, error = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle('error', error);
  if (error) message.scrollIntoView({ block: 'nearest' });
}

function formError(target, text = '') {
  target.hidden = !text;
  target.textContent = text;
}

function activeReview(state = workspace) {
  return state.reviews.find(review => review.id === state.selectedId);
}

function activeCheck(review = activeReview()) {
  return review?.checks.find(check => check.id === checkId);
}

function previousReview(review) {
  return workspace.reviews.find(item => item.id === review.baseline && sameProject(item.project, review.project));
}

function sameProject(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function chip(status, label) {
  return `<span class="chip ${status}">${escape(label)}</span>`;
}

function canLeave() {
  return !dirty || confirm('Discard the unsaved changes to this check?');
}

function download(name, contents, type) {
  const blob = contents instanceof Blob ? contents : new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function filename(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 92);
}

function reviewFilename(review) {
  return filename(review.project + '-' + review.build) || 'release-review';
}

async function commit(change, success = '', errorTarget = null) {
  if (!db || saving) return false;
  const previousCheck = checkId;
  const previousFilter = filter;
  saving = true;
  view.setAttribute('aria-busy', 'true');
  view.inert = true;
  try {
    const copy = structuredClone(workspace);
    const next = (await change(copy)) ?? copy;
    ensureCapacity(next);
    revision = await saveWorkspace(db, revision, next);
    workspace = next;
    dirty = false;
    render();
    say(success);
    return true;
  } catch (error) {
    checkId = previousCheck;
    filter = previousFilter;
    if (errorTarget) formError(errorTarget, error.message);
    else say(error.message || 'The change could not be saved.', true);
    return false;
  } finally {
    saving = false;
    view.inert = false;
    view.removeAttribute('aria-busy');
  }
}

function renderSidebar() {
  reviewList.innerHTML = [...workspace.reviews].reverse().map(review => {
    const { required, passedRequired } = summarize(review);
    const selected = review.id === workspace.selectedId ? ' aria-current="true"' : '';
    return `<li><button type="button" data-review="${review.id}"${selected}>
      <span class="review-project">${escape(review.project)}</span>
      <span class="review-build">${escape(review.build)}</span>
      <span class="review-progress">${passedRequired}/${required} required passed</span>
    </button></li>`;
  }).join('');
  $('export-workspace').disabled = workspace.reviews.length === 0;
}

function comparePanel(review) {
  const baseline = previousReview(review);
  const peers = [...workspace.reviews].reverse().filter(item =>
    item.id !== review.id && sameProject(item.project, review.project));
  const missing = review.baseline && !baseline;
  const options = [
    `<option value="">None</option>`,
    missing ? `<option value="${review.baseline}" selected disabled>Baseline unavailable</option>` : '',
    ...peers.map(item => `<option value="${item.id}"${item.id === review.baseline ? ' selected' : ''}>${escape(item.build)}</option>`),
  ].join('');
  const { regressions, recoveries, added, removed } = compare(review, baseline);
  const lists = [
    ['Regressed', regressions], ['Recovered', recoveries], ['Added', added], ['Removed', removed],
  ];
  const differences = lists.filter(([, checks]) => checks.length).flatMap(([label, checks]) =>
    checks.map(check => `<li>${label} · ${escape(check.title)}</li>`)).join('');
  return `<div class="compare">
    <div class="compare-control">
      <label for="baseline">Compare with</label><select id="baseline" data-control="baseline">${options}</select>
      ${baseline ? `<p class="regression-summary"><strong>${regressions.length}</strong> regressed · ${recoveries.length} recovered · ${added.length} added · ${removed.length} removed</p>` : ''}
    </div>
    ${differences ? `<details><summary>View changes</summary><ul class="compare-list">${differences}</ul></details>` : ''}
  </div>`;
}

function decisionPanel(review) {
  const { counts, gate, required, passedRequired } = summarize(review);
  return `<section class="panel gate" aria-labelledby="gate-title">
    <div>
      <h2 id="gate-title">Release gate</h2>
      ${chip(gate, gateLabels[gate])}
      <progress aria-label="Required checks passed" max="${required || 1}" value="${passedRequired}"></progress>
      <p class="muted">${required ? `${passedRequired} of ${required} required checks passed` : 'Mark checks as required to set a release gate.'}</p>
    </div>
    <dl class="metrics">
      ${resultOrder.map(status => `<div><dt>${statusLabels[status]}</dt><dd>${counts[status]}</dd></div>`).join('')}
    </dl>
    ${comparePanel(review)}
  </section>`;
}

function checklist(review, visible) {
  const filters = [['all', 'All results'], ...resultOrder.map(key => [key, statusLabels[key]])];
  return `<section class="panel check-panel" aria-labelledby="checklist-title">
    <div class="check-header">
      <h2 id="checklist-title">Checklist</h2>
      <button type="button" data-action="new-check">Add check</button>
    </div>
    <div class="check-filter">
      <label for="filter">Filter by result</label>
      <select id="filter" data-control="filter">${filters.map(([key, label]) =>
        `<option value="${key}"${key === filter ? ' selected' : ''}>${label}</option>`).join('')}</select>
    </div>
    ${visible.length ? `<ul class="check-list">${visible.map(check => `
      <li><button type="button" class="check-row" data-check="${check.id}"${check.id === checkId ? ' aria-current="true"' : ''}>
        <span>${escape(check.title)}${check.automated || check.required ? `<small>${[check.automated && 'Automated', check.required && 'Required'].filter(Boolean).join(' · ')}</small>` : ''}</span>
        ${chip(check.status, statusLabels[check.status])}
      </button></li>`).join('')}</ul>` : `<p class="empty">${review.checks.length ? 'No checks match this filter.' : 'Add a check to start testing this build.'}</p>`}
  </section>`;
}

function attachmentList(check) {
  return `<section class="evidence" aria-labelledby="evidence-title">
    <header>
      <h3 id="evidence-title">Evidence</h3>
      <button type="button" data-action="attach"${check.evidence.length >= maxAttachments ? ' disabled' : ''}>Attach evidence</button>
      <input id="evidence-file" type="file" accept="image/png,image/jpeg,image/webp,.json,application/json" hidden>
    </header>
    <p class="muted">Screenshot or Playtest Trace JSON. ${check.evidence.length}/${maxAttachments} attached.</p>
    ${check.evidence.length ? `<ul class="attachments">${check.evidence.map(item => `
      <li><span>${escape(item.name)}${item.kind === 'trace' ? ` <small class="muted">· ${item.eventCount} events</small>` : ''}</span>
        ${item.kind === 'image' ? `<button type="button" data-action="preview" data-evidence="${item.id}">Preview</button>` : ''}
        <button type="button" data-action="download-evidence" data-evidence="${item.id}">Download</button>
        <button type="button" data-action="remove-evidence" data-evidence="${item.id}" aria-label="Remove ${escape(item.name)}">Remove</button>
      </li>`).join('')}</ul>` : ''}
  </section>`;
}

function verificationDetails(check) {
  if (!check.automated) return '';
  const receipt = check.verification;
  return `<aside class="verification" aria-label="Automated verification">
    <h3>${escape(check.title)}</h3>
    ${receipt ? `<p>${chip(receipt.result, statusLabels[receipt.result])} <span>${escape(receipt.reason)}</span></p>
    <p class="muted">${escape(runDate.format(receipt.capturedAt))} · ${(receipt.durationMs / 1000).toFixed(2)} s</p>`
    : '<p class="muted">Import a verification run for this build to record the result.</p>'}
  </aside>`;
}

function checkEditor(check) {
  return `<section class="panel check-detail" aria-labelledby="detail-title">
    <h2 id="detail-title" tabindex="-1">Check details</h2>
    ${verificationDetails(check)}
    <form class="fields" id="result-form">
      ${check.automated ? '' : `<label>Check name<input name="title" value="${escape(check.title)}" required maxlength="100"></label>
      <div class="result-row">
        <div class="result-field">
          <label for="check-result">Result</label><select name="status" id="check-result">${Object.entries(statusLabels).map(([key, label]) =>
            `<option value="${key}"${key === check.status ? ' selected' : ''}>${label}</option>`).join('')}</select>
        </div>
        <label class="checkbox"><input type="checkbox" name="required"${check.required ? ' checked' : ''}> Required for the release gate</label>
      </div>`}
      <label>Expected result<textarea name="steps" rows="2" maxlength="3000">${escape(check.steps)}</textarea></label>
      <label>Observation and reproduction steps<textarea name="notes" rows="4" maxlength="3000" placeholder="What happened, on which device, and how to reproduce it?">${escape(check.notes)}</textarea></label>
      <p id="edit-state" class="draft" hidden>Unsaved changes</p>
      <div class="actions">
        <button type="submit" class="primary">${check.automated ? 'Save notes' : 'Save result'}</button>
        <button type="button" class="danger" data-action="remove-check">Remove check</button>
      </div>
    </form>
    ${attachmentList(check)}
  </section>`;
}

function render() {
  renderSidebar();
  const review = activeReview();
  if (!review) {
    view.innerHTML = `<section class="panel empty-view"><h1>Release Desk</h1>
      <p class="muted">Create a review or open a packet from another workspace.</p>
      <button type="button" class="primary" data-action="new-review">New review</button></section>`;
    return;
  }
  const visible = review.checks.filter(check => filter === 'all' || check.status === filter);
  if (!visible.some(check => check.id === checkId)) checkId = visible[0]?.id;
  const check = activeCheck(review);
  view.innerHTML = `
    <header class="review-heading">
      <div>
        <p class="project-name">${escape(review.project)}</p>
        <h1 id="build-heading" tabindex="-1">${escape(review.build)}</h1>
        <p class="muted">${escape(review.platform ? review.platform + ' · ' : '')}${dateFormat.format(review.createdAt)}</p>
      </div>
      <div class="toolbar" aria-label="Review actions">
        <button type="button" data-action="edit-review">Edit review</button>
        <button type="button" data-action="copy-review">Copy checklist</button>
        <button type="button" data-action="export-packet">Export packet</button>
        <button type="button" class="primary" data-action="export-handoff">Export handoff</button>
      </div>
    </header>
    ${decisionPanel(review)}
    <div class="checks-layout">
      ${checklist(review, visible)}
      ${check ? checkEditor(check) : '<section class="panel"><p class="empty">Select a check to record a result and attach evidence.</p></section>'}
    </div>`;
}

function openReviewDialog(mode) {
  if (!workspace || saving) return;
  reviewMode = mode;
  const source = mode === 'new' ? null : activeReview();
  reviewForm.reset();
  formError($('review-error'));
  $('project').value = source?.project ?? '';
  $('build').value = mode === 'edit' ? source.build : '';
  $('platform').value = source?.platform ?? '';
  $('platform').placeholder = mode === 'new' ? 'Defaults to the selected template' : 'Roblox Studio, browser, device';
  $('template-field').hidden = mode !== 'new';
  $('template').disabled = mode !== 'new';
  $('review-dialog-title').textContent = { new: 'New review', edit: 'Edit review', copy: 'Copy checklist' }[mode];
  $('review-submit').textContent = mode === 'edit' ? 'Save review' : 'Create review';
  $('remove-review').hidden = mode !== 'edit';
  reviewDialog.showModal();
  $(mode === 'copy' ? 'build' : 'project').focus();
}

reviewForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!canLeave()) return;
  const fields = Object.fromEntries(new FormData(reviewForm));
  const mode = reviewMode;
  const saved = await commit(state => {
    const review = activeReview(state);
    if (mode === 'edit') {
      Object.assign(review, reviewDetails(fields));
      const baseline = state.reviews.find(item => item.id === review.baseline);
      if (baseline && !sameProject(baseline.project, review.project)) review.baseline = null;
      return;
    }
    const next = createReview({
      ...fields,
      platform: fields.platform.trim() || (mode === 'new' ? templates[fields.template]?.platform : ''),
      source: mode === 'copy' ? review : null,
    });
    if (mode === 'copy' && !sameProject(next.project, review.project)) next.baseline = null;
    state.reviews.push(next);
    state.selectedId = next.id;
    filter = 'all';
    checkId = undefined;
  }, mode === 'edit' ? 'Review updated.' : 'Review created.', $('review-error'));
  if (saved) {
    reviewDialog.close();
    $('build-heading').focus();
  }
});

$('remove-review').addEventListener('click', async () => {
  const review = activeReview();
  if (saving || !confirm(`Remove “${review.build}” and its saved evidence from this workspace?`)) return;
  const saved = await commit(state => {
    state.reviews = state.reviews.filter(item => item.id !== review.id);
    state.selectedId = state.reviews.at(-1)?.id ?? null;
    checkId = undefined;
    filter = 'all';
  }, 'Review removed.', $('review-error'));
  if (saved) {
    reviewDialog.close();
    ($('build-heading') ?? $('new-review')).focus();
  }
});

$('new-review').addEventListener('click', () => openReviewDialog('new'));
reviewList.addEventListener('click', async event => {
  const button = event.target.closest('button[data-review]');
  if (saving || !button || button.dataset.review === workspace.selectedId || !canLeave()) return;
  const id = button.dataset.review;
  const saved = await commit(state => {
    state.selectedId = id;
    checkId = undefined;
    filter = 'all';
  });
  if (saved) reviewList.querySelector('[aria-current]').focus();
});

function openCheckDialog() {
  if (activeReview().checks.length >= maxChecks) {
    say('A review can contain up to 100 checks.', true);
    return;
  }
  $('new-check-form').reset();
  formError($('check-error'));
  checkDialog.showModal();
}

$('new-check-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!canLeave()) return;
  const fields = Object.fromEntries(new FormData(event.target));
  const saved = await commit(state => {
    const review = activeReview(state);
    if (review.checks.length >= maxChecks) throw new Error('A review can contain up to 100 checks.');
    const check = createCheck({ ...fields, required: fields.required === 'on' });
    review.checks.push(check);
    checkId = check.id;
    filter = 'all';
  }, 'Check added.', $('check-error'));
  if (saved) {
    checkDialog.close();
    $('detail-title').focus();
  }
});

function resultFromForm(form = $('result-form')) {
  const fields = Object.fromEntries(new FormData(form));
  const check = activeCheck();
  if (check?.automated) {
    return checkDetails({...check, steps: fields.steps, notes: fields.notes});
  }
  return checkDetails({ ...fields, required: fields.required === 'on' });
}

view.addEventListener('input', event => {
  if (event.target.closest('#result-form')) {
    dirty = true;
    $('edit-state').hidden = false;
  }
});

window.addEventListener('beforeunload', event => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});

view.addEventListener('submit', async event => {
  if (event.target.id !== 'result-form') return;
  event.preventDefault();
  if (!event.target.reportValidity()) return;
  const saved = await commit(state => {
    const check = activeCheck(activeReview(state));
    Object.assign(check, resultFromForm(event.target));
  }, activeCheck()?.automated ? 'Notes saved.' : 'Result saved.');
  if (saved) ($('detail-title') ?? $('filter')).focus();
});

function startExport(kind, review) {
  if (dirty) {
    say('Save the current check before exporting so the export contains the latest result.', true);
    return;
  }
  const base = reviewFilename(review);
  if (kind === 'export-packet') {
    download(base + '.release.json', packet([review]), 'application/json');
    say('Review packet exported with its attachments.');
  } else {
    download(base + '.md', handoff(review, previousReview(review)), 'text/markdown');
    say('Markdown handoff exported.');
  }
}

function attachmentBlob(item) {
  if (item.kind === 'trace') return new Blob([item.data], { type: 'application/json' });
  return new Blob([Uint8Array.from(atob(item.data), char => char.charCodeAt(0))], { type: item.mime });
}

view.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || saving) return;
  if (button.dataset.check) {
    if (button.dataset.check === checkId || !canLeave()) return;
    checkId = button.dataset.check;
    dirty = false;
    render();
    $('detail-title').focus();
    return;
  }

  const action = button.dataset.action;
  const review = activeReview();
  const check = activeCheck(review);
  switch (action) {
    case 'new-review': openReviewDialog('new'); break;
    case 'edit-review': openReviewDialog('edit'); break;
    case 'copy-review': openReviewDialog('copy'); break;
    case 'new-check': openCheckDialog(); break;
    case 'export-packet':
    case 'export-handoff':
      startExport(action, review);
      break;
    case 'remove-check':
      if (confirm(`Remove “${check.title}” and its saved evidence?`)) {
        await commit(state => {
          const target = activeReview(state);
          target.checks = target.checks.filter(item => item.id !== check.id);
        }, 'Check removed.');
        $('filter').focus();
      }
      break;
    case 'attach':
      if ($('result-form').reportValidity()) $('evidence-file').click();
      break;
    case 'preview': {
      const item = check.evidence.find(item => item.id === button.dataset.evidence);
      $('image-title').textContent = item.name;
      $('image-preview').alt = item.name;
      $('image-preview').src = `data:${item.mime};base64,${item.data}`;
      $('image-dialog').showModal();
      break;
    }
    case 'download-evidence': {
      const item = check.evidence.find(item => item.id === button.dataset.evidence);
      download(item.name, attachmentBlob(item));
      break;
    }
    case 'remove-evidence':
      if ($('result-form').reportValidity() && confirm('Remove this attachment?')) {
        const saved = await commit(state => {
          const target = activeCheck(activeReview(state));
          Object.assign(target, resultFromForm());
          target.evidence = target.evidence.filter(item => item.id !== button.dataset.evidence);
        }, 'Attachment removed.');
        if (saved) ($('detail-title') ?? $('filter')).focus();
      }
      break;
  }
});

view.addEventListener('change', async event => {
  const input = event.target;
  if (input.dataset.control === 'filter') {
    if (!canLeave()) {
      input.value = filter;
      return;
    }
    filter = input.value;
    dirty = false;
    render();
    $('filter').focus();
  }
  if (input.dataset.control === 'baseline') {
    const previous = activeReview().baseline;
    if (!canLeave()) {
      input.value = previous ?? '';
      return;
    }
    const saved = await commit(state => {
      activeReview(state).baseline = input.value || null;
    }, 'Baseline updated.');
    if (saved) $('baseline').focus();
    else input.value = previous ?? '';
  }
  if (input.id === 'evidence-file') {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const saved = await commit(async state => {
      const check = activeCheck(activeReview(state));
      if (check.evidence.length >= maxAttachments) throw new Error('A check can contain up to four attachments.');
      const result = resultFromForm();
      const evidence = await evidenceFromFile(file);
      Object.assign(check, result);
      check.evidence.push(evidence);
    }, 'Evidence attached and result saved.');
    if (saved) ($('detail-title') ?? $('filter')).focus();
  }
});

$('import-run').addEventListener('click', () => {
  if (!workspace || saving || !canLeave()) return;
  $('run-file').click();
});

$('run-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  let outcome;
  const saved = await commit(async state => {
    if (file.size > maxRunBytes) throw new Error('Choose a verification run smaller than 512 KiB.');
    outcome = mergeRun(state, readRun(await file.text()));
    if (state.selectedId !== outcome.workspace.selectedId) {
      checkId = undefined;
      filter = 'all';
    }
    return outcome.workspace;
  });
  if (saved) {
    say(outcome.changed ? 'Verification results saved.' : 'This verification run is already saved.');
    $('build-heading').focus();
  }
});

$('import-packet').addEventListener('click', () => {
  if (!workspace || saving || !canLeave()) return;
  $('packet-file').click();
});

$('packet-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const saved = await commit(async state => {
    if (file.size > maxPacketBytes) throw new Error('The packet is larger than 30 MB.');
    const imported = readPacket(await file.text());
    const merged = importReviews(state, imported);
    checkId = undefined;
    filter = 'all';
    return merged;
  }, 'Packet imported. Existing reviews were kept.');
  if (saved) $('build-heading').focus();
});

$('export-workspace').addEventListener('click', () => {
  if (!workspace || saving || !workspace.reviews.length) return;
  if (dirty) {
    say('Save the current check before backing up the workspace.', true);
    return;
  }
  download('release-desk-backup.release.json', packet(workspace.reviews), 'application/json');
  say('Workspace backup exported.');
});

document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => $(button.dataset.close).close());
});
$('image-dialog').addEventListener('close', () => $('image-preview').removeAttribute('src'));
$('template').replaceChildren(...Object.entries(templates).map(([value, template]) => new Option(template.label, value)));

try {
  db = await openWorkspace();
  let record = await loadWorkspace(db);
  if (!record) {
    const initial = seedWorkspace();
    try {
      record = { revision: await saveWorkspace(db, 0, initial), workspace: initial };
    } catch (error) {
      // Another tab may have created the workspace while this tab was opening it.
      record = await loadWorkspace(db);
      if (!record) throw error;
    }
  }
  workspace = record.workspace;
  revision = record.revision;
  render();
} catch {
  view.innerHTML = `<section class="panel empty-view"><h1>Workspace could not open</h1>
    <p class="muted">Allow browser storage for this address, then reload Release Desk.</p></section>`;
  $('new-review').disabled = true;
  $('import-packet').disabled = true;
  $('import-run').disabled = true;
  $('export-workspace').disabled = true;
}
