// Password hashing helpers — shared by the API and prisma/seed.ts (per architecture.md §3),
// so the seed agent must import these instead of re-implementing hashing.
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
