"use client";

import { createAuthClient } from "better-auth/react";

const authClient = createAuthClient();

export function SignOutButton() {
  return (
    <button
      type="button"
      className="py-2 underline"
      onClick={async () => {
        await authClient.signOut();
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/admin/login");
      }}
    >
      Sign out
    </button>
  );
}
