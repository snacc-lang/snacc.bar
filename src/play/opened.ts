import { definePlugin, type ExpressiveCodePlugin } from '@astrojs/starlight/expressive-code'
import { h } from 'hastscript'
import { packed } from './link'

/** What the Markdown of the docs says behind the language of a program that the playground can run. */
export const RUNS = 'runs'

export const address = async (text: string) => `/play/${await packed(`${text.trimEnd()}\n`)}`

/** Gives each block that is a whole program a link that opens it in the playground. */
export function opened(): ExpressiveCodePlugin {
  return definePlugin({
    name: 'snacc-opened',
    hooks: {
      postprocessRenderedBlock: async ({ codeBlock, renderData }) => {
        if (!codeBlock.metaOptions.getBoolean(RUNS)) return
        renderData.blockAst.children.push(h('a', { class: 'open', href: await address(codeBlock.code), dataTip: 'Open in the playground', ariaLabel: 'Open in the playground' }))
      },
    },
  })
}
