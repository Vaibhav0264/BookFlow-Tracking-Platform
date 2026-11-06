import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "BookFlow Admin" } = process.env;
if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error("Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD in Backend/.env");
}
if (ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72) {
  throw new Error("ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });
const email = ADMIN_EMAIL.trim().toLowerCase();

try {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error(`User ${email} already exists; seed command will not change its role or password`);

  await prisma.user.create({
    data: {
      name: ADMIN_NAME.trim(),
      email,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: "ADMIN",
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`Created initial administrator: ${email}`);
} finally {
  await prisma.$disconnect();
}
