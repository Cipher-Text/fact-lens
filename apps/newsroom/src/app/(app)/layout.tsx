import { ConfirmProvider } from '@/components/Confirm';
import { UnsavedGuard } from '@/components/UnsavedGuard';
import { AccountMenu } from '@/components/AccountMenu';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SidebarNav } from '@/components/NavLinks';
import { getPrincipal, staffNamer } from '@/lib/current';
import { groupedNav, visibleNav } from '@/lib/nav';

// Every page here depends on who is signed in, so none may be built ahead of time.
export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const principal = await getPrincipal();
  const sections = groupedNav(visibleNav(principal)).map(({ group, items }) => ({ group, items: items.map(({ href, label }) => ({ href, label })) }));
  const nameOf = await staffNamer([principal.subject]);
  return (
    <ConfirmProvider>
      <UnsavedGuard>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-30 focus:rounded focus:bg-panel focus:px-3 focus:py-2">Skip to content</a>
      <div className="lg:flex lg:min-h-screen">
        <aside className="border-b border-line bg-panel px-3 py-3 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:py-4">
          <SidebarNav sections={sections} />
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-end gap-3 border-b border-line bg-panel px-4 py-2.5">
            <ThemeToggle />
            <AccountMenu name={nameOf(principal.subject)} roles={principal.roles.join(', ')} capabilities={principal.capabilities.join(', ')} />
          </header>
          <main id="main" className="mx-auto max-w-6xl px-4 py-6 lg:px-8">{children}</main>
        </div>
      </div>
      </UnsavedGuard>
    </ConfirmProvider>
  );
}
