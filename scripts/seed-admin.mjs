import fs from "node:fs";
import path from "node:path";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found in project root.");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const adminEmail = process.env.ADMIN_EMAIL || "softtech.admin.st@gmail.com";
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY in .env.local.");
  }
  if (!adminPassword || adminPassword.length < 8) {
    throw new Error("ADMIN_PASSWORD must be set in .env.local (at least 8 characters).");
  }

  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });

  const auth = getAuth();
  let uid;

  try {
    const existing = await auth.getUserByEmail(adminEmail);
    uid = existing.uid;
    await auth.updateUser(uid, {
      password: adminPassword,
      displayName: "PosterVerse Admin",
    });
    console.log(`Updated existing admin user: ${adminEmail} (${uid})`);
  } catch (err) {
    const code = err?.code;
    if (code !== "auth/user-not-found") {
      throw err;
    }
    const created = await auth.createUser({
      email: adminEmail,
      password: adminPassword,
      displayName: "PosterVerse Admin",
    });
    uid = created.uid;
    console.log(`Created admin user: ${adminEmail} (${uid})`);
  }

  await auth.setCustomUserClaims(uid, { admin: true });
  console.log("Set custom claim { admin: true } successfully.");
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
