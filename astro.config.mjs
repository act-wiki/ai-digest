import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import rehypeArticleCards from './src/lib/rehype-article-cards.mjs';
import relativePaths from './src/lib/relative-paths.mjs';

// 产物通过 inlineStylesheets + relativePaths 实现地址自适应：
// 不写死域名或子路径，无论部署在根路径、/ai-digest/ 还是任意自定义域名与子目录均可正常工作。
export default defineConfig({
  build: {
    // 将站点 CSS 内联到 HTML，既省去一次阻塞请求，又避免 ViewTransitions 跨目录层级预加载相对路径 CSS 错位。
    inlineStylesheets: 'always',
  },
  // 保留迁移前的旧地址，静态部署生成跳转页（构建后由 relativePaths 自动转为相对跳转）。
  redirects: {
    '/cedec/2009-demons-souls-design/': '/fromsoftware/2009-demons-souls-design/',
    '/cedec/2019-ffxv-ai/': '/square-enix/2019-ffxv-ai/',
    '/cedec/2019-sekiro-background-graphics/': '/fromsoftware/2019-sekiro-background-graphics/',
    '/cedec/2022-elden-open-world/': '/fromsoftware/2022-elden-open-world/',
    '/cedec/2023-ff16-combat/': '/square-enix/2023-ff16-combat/',
    '/cedec/2025-elden-background/': '/fromsoftware/2025-elden-background/',
    '/cedec/tokuda-mhw-design/': '/capcom/tokuda-mhw-design/',
    '/gdc/2010-uncharted-animation-player-control/': '/naughty-dog/2010-uncharted-animation-player-control/',
    '/gdc/2014-last-of-us-ellie-buddy-ai/': '/naughty-dog/2014-last-of-us-ellie-buddy-ai/',
    '/gdc/2015-bloodborne/': '/gdc/2016-bloodborne/',
    '/gdc/2016-for-honor-motion-matching/': '/ubisoft/2016-for-honor-motion-matching/',
    '/gdc/2019-spiderman-ai/': '/insomniac-games/2019-spiderman-ai/',
    '/gdc/2019-spiderman-technical-postmortem/': '/insomniac-games/2019-spiderman-technical-postmortem/',
    '/gdc/2021-got-lethality/': '/sucker-punch/2021-got-lethality/',
    '/gdc/2021-got-melee/': '/sucker-punch/2021-got-melee/',
    '/gdc/2021-got-weenies/': '/sucker-punch/2021-got-weenies/',
    '/gdc/2021-miles-morales-opening/': '/insomniac-games/2021-miles-morales-opening/',
    '/gdc/2021-spiderman-miles-creative-journey/': '/insomniac-games/2021-spiderman-miles-creative-journey/',
    '/gdc/2024-spiderman2-procedural-content/': '/insomniac-games/2024-spiderman2-procedural-content/',
    '/gdc/2026-got2-combat/': '/sucker-punch/2026-got2-combat/',
    '/nintendo/2022-kirby-level/': '/cedec/2022-kirby-level/',
    '/other/2004-sakurai-risk-reward/': '/gdc/2004-sakurai-risk-reward/',
    '/other/2007-game-feel/': '/gdc/2007-game-feel/',
    '/other/2009-demons-souls-design/': '/fromsoftware/2009-demons-souls-design/',
    '/other/2009-disneyland-level-design/': '/gdc/2009-disneyland-level-design/',
    '/other/2009-l4d-ai/': '/gdc/2009-l4d-ai/',
    '/other/2010-uncharted-animation-player-control/': '/naughty-dog/2010-uncharted-animation-player-control/',
    '/other/2013-fighting-animation-body-mechanics/': '/cedec/2013-fighting-animation-body-mechanics/',
    '/other/2014-last-of-us-ellie-buddy-ai/': '/naughty-dog/2014-last-of-us-ellie-buddy-ai/',
    '/other/2015-bloodborne/': '/gdc/2016-bloodborne/',
    '/other/2017-nioh/': '/gdc/2017-nioh/',
    '/other/2017-overwatch-first-person-animation/': '/gdc/2017-overwatch-first-person-animation/',
    '/other/2018-celeste-level/': '/gdc/2018-celeste-level/',
    '/other/2018-horizon-ai-movement/': '/gdc/2018-horizon-ai-movement/',
    '/other/2018-horizon-machine-animation/': '/gdc/2018-horizon-machine-animation/',
    '/other/2019-ffxv-ai/': '/square-enix/2019-ffxv-ai/',
    '/other/2019-sekiro-background-graphics/': '/fromsoftware/2019-sekiro-background-graphics/',
    '/other/2019-spiderman-ai/': '/insomniac-games/2019-spiderman-ai/',
    '/other/2019-spiderman-technical-postmortem/': '/insomniac-games/2019-spiderman-technical-postmortem/',
    '/other/2021-got-lethality/': '/sucker-punch/2021-got-lethality/',
    '/other/2021-got-melee/': '/sucker-punch/2021-got-melee/',
    '/other/2021-got-weenies/': '/sucker-punch/2021-got-weenies/',
    '/other/2021-miles-morales-opening/': '/insomniac-games/2021-miles-morales-opening/',
    '/other/2021-spiderman-miles-creative-journey/': '/insomniac-games/2021-spiderman-miles-creative-journey/',
    '/other/2022-elden-open-world/': '/fromsoftware/2022-elden-open-world/',
    '/other/2023-ff16-combat/': '/square-enix/2023-ff16-combat/',
    '/other/2024-hifi-rush/': '/gdc/2024-hifi-rush/',
    '/other/2024-spiderman2-procedural-content/': '/insomniac-games/2024-spiderman2-procedural-content/',
    '/other/2025-astro-bot/': '/cedec/2025-astro-bot/',
    '/other/2025-elden-background/': '/fromsoftware/2025-elden-background/',
    '/other/2026-got2-combat/': '/sucker-punch/2026-got2-combat/',
    '/other/2026-silent-hill-f-melee/': '/gdc/2026-silent-hill-f-melee/',
    '/other/2026-tekken-martial/': '/cedec/2026-tekken-martial/',
    '/other/level-design-terms/': '/cedec/level-design-terms/',
    '/other/tokuda-mhw-design/': '/capcom/tokuda-mhw-design/',
  },
  integrations: [mdx(), relativePaths()],
  markdown: {
    rehypePlugins: [rehypeArticleCards],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
