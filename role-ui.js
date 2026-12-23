const bastUpRole = BastUpLocal.profile()?.role;
if (bastUpRole === 'student') {
  document.querySelectorAll('[data-employer-entry]').forEach(element => element.classList.add('hidden'));
} else if (!bastUpRole) {
  document.querySelectorAll('[data-employer-entry] a[href="index.html#employer"]').forEach(link => {
    link.href = 'login.html?role=employer';
  });
}
