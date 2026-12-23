const jobs = BastUpLocal.allJobs();
const id = Number(new URLSearchParams(location.search).get('id')) || 1;
const job = jobs.find(item => item.id === id);
const $ = selector => document.querySelector(selector);

function addItems(selector, items) {
  const list = $(selector);
  items.forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    list.append(li);
  });
}

if (!job) {
  $('#detailTitle').textContent = 'Role not found.';
  $('#detailOverview').textContent = 'This role is unavailable. Browse other openings to keep exploring.';
  $('.detail-meta').remove();
  $('.detail-aside').remove();
  $('.detail-application').remove();
  document.querySelectorAll('.detail-copy section:not(:first-child)').forEach(section => section.remove());
} else {
  document.title = `${job.title} | BastUp`;
  $('#detailTitle').textContent = job.title;
  $('#detailCompany').textContent = job.company;
  $('#detailMark').textContent = job.logo;
  $('#detailOverview').textContent = job.overview;
  $('#detailNote').textContent = job.example ? 'Explore this role' : 'Open role';
  $('#detailAsideText').textContent = 'Compare your resume with the role and see where your skills fit.';
  $('#detailCompare').href = `resume.html?job=${encodeURIComponent(job.id)}`;
  const profile = BastUpLocal.profile();
  if (profile?.role === 'employer') {
    $('#application').classList.add('hidden');
    $('.detail-secondary-link').classList.add('hidden');
  }
  if (profile) {
    $('#detailAccountLink').textContent = profile.name.split(' ')[0];
    $('#detailApplicant').textContent = `Applying as ${profile.name} (${profile.email})`;
  } else {
    $('#detailApplicant').textContent = 'Sign in as a student to save your response.';
    const link = document.createElement('a');
    link.href = `login.html?role=student&job=${job.id}`;
    link.textContent = 'Sign in';
    $('#detailApplicant').append(' ', link);
  }
  const metadata = [
    ['Location', job.city], ['Workplace', job.format], ['Schedule', job.type], ['Pay', job.salary]
  ];
  metadata.forEach(([label, value]) => {
    const item = document.createElement('div');
    const name = document.createElement('span'); name.textContent = label;
    const content = document.createElement('b'); content.textContent = value;
    item.append(name, content);
    $('#detailMeta').append(item);
  });
  addItems('#detailResponsibilities', job.responsibilities);
  addItems('#detailRequirements', job.requirements);
  addItems('#detailBenefits', job.benefits);
  job.tags.forEach(tag => {
    const span = document.createElement('span');
    span.textContent = tag;
    $('#detailTags').append(span);
  });
  $('#detailApplyForm').addEventListener('submit', event => {
    event.preventDefault();
    const applicant = BastUpLocal.profile();
    if (applicant?.role !== 'student') {
      $('#detailApplyStatus').textContent = 'Sign in as a student to apply.';
      return;
    }
    try {
      const saved = BastUpLocal.createApplication({ jobId:job.id, name:applicant.name, email:applicant.email, message:$('#detailMessage').value.trim() });
      $('#detailApplyStatus').textContent = saved ? 'Application saved.' : 'You have already applied for this role.';
      if (saved) $('#detailApplyForm').reset();
    } catch { $('#detailApplyStatus').textContent = 'Could not save the application.'; }
  });
}
