// @ts-check

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'TimeSync Docs',
  tagline: 'Developer documentation for the TimeSync real-time contest timer platform',
  favicon: 'img/favicon.ico',
  url: 'https://timesync.dev',
  baseUrl: '/',
  organizationName: 'timesync',
  projectName: 'timesync',
  onBrokenLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          routeBasePath: '/',
          editUrl: 'https://github.com/your-username/TimeSync/tree/main/docs/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/timesync-social-card.png',
      navbar: {
        title: '⏱️ TimeSync',
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: 'Docs',
          },
          {
            href: 'https://github.com/your-username/TimeSync',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Documentation',
            items: [
              { label: 'Getting Started', to: '/' },
              { label: 'Architecture', to: '/architecture' },
              { label: 'API Reference', to: '/api/rest-endpoints' },
            ],
          },
          {
            title: 'Community',
            items: [
              { label: 'GitHub Issues', href: 'https://github.com/your-username/TimeSync/issues' },
              { label: 'Discussions', href: 'https://github.com/your-username/TimeSync/discussions' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} TimeSync Contributors. Built with Docusaurus.`,
      },
      prism: {
        theme: require('prism-react-renderer').themes.github,
        darkTheme: require('prism-react-renderer').themes.dracula,
      },
      colorMode: {
        defaultMode: 'dark',
        respectPrefersColorScheme: true,
      },
    }),
};

module.exports = config;
