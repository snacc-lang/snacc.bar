import starlight from '@astrojs/starlight'
import { satteri } from '@astrojs/markdown-satteri'
import { defineConfig } from 'astro/config'
import links from 'starlight-links-validator'
import { Manual } from './src/manual/manual'
import { anchored, fitted } from './src/manual/plugin'
import { sidebar } from './src/manual/sidebar'
import { snacc } from './src/site/code'
import { theme } from './src/site/palette'
import { policy } from './src/site/policy'
import { words } from './src/site/words'

const manual = await Manual.read()
const nothing = './src/components/manual/Nothing.astro'

export default defineConfig({
  site: words.address,
  trailingSlash: 'always',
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
        SocialIcons: './src/components/manual/Links.astro',
        ThemeProvider: nothing,
        ThemeSelect: nothing,
      },
      customCss: ['./src/styles/manual.css'],
      disable404Route: true,
      markdown: { headingLinks: false },
      editLink: { baseUrl: words.source },
      routeMiddleware: './src/manual/route.ts',
      sidebar: sidebar(manual),
      plugins: [links()],
      expressiveCode: {
        themes: [theme('day'), theme('night')],
        useStarlightDarkModeSwitch: false,
        themeCssSelector: false,
        useDarkModeMediaQuery: true,
        minSyntaxHighlightingColorContrast: 0,
        shiki: { langs: [snacc], langAlias: { output: 'txt', grammar: 'txt', refused: 'txt' } },
        defaultProps: { frame: 'none' },
        styleOverrides: {
          borderRadius: '0', borderWidth: '0', codeBackground: 'var(--tint)', codeFontFamily: 'var(--mono)', codeFontSize: '0.98rem', codeLineHeight: '1.55', codePaddingBlock: '0.9rem', codePaddingInline: '1.1rem',
          uiFontFamily: 'var(--serif)', focusBorder: 'var(--link)',
          frames: { frameBoxShadowCssValue: 'none', inlineButtonForeground: 'var(--text)', inlineButtonBorder: 'transparent', tooltipSuccessBackground: 'var(--text)', tooltipSuccessForeground: 'var(--ground)' },
        },
      },
    }),
    policy(),
  ],
})
