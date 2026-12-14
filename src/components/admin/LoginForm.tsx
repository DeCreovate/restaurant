"use client";

import { createAuthClient } from "better-auth/react";
import { useState, type FormEvent } from "react";

const authClient = createAuthClient();

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await authClient.signIn.email({ email: String(form.get("email")), password: String(form.get("password")) });
    if (result.error) {
      setError(result.error.status === 429 ? "Too many attempts. Wait a minute and try again." : "Wrong email or password.");
      setBusy(false);
      return;
    }
    // A full page load, so the server reads the new login cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin");
  }

  return (
    // method="post" keeps the password out of the address bar if JavaScript has not loaded yet.
    <form method="post" onSubmit={submit} className="space-y-4">
      <label className="label">Email<input name="email" type="email" required autoComplete="username" className="field" /></label>
      <label className="label">Password<input name="password" type="password" required autoComplete="current-password" className="field" /></label>
      {error && <p className="alert" role="alert">{error}</p>}
      <button className="btn btn-dark w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
