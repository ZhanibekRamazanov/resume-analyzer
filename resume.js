const RESUME_API = 'https://cvdwe46daerjalw5mpntr4le5i0zrkbw.lambda-url.eu-north-1.on.aws';
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_JOB_CHARS = 8000;
const WAIT_MS = 180000;
const POLL_MS = 2500;
const jobs = BastUpLocal.allJobs();
const $ = selector => document.querySelector(selector);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function setStatus(message, kind = '') {
  const status = $('#resumeStatus');
  status.textContent = message;
  status.dataset.kind = kind;
}

function descriptionFor(job) {
  return [job.title, job.overview,
    'Responsibilities:', ...job.responsibilities,
    'Requirements:', ...job.requirements,
    'Benefits:', ...job.benefits
  ].join('\n').slice(0, MAX_JOB_CHARS);
}

jobs.forEach(job => {
  const option = document.createElement('option');
  option.value = String(job.id);
  option.textContent = `${job.title} — ${job.company}${job.example ? ' (example)' : ''}`;
  $('#resumeJob').append(option);
});
const requestedJob = new URLSearchParams(location.search).get('job');
if (jobs.some(job => String(job.id) === requestedJob)) $('#resumeJob').value = requestedJob;

$('#resumeFile').addEventListener('change', () => {
  $('#resumeFileLabel').textContent = $('#resumeFile').files[0]?.name || 'Choose a PDF resume';
});

async function api(path, options = {}) {
  const response = await fetch(`${RESUME_API}${path}`, { ...options, signal: AbortSignal.timeout(20000) });
  let data;
  try { data = await response.json(); } catch { throw new Error(`The analysis service returned an unexpected response (${response.status}).`); }
  if (!response.ok) throw new Error(data.error || `The analysis service returned ${response.status}.`);
  return data;
}

function fillList(selector, values, empty = 'None reported') {
  const list = $(selector);
  list.replaceChildren();
  const entries = Array.isArray(values) ? values.filter(value => typeof value === 'string' && value.trim()) : [];
  entries.forEach(value => {
    const item = document.createElement(selector === '#resumeSkills' ? 'span' : 'li');
    item.textContent = value;
    list.append(item);
  });
  if (!entries.length) {
    const item = document.createElement(selector === '#resumeSkills' ? 'span' : 'li');
    item.textContent = empty;
    list.append(item);
  }
}

function score(value) {
  return Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Math.round(Number(value)))) : 0;
}

function renderResult(analysis, roleLabel) {
  $('#resumeScore').textContent = String(score(analysis.match_score));
  $('#resumeLevel').textContent = `Experience level: ${analysis.experience_level || 'Not specified'}. Scores are AI estimates, not hiring decisions.`;
  fillList('#resumeSkills', analysis.skills);
  fillList('#resumeTips', analysis.improvement_tips);

  const match = analysis.job_match;
  $('#resumeMatch').classList.toggle('hidden', !match);
  if (match) {
    $('#resumeMatchScore').textContent = String(score(match.match_score));
    $('#resumeMatchRole').textContent = roleLabel;
    $('#resumeMatchSummary').textContent = match.summary || '';
    fillList('#resumeMatched', match.matched_requirements);
    fillList('#resumeMissing', match.missing_requirements);
    fillList('#resumeTailoring', match.tailoring_tips);
  }
  $('#resumeResult').classList.remove('hidden');
  $('#resumeResult').scrollIntoView({ behavior: 'smooth' });
}

$('#resumeForm').addEventListener('submit', async event => {
  event.preventDefault();
  const file = $('#resumeFile').files[0];
  if (!file) { setStatus('Choose a PDF resume first.', 'error'); return; }
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') { setStatus('Only PDF files are supported.', 'error'); return; }
  if (file.size > MAX_FILE_BYTES) { setStatus('The PDF must be 10 MB or smaller.', 'error'); return; }
  if (file.size === 0) { setStatus('This file is empty.', 'error'); return; }
  const signature = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
  if (signature !== '%PDF-') { setStatus('This file does not appear to be a PDF.', 'error'); return; }

  const selected = jobs.find(job => String(job.id) === $('#resumeJob').value);
  const pasted = $('#resumeDescription').value.trim();
  const jobDescription = pasted || (selected ? descriptionFor(selected) : '');
  if (jobDescription.length > MAX_JOB_CHARS) { setStatus('The job description must be at most 8,000 characters.', 'error'); return; }
  const roleLabel = pasted ? 'Pasted job description' : selected ? `${selected.title}${selected.example ? ' (example role)' : ''}` : '';

  $('#resumeSubmit').disabled = true;
  $('#resumeResult').classList.add('hidden');
  try {
    setStatus('Requesting a secure upload link…');
    const { upload_url: uploadUrl, resume_id: resumeId } = await api('/upload-url', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ job_description: jobDescription })
    });
    if (!uploadUrl || !resumeId) throw new Error('The analysis service did not return an upload link.');
    setStatus('Uploading your PDF…');
    const upload = await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': 'application/pdf' }, body: file });
    if (!upload.ok) throw new Error(`The PDF upload failed (${upload.status}).`);
    setStatus('Analyzing your resume. This can take a few minutes…');
    const deadline = Date.now() + WAIT_MS;
    while (Date.now() < deadline) {
      await sleep(POLL_MS);
      const result = await api(`/result?id=${encodeURIComponent(resumeId)}`);
      if (result.status === 'COMPLETED') {
        if (!result.analysis) throw new Error('The analysis finished without a report.');
        renderResult(result.analysis, roleLabel);
        setStatus('Analysis complete.', 'success');
        return;
      }
      if (result.status === 'FAILED') throw new Error('The analysis service could not process this PDF. Please try another file or try again later.');
    }
    throw new Error('The analysis is taking too long. Please try again later.');
  } catch (error) {
    setStatus(error?.name === 'TimeoutError' ? 'The analysis service did not respond in time.' : error.message || 'Could not analyze this PDF.', 'error');
  } finally {
    $('#resumeSubmit').disabled = false;
  }
});

$('#resumeAgain').addEventListener('click', () => {
  $('#resumeResult').classList.add('hidden');
  $('#resumeForm').reset();
  $('#resumeFileLabel').textContent = 'Choose a PDF resume';
  setStatus('');
  $('#resumeForm').scrollIntoView({ behavior: 'smooth' });
});
