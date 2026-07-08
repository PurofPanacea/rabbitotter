import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
  // Explicitly tell Prisma v7 that we are using a standard Node runtime
  client: {
    engineType: "binary",
  },
});
