let jobs = BastUpLocal.allJobs();
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const currentProfile = () => BastUpLocal.profile();
function refreshJobs() { jobs = BastUpLocal.allJobs(); $('#jobPreview').innerHTML = previewRows(); renderJobs(); }

function toast(message) {
  $('#toast p').textContent = message;
  $('#toast').classList.add('show');
  setTimeout(() => $('#toast').classList.remove('show'), 3200);
}

function go(name, updateHash = true) {
  if (name === 'employer') {
    const profile = currentProfile();
    if (!profile) { location.href = 'login.html?role=employer'; return; }
    if (profile.role !== 'employer') { go('jobs', updateHash); return; }
  }
  const target = $(`#${name}View`);
  if (!target) return;
  $$('.view').forEach(view => view.classList.remove('active'));
  target.classList.add('active');
  if (name === 'employer') renderEmployer();
  $('#mainNav').classList.remove('open');
  if (updateHash) history.replaceState(null, '', name === 'home' ? location.pathname : `#${name}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('click', event => {
  const destination = event.target.closest('[data-go]');
  if (destination) { go(destination.dataset.go); return; }
  const scroll = event.target.closest('[data-scroll]');
  if (scroll) { go('home'); setTimeout(() => $(`#${scroll.dataset.scroll}`).scrollIntoView({ behavior: 'smooth' }), 20); return; }
  const close = event.target.closest('[data-close]');
  if (close) { $(`#${close.dataset.close}`).classList.add('hidden'); return; }
});

$('#menuBtn').onclick = () => $('#mainNav').classList.toggle('open');
function updateAccount() {
  const profile = currentProfile();
  $('#accountLink').textContent = profile ? profile.name.split(' ')[0] : 'Sign in';
  $('#accountLink').href = profile?.role === 'employer' ? 'index.html#employer' : profile?.role === 'student' ? 'index.html#jobs' : 'login.html';
  $('#signOutBtn').classList.toggle('hidden', !profile);
  $('#mobileSignIn').classList.toggle('hidden', !!profile);
  $('#mobileSignOut').classList.toggle('hidden', !profile);
  $$('[data-employer-entry]').forEach(element => element.classList.toggle('hidden', profile?.role === 'student'));
  $('.split-roles').classList.toggle('student-only', profile?.role === 'student');
  $('#employerGreeting').textContent = profile?.role === 'employer' ? `${profile.company} / ${profile.name}` : 'Employer workspace';
}
function signOut() { BastUpLocal.signOut(); updateAccount(); renderEmployer(); go('home'); toast('Signed out.'); }
$('#signOutBtn').onclick = signOut;
$('#mobileSignOut').onclick = signOut;
updateAccount();

function previewRows() {
  return jobs.slice(0, 4).map(job => `
    <article class="job-line">
      <div class="company-tile" aria-hidden="true">${escapeHtml(job.logo)}</div>
      <div><h3>${escapeHtml(job.title)}</h3><p>${escapeHtml(job.company)}</p></div>
      <p>${escapeHtml(job.city)} / ${escapeHtml(job.format)}</p>
      <b>${escapeHtml(job.type)}</b>
      <a class="job-open" href="job.html?id=${job.id}" aria-label="View ${escapeHtml(job.title)}">View</a>
    </article>`).join('');
}
$('#jobPreview').innerHTML = previewRows();

function renderJobs() {
  const query = $('#jobSearch').value.trim().toLowerCase();
  const category = $('#categoryFilter').value;
  const formats = $$('.formatFilter:checked').map(input => input.value);
  const visible = jobs.filter(job =>
    (!query || `${job.title} ${job.company} ${job.tags.join(' ')}`.toLowerCase().includes(query)) &&
    (category === 'all' || job.category === category) &&
    (!formats.length || formats.includes(job.format))
  );
  $('#resultCount').textContent = `${visible.length} ${visible.length === 1 ? 'role' : 'roles'}`;
  $('#jobList').innerHTML = visible.map(job => `
    <article class="job-card">
      <div class="company-tile" aria-hidden="true">${escapeHtml(job.logo)}</div>
      <div>
        <h3>${escapeHtml(job.title)}</h3>
        <p>${escapeHtml(job.company)} / ${escapeHtml(job.city)} / ${escapeHtml(job.format)}</p>
        <div class="tags">${job.example ? '<span>Example role</span>' : ''}${job.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</div>
      </div>
      <div class="job-side"><b>${escapeHtml(job.type)}</b><span>${escapeHtml(job.salary)}</span><a class="pill black" href="job.html?id=${job.id}">View role</a></div>
    </article>`).join('');
  $('#emptyJobs').classList.toggle('hidden', visible.length > 0);
}
$('#jobSearch').oninput = renderJobs;
$('#categoryFilter').onchange = renderJobs;
$$('.formatFilter').forEach(input => input.onchange = renderJobs);
$('#resetFilters').onclick = () => {
  $('#jobSearch').value = '';
  $('#categoryFilter').value = 'all';
  $$('.formatFilter').forEach(input => input.checked = false);
  renderJobs();
};
renderJobs();

const demos = {
  profile: `<div class="demo-profile"><div><h3>Make your work easy to see.</h3><p>An example profile review, using sample content.</p></div><div class="demo-bars"><div><span>Headline</span><p>Name the role you want and the tools you use.</p></div><div><span>Projects</span><p>Describe your contribution and the result.</p></div><div><span>Skills</span><p>Put your strongest relevant skills first.</p></div></div></div>`,
  match: `<div class="match-list"><div><span><b>Junior Frontend Developer</b><br>Northline Studio / Hybrid</span></div><div><span><b>Product Design Intern</b><br>Fieldwork Digital / Almaty</span></div><div><span><b>QA Engineer Trainee</b><br>Kindred Systems / Astana</span></div></div>`,
  practice: `<div class="practice-card"><h3>Prepare for a frontend role.</h3><div>Tell us about a project you are proud of.</div><div>How does the JavaScript event loop work?</div><div>How do you check the quality of an interface?</div></div>`
};
function setDemo(name) { $('#demoContent').innerHTML = demos[name]; }
setDemo('profile');
$$('.step').forEach(button => button.onclick = () => {
  $$('.step').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  setDemo(button.dataset.demo);
});

function showAnalysis(data) {
  $('#analysisName').textContent = data.name;
  $('#analysisHeadline').textContent = data.headline || 'No profile headline found';
  $('#analysisScore').textContent = data.score;
  const experience = data.facts?.experience || [];
  const education = data.facts?.education || [];
  const skills = data.facts?.skills || [];
  $('#analysisFacts').textContent = [
    experience[0] && `${experience[0].role} / ${experience[0].company}`,
    education[0] && education[0].school,
    skills.length && `Skills: ${skills.slice(0, 6).join(', ')}`,
    data.partial && 'Some sections are temporarily unavailable'
  ].filter(Boolean).join(' / ');
  $('#analysisMetrics').replaceChildren(...data.metrics.map(metric => {
    const card = document.createElement('article');
    const label = document.createElement('span'); label.textContent = metric.label;
    const value = document.createElement('b'); value.textContent = metric.score;
    const bar = document.createElement('i'); bar.style.setProperty('--score', `${metric.score}%`);
    const detail = document.createElement('p'); detail.textContent = metric.detail;
    card.append(label, value, bar, detail);
    return card;
  }));
  const title = document.createElement('h3'); title.textContent = 'What to improve first';
  $('#analysisSteps').replaceChildren(title, ...data.steps.map((step, index) => {
    const row = document.createElement('div');
    const order = document.createElement('span'); order.textContent = String(index + 1).padStart(2, '0');
    const body = document.createElement('p');
    const strong = document.createElement('b'); strong.textContent = step.title;
    body.append(strong, document.createElement('br'), document.createTextNode(step.detail));
    row.append(order, body);
    return row;
  }));
  $('#analysisResult').classList.remove('hidden');
  $('#analysisResult').scrollIntoView({ behavior: 'smooth' });
}

$('#analyzeBtn').onclick = async () => {
  const url = $('#linkedinUrl').value.trim();
  if (!url) {
    $('#linkedinError').textContent = 'Paste a profile link first.';
    $('#linkedinError').classList.remove('hidden');
    return;
  }
  $('#linkedinError').classList.add('hidden');
  $('#analyzeBtn').disabled = true;
  $('#analyzerForm').classList.add('hidden');
  $('#analyzerLoading').classList.remove('hidden');
  const labels = ['Fetching the profile', 'Reviewing the sections', 'Preparing recommendations'];
  let index = 0;
  const timer = setInterval(() => $('#loadingLabel').textContent = labels[++index % labels.length], 700);
  try {
    const response = await fetch('/api/analyze-linkedin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not review this profile.');
    showAnalysis(data);
  } catch (error) {
    $('#linkedinError').textContent = error.message;
    $('#linkedinError').classList.remove('hidden');
  } finally {
    clearInterval(timer);
    $('#analyzerLoading').classList.add('hidden');
    $('#analyzerForm').classList.remove('hidden');
    $('#analyzeBtn').disabled = false;
  }
};
$('#newAnalysis').onclick = () => {
  $('#analysisResult').classList.add('hidden');
  $('#linkedinUrl').value = '';
  $('#analyzerForm').scrollIntoView({ behavior: 'smooth' });
};
function openVacancyForm() {
  const profile = currentProfile();
  if (profile?.role !== 'employer') { location.href = 'login.html?role=employer'; return; }
  $('#vacancyForm').elements.company.value = profile.company || '';
  $('#vacancyModal').classList.remove('hidden');
}
$('#newVacancy').onclick = openVacancyForm;
$('#hrEmptyCreate').onclick = openVacancyForm;
const lines = value => value.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 10);
$('#vacancyForm').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const role = {
    title:String(data.get('title')).trim(), company:String(data.get('company')).trim(), city:String(data.get('city')).trim(),
    format:String(data.get('format')), category:String(data.get('category')), type:String(data.get('type')),
    overview:String(data.get('overview')).trim(), responsibilities:lines(String(data.get('responsibilities'))),
    requirements:lines(String(data.get('requirements'))), benefits:lines(String(data.get('benefits'))),
    tags:String(data.get('tags')).split(',').map(item => item.trim()).filter(Boolean).slice(0, 8)
  };
  try {
    BastUpLocal.createRole(role);
    $('#vacancyModal').classList.add('hidden');
    $('#vacancyForm').reset();
    refreshJobs(); renderEmployer();
    toast('Role added to the job list.');
  } catch { toast('Could not save this role.'); }
});
function setHrTab(name) {
  for (const tab of ['Roles', 'Applications']) {
    const selected = tab === name;
    $(`#hr${tab}Panel`).classList.toggle('hidden', !selected);
    $(`#hr${tab}Tab`).classList.toggle('active', selected);
    $(`#hr${tab}Tab`).setAttribute('aria-selected', String(selected));
  }
}
$('#hrRolesTab').onclick = () => setHrTab('Roles');
$('#hrApplicationsTab').onclick = () => setHrTab('Applications');
function renderEmployer() {
  const roles = BastUpLocal.roles();
  const applications = BastUpLocal.applications();
  $('#hrOpenCount').textContent = roles.filter(role => role.status !== 'closed').length;
  $('#hrApplicationCount').textContent = applications.length;
  $('#hrNewCount').textContent = applications.filter(item => item.status === 'New').length;
  $('#hrRolesEmpty').classList.toggle('hidden', roles.length > 0);
  $('#hrApplicationsEmpty').classList.toggle('hidden', applications.length > 0);
  $('#hrRoleList').innerHTML = roles.map(role => `<article class="hr-role"><div class="hr-role-mark">${escapeHtml(role.logo)}</div><div><h3>${escapeHtml(role.title)}</h3><p>${escapeHtml(role.company)} / ${escapeHtml(role.city)} / ${escapeHtml(role.format)}</p><span>${role.status === 'closed' ? 'Closed' : 'Open'}</span></div><div class="hr-role-actions"><a href="job.html?id=${role.id}">View role</a><button type="button" data-role-status="${role.id}">${role.status === 'closed' ? 'Reopen' : 'Close role'}</button></div></article>`).join('');
  $('#hrApplicationList').innerHTML = applications.map(item => {
    const role = [...roles, ...(window.BastUpJobs || [])].find(job => job.id === item.jobId);
    return `<article class="hr-application"><div><span class="hr-app-date">${escapeHtml(new Date(item.createdAt).toLocaleDateString('en-GB'))}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.email)}</p><b>${escapeHtml(role?.title || 'Role no longer available')}</b><blockquote>${escapeHtml(item.message)}</blockquote></div><label>Status<select data-application-status="${item.id}">${['New','Reviewing','Interview','Not selected'].map(status => `<option${item.status === status ? ' selected' : ''}>${status}</option>`).join('')}</select></label></article>`;
  }).join('');
}
$('#hrRoleList').addEventListener('click', event => {
  const button = event.target.closest('[data-role-status]');
  if (!button) return;
  const id = Number(button.dataset.roleStatus);
  const role = BastUpLocal.roles().find(item => item.id === id);
  if (!role) return;
  BastUpLocal.updateRole(id, { status:role.status === 'closed' ? 'open' : 'closed' });
  refreshJobs(); renderEmployer();
});
$('#hrApplicationList').addEventListener('change', event => {
  const select = event.target.closest('[data-application-status]');
  if (!select) return;
  BastUpLocal.updateApplication(Number(select.dataset.applicationStatus), select.value);
  renderEmployer();
});
renderEmployer();
$$('.modal-wrap').forEach(modal => modal.onclick = event => {
  if (event.target === modal) modal.classList.add('hidden');
});

const initialView = location.hash.replace('#', '');
if (['jobs', 'ai', 'employer'].includes(initialView)) go(initialView, false);
