const BastUpLocal = (() => {
  const prefix = 'bastup.v1.';
  const read = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(prefix + key)); return value ?? fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => localStorage.setItem(prefix + key, JSON.stringify(value));
  const profile = () => read('profile', null);
  const saveProfile = value => write('profile', value);
  const signOut = () => localStorage.removeItem(prefix + 'profile');
  const roles = () => read('roles', []).filter(item => item && Number.isSafeInteger(item.id) && typeof item.title === 'string');
  const saveRoles = value => write('roles', value);
  const applications = () => read('applications', []).filter(item => item && Number.isSafeInteger(item.id));
  const saveApplications = value => write('applications', value);
  const allJobs = () => [...roles().filter(item => item.status !== 'closed'), ...(window.BastUpJobs || [])];
  const createRole = value => {
    const item = { ...value, id: Date.now(), logo: (value.company || 'B').slice(0, 1).toUpperCase(), salary: 'Discussed at interview', local: true, status: 'open' };
    saveRoles([item, ...roles()]);
    return item;
  };
  const updateRole = (id, changes) => saveRoles(roles().map(item => item.id === id ? { ...item, ...changes } : item));
  const removeRole = id => saveRoles(roles().filter(item => item.id !== id));
  const createApplication = value => {
    const existing = applications();
    if (existing.some(item => item.jobId === value.jobId && item.email.toLowerCase() === value.email.toLowerCase())) return false;
    saveApplications([{ ...value, id: Date.now(), status: 'New', createdAt: new Date().toISOString() }, ...existing]);
    return true;
  };
  const updateApplication = (id, status) => saveApplications(applications().map(item => item.id === id ? { ...item, status } : item));
  return { profile, saveProfile, signOut, roles, createRole, updateRole, removeRole, applications, createApplication, updateApplication, allJobs };
})();
window.BastUpLocal = BastUpLocal;
