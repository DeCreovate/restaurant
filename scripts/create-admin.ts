/**
 * Creates an admin account, or resets the password of an existing one.
 * Run: npm run admin:create
 */
import "dotenv/config";
import { createInterface } from "node:readline/promises";

async function main() {
  const { auth } = await import("../src/server/auth");
  const { db } = await import("../src/server/db");

  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const email = (process.env.ADMIN_EMAIL ?? (await prompt.question("Admin email: "))).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? (await prompt.question("Password (10+ characters, shown as you type): "));
  prompt.close();
  if (!email.includes("@") || password.length < 10) throw new Error("Enter a real email and a password of 10 or more characters.");

  const context = await auth.$context;
  const hash = await context.password.hash(password);
  const existing = await db.user.findUnique({ where: { email } });

  if (existing) {
    await db.user.update({ where: { id: existing.id }, data: { role: "ADMIN" } });
    await db.account.updateMany({ where: { userId: existing.id, providerId: "credential" }, data: { password: hash } });
    await db.session.deleteMany({ where: { userId: existing.id } });
    console.log(`Password updated for ${email}.`);
  } else {
    const user = await context.internalAdapter.createUser({ email, name: "Admin", emailVerified: true, role: "ADMIN" }, { method: "admin" });
    await context.internalAdapter.linkAccount({ userId: user.id, providerId: "credential", accountId: user.id, password: hash });
    console.log(`Admin ${email} created.`);
  }
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
