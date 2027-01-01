import { existsSync, statSync } from 'node:fs'
import type { AstroIntegration } from 'astro'
import { checkout } from '../site/checkout'
import { kinds, snacc } from '../site/code'
import { theme } from '../site/palette'
import { shelves } from './examples'
import { DIR, MODULE } from './made'

const NAME = 'snacc:playground'

/** A program can wait for what somebody types only on a page that shares nothing with others. */
export const isolated = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }

/** Whether the compiler for the playground was made. */
export const isMade = () => existsSync(MODULE)

/** Gives the page of the playground the compiler, the colours and the programs to choose from. */
export function playground(): AstroIntegration {
  return {
    name: 'snacc-playground',
    hooks: {
      'astro:config:setup': ({ updateConfig, logger }) => {
        if (!isMade()) logger.warn(`/play/ has no compiler and says so: \`pnpm playground\` makes it, from ${checkout}`)
        updateConfig({
          vite: {
            server: { fs: { allow: ['.', DIR] } },
            plugins: [{
              name: NAME,
              resolveId: id => (id === NAME ? `\0${NAME}` : undefined),
              async load(id) {
                if (id !== `\0${NAME}`) return undefined
                const values = { grammar: snacc, theme, kinds, examples: (await shelves()).flatMap(({ examples }) => examples) }
                return [
                  ...Object.entries(values).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)}`),
                  ...(isMade() ? [`import address from ${JSON.stringify(`${MODULE}?url`)}`, `export const compiler = { address, size: ${statSync(MODULE).size} }`] : ['export const compiler = undefined']),
                ].join('\n')
              },
            }],
          },
        })
      },
    },
  }
}
