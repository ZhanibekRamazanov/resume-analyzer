const $ = selector => document.querySelector(selector);
const stored = BastUpLocal.profile();
const requested = new URLSearchParams(location.search).get('role');
const preferred = requested === 'employer' || requested === 'student' ? requested : stored?.role || 'student';
$(`input[name="role"][value="${preferred}"]`).checked = true;
if (stored) {
  $('#loginName').value = stored.name || '';
  $('#loginEmail').value = stored.email || '';
  $('#loginCompany').value = stored.company || '';
}
function updateRole() {
  const employer = $('input[name="role"]:checked').value === 'employer';
  $('#companyField').classList.toggle('hidden', !employer);
  $('#loginCompany').required = employer;
}
document.querySelectorAll('input[name="role"]').forEach(input => input.addEventListener('change', updateRole));
updateRole();
$('#loginForm').addEventListener('submit', event => {
  event.preventDefault();
  const role = $('input[name="role"]:checked').value;
  BastUpLocal.saveProfile({ name:$('#loginName').value.trim(), email:$('#loginEmail').value.trim(), company:role === 'employer' ? $('#loginCompany').value.trim() : '', role });
  const job = new URLSearchParams(location.search).get('job');
  location.href = role === 'student' && /^\d+$/.test(job || '') ? `job.html?id=${encodeURIComponent(job)}` : role === 'employer' ? 'index.html#employer' : 'index.html#jobs';
});
