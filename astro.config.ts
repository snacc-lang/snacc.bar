import starlight from '@astrojs/starlight'
import { satteri } from '@astrojs/markdown-satteri'
import { defineConfig } from 'astro/config'
import links from 'starlight-links-validator'
import { Manual } from './src/manual/manual'
import { anchored, fitted } from './src/manual/plugin'
import { sidebar } from './src/manual/sidebar'
import { opened } from './src/play/opened'
import { isolated, playground } from './src/play/plugin'
import { snacc } from './src/site/code'
import { theme } from './src/site/palette'
import { policy } from './src/site/policy'
import { words } from './src/site/words'

const manual = await Manual.read()
const nothing = './src/components/manual/Nothing.astro'

export default defineConfig({
  site: words.address,
  trailingSlash: 'always',
  // As `public/_headers` has it, so that it is the same while somebody works on it.
  server: { headers: isolated },
  // A style within a page needs a hash in the policy.
  build: { inlineStylesheets: 'never' },
  markdown: { processor: satteri({ mdastPlugins: [fitted(manual)], hastPlugins: anchored(), features: { smartPunctuation: false, attributes: true } }) },
  integrations: [
    starlight({
      title: words.name,
      components: {
        Head: './src/components/manual/Head.astro',
        Footer: './src/components/manual/Footer.astro',
        PageTitle: './src/components/manual/PageTitle.astro',
        Header: './src/components/manual/Header.astro',
        MobileMenuFooter: './src/components/manual/Menu.astro',
        ThemeProvider: nothing,
        ThemeSelect: nothing,
      },
      customCss: ['scale', 'frame', 'contents', 'text', 'code', 'reference', 'entrance'].map(name => `./src/styles/manual/${name}.css`),
      disable404Route: true,
      markdown: { headingLinks: false },
      editLink: { baseUrl: words.source },
      routeMiddleware: './src/manual/route.ts',
      sidebar: sidebar(manual),
      // It knows only the pages of the manual. tests/links.test.ts looks at all links on all pages.
      plugins: [links({ exclude: ({ link }) => link.startsWith('/') && !link.startsWith('/manual/') })],
      expressiveCode: {
        plugins: [opened()],
        themes: [theme],
        useStarlightDarkModeSwitch: false,
        themeCssSelector: false,
        minSyntaxHighlightingColorContrast: 0,
        shiki: { langs: [snacc], langAlias: { output: 'txt', grammar: 'txt', refused: 'txt' } },
        defaultProps: { frame: 'none' },
        styleOverrides: {
          borderRadius: 'var(--round)', borderWidth: '0', codeBackground: 'var(--panel)', codeForeground: 'var(--on-panel)', codeFontFamily: 'var(--mono)', codeFontSize: 'var(--code)', codeLineHeight: '1.6', codePaddingBlock: 'var(--space-4)', codePaddingInline: 'var(--space-6)',
          uiFontFamily: 'var(--sans)', focusBorder: 'var(--link)',
          frames: { frameBoxShadowCssValue: 'none', inlineButtonForeground: 'var(--panel-quiet)', inlineButtonBorder: 'transparent', tooltipSuccessBackground: 'var(--text)', tooltipSuccessForeground: 'var(--ground)' },
        },
      },
    }),
    playground(),
    policy(),
  ],
})
