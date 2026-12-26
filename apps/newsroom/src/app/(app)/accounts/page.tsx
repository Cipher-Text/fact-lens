import { z } from 'zod';
import { accountSchema, mfaPolicyBodySchema, roleOptionSchema } from '@fact-lens/contracts';
import { AccountRow, InviteForm, PolicyPanel } from '@/components/AccountParts';
import { AccessProblem, Empty, Panel } from '@/components/ui';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { can } from '@/lib/nav';

export const metadata = { title: 'Accounts' };

export default async function AccountsPage() {
  const principal = await getPrincipal();
  if (!can(principal, 'user.manage')) return <Empty>You do not have permission to manage accounts.</Empty>;
  let accounts;
  let roles;
  let policy;
  try {
    [accounts, roles, { policy }] = await Promise.all([
      api('/accounts', z.array(accountSchema), { returnTo: '/accounts' }),
      api('/accounts/roles', z.array(roleOptionSchema), { returnTo: '/accounts' }),
      api('/accounts/policy', mfaPolicyBodySchema, { returnTo: '/accounts' }),
    ]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    throw err;
  }
  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Accounts</h1>
        <p className="mt-1 text-sm text-muted">
          The people who sign in to the newsroom. Invite someone with a one-time link (emailed where email is set up), or set a password for an account yourself.
          A password you set leaves their authenticator app as it is; whoever opens a setup link chooses a new password and can
          set the app up again. Both end that account&apos;s sign-ins.
        </p>
      </header>
      <Panel title="Sign-in policy" id="policy-h">
        <PolicyPanel policy={policy} />
      </Panel>
      <Panel title="Invite a person" id="invite-h">
        <InviteForm roles={roles} />
      </Panel>
      <Panel title="Accounts" id="accounts-h">
        <ul className="space-y-2">{accounts.map((a) => <AccountRow key={a.id} account={a} self={a.id === principal.subject} roles={roles} policy={policy} />)}</ul>
      </Panel>
    </div>
  );
}
