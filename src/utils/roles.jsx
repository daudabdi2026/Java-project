

export function stripRolePrefix(role) {
  if (!role) return '';
  return role.startsWith('ROLE_') ? role.slice(5) : role;
}

export function isAdmin(role) {
  return stripRolePrefix(role).toUpperCase() === 'ADMIN';
}

export function roleLabel(role) {
  const clean = stripRolePrefix(role);
  if (!clean) return '';
  return clean.charAt(0) + clean.slice(1).toLowerCase();
}
