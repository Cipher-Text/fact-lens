import type { AccountActivity } from '@fact-lens/contracts';

/** What each permission lets a person do, in the words an editor would use. Unknown ones are shown as they are. */
const CAN: Record<string, string> = {
  'news.edit': 'Write and edit news',
  'news.submit': 'Send news for review',
  'news.review': 'Review news',
  'news.fact_check': 'Fact-check news',
  'news.publish': 'Publish and schedule news',
  'news.correct': 'Record corrections on published news',
  'media.manage': 'Manage the media library',
  'taxonomy.manage': 'Manage sections, regions and tags',
  'analytics.read': 'See analytics',
  'ads.manage': 'Manage advertising',
  'config.manage': 'Change newsroom configuration',
  'audit.read': 'Read the audit log',
  'user.manage': 'Manage accounts and the sign-in policy',
};

export const describeAccess = (capabilities: readonly string[]): string[] => {
  const known = Object.keys(CAN).filter((c) => capabilities.includes(c)).map((c) => CAN[c]!);
  const other = capabilities.filter((c) => !(c in CAN));
  return [...known, ...other];
};

/** "Chrome on macOS" from a browser's User-Agent. It is a label for telling sign-ins apart, not a security check. */
export function deviceLabel(agent: string | null): string {
  if (!agent) return 'Unknown device';
  const os = /Windows/i.test(agent) ? 'Windows' : /iPhone|iPad|iOS/i.test(agent) ? 'iOS' : /Android/i.test(agent) ? 'Android'
    : /Mac OS X|Macintosh/i.test(agent) ? 'macOS' : /CrOS/i.test(agent) ? 'ChromeOS' : /Linux/i.test(agent) ? 'Linux' : null;
  // Order matters: Edge and Opera also say Chrome, and Chrome also says Safari.
  const browser = /Edg(e|A|iOS)?\//.test(agent) ? 'Edge' : /OPR\/|Opera/.test(agent) ? 'Opera' : /Firefox\/|FxiOS/.test(agent) ? 'Firefox'
    : /Chrome\/|CriOS/.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : null;
  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? 'Unknown device';
}

const REASONS: Record<string, string> = { locked: 'the account was locked', mfa_not_set_up: 'no authenticator app is set up' };

/** One line for an item of the account's activity. A failed attempt is worded so a person can tell it was not them. */
export function describeActivity(e: Pick<AccountActivity, 'action' | 'bySelf' | 'detail'>): string {
  const detail = e.detail ?? '';
  switch (e.action) {
    case 'auth.sign_in': return detail === 'password only' ? 'Signed in with a password only' : 'Signed in';
    case 'auth.sign_out': return 'Signed out';
    case 'auth.sign_in_failed': return `A sign-in attempt failed${detail ? `: ${REASONS[detail] ?? detail.replace(/_/g, ' ')}` : ''}`;
    case 'auth.locked': return 'The account was locked after too many wrong tries';
    case 'auth.refresh_reuse': return 'A sign-in was ended because its token was used twice';
    case 'auth.session_revoked': return detail ? `Signed out ${detail}` : 'Another sign-in was ended';
    case 'account.invitation_accepted': return 'Set up the account from an invitation';
    case 'account.password_changed': return 'Changed the password';
    case 'account.password_reset_requested': return 'A password reset link was emailed';
    case 'account.password_reset': return 'Reset the password from an emailed link';
    case 'account.password_set': return 'An administrator set a new password';
    case 'account.password_change_failed': return 'A password change failed: the current password was wrong';
    case 'account.profile_changed': return 'Changed the display name';
    case 'account.mfa_enabled': case 'account.mfa_confirmed': return 'Turned on the authenticator app';
    case 'account.mfa_disabled': return 'Turned off the authenticator app';
    case 'account.mfa_disable_failed': return 'Turning off the authenticator app failed: a proof was wrong';
    case 'account.mfa_reset': return 'An administrator removed the authenticator app';
    case 'account.recovery_codes_regenerated': case 'account.recovery_codes_renewed': return 'Made new recovery codes';
    case 'account.recovery_codes_failed': return 'Making new recovery codes failed: a proof was wrong';
    case 'account.roles': return 'An administrator changed the roles';
    case 'account.enabled': return 'An administrator turned the account on';
    case 'account.disabled': return 'An administrator turned the account off';
    default: return e.action;
  }
}

/** True for things that were not the person's own doing and may need a look: failures, lock-outs, reuse. */
export const isWarning = (action: string) =>
  ['auth.sign_in_failed', 'auth.locked', 'auth.refresh_reuse', 'account.password_change_failed', 'account.mfa_disable_failed', 'account.recovery_codes_failed'].includes(action);
