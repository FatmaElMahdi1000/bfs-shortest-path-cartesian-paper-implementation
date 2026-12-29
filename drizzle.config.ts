import { defineConfig } from 'drizzle-kit'

// DATABASE_URL comes from .env: postgresql://BFS:123@localhost:56112/BFS
export default defineConfig({
    schema: './src/schema.ts',
    out: './src/shared/db/migrations',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL ?? 'postgresql://BFS:123@localhost:56112/BFS',
    },
})
