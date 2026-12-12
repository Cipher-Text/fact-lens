'use client';

/**
 * Ends the browser's sign-in and shows the signed-out page. For after a change that already ended every sign-in of the
 * account on the server (a new password, the authenticator turned on or off).
 */
export async function endSessionAndLeave(): Promise<void> {
  await fetch('/auth/logout', { method: 'POST', redirect: 'manual' }).catch(() => undefined);
  // A full page load on purpose: the signed-out page is outside the app's own navigation.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign('/signed-out');
}
