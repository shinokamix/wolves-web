const path = require('node:path');
const pkg = require('./package');

const version =
  process.env.NODE_ENV === 'production' ? process.env.VERSION || pkg.version : pkg.version;

module.exports = {
  apiPath: 'stubs/api',
  webpackConfig: {
    output: { publicPath: `/static/${pkg.name}/${version}/` },
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    module: {
      rules: [
        {
          // BroJS re-exports these optional helpers, which read localStorage when loaded.
          test: /[/\\]@brojs[/\\]i18nextreactconfig[/\\]index\.js$/,
          sideEffects: false,
        },
      ],
    },
    plugins: [
      {
        apply(compiler) {
          compiler.hooks.done.tap('fail-on-error', (stats) => {
            if (!compiler.watchMode && stats.hasErrors()) {
              process.exitCode = 1;
            }
          });
        },
      },
    ],
  },
  navigations: { 'wolves-web.main': '/wolves-web' },
  features: { 'wolves-web': require('./src/shared/config/features.json') },
  config: {
    'wolves-web.agent': process.env.AGENT_URL || 'http://localhost:8787',
  },
  htmlTemplatePath: undefined,
};
