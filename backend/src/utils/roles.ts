export type SystemRole = 'ADMIN' | 'DIRECTOR' | 'EMPLOYEE';

export function hasAnyRole(currentRole: string, allowed: SystemRole[]): boolean {
  return allowed.includes(currentRole as SystemRole);
}
