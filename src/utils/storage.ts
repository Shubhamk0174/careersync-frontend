import 'expo-sqlite/localStorage/install';

const INTRO_COMPLETED_KEY = 'careersync_intro_completed';
const SELECTED_ROLE_KEY = 'careersync_selected_role';

export type UserRoleChoice = 'student' | 'parent';

function readItem(key: string): string | null {
  try {
    if (typeof globalThis.localStorage === 'undefined') return null;
    return globalThis.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string): void {
  try {
    if (typeof globalThis.localStorage === 'undefined') return;
    globalThis.localStorage.setItem(key, value);
  } catch {
    // Non-fatal fallback on SSR/restricted storage
  }
}

function removeItem(key: string): void {
  try {
    if (typeof globalThis.localStorage === 'undefined') return;
    globalThis.localStorage.removeItem(key);
  } catch {
    // Non-fatal fallback
  }
}

export const appStorage = {
  getIntroCompleted(): boolean {
    return readItem(INTRO_COMPLETED_KEY) === 'true';
  },
  setIntroCompleted(completed: boolean): void {
    writeItem(INTRO_COMPLETED_KEY, completed ? 'true' : 'false');
  },
  getSelectedRole(): UserRoleChoice | null {
    const val = readItem(SELECTED_ROLE_KEY);
    return val === 'student' || val === 'parent' ? val : null;
  },
  setSelectedRole(role: UserRoleChoice | null): void {
    if (role === null) {
      removeItem(SELECTED_ROLE_KEY);
      return;
    }
    writeItem(SELECTED_ROLE_KEY, role);
  },
};
