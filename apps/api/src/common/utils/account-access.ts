export function needsSecondFactor(roles: readonly string[]) {
  return roles.some((role) => ['president', 'vp', 'treasurer', 'admin'].includes(role));
}
