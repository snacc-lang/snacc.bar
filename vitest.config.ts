import { defineConfig } from 'vitest/config'

// A page of the site is compared with what the compiler of a checkout does, which takes a while on a cold machine.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 } })
