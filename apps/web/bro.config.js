const path = require('node:path');
const pkg = require('./package');

module.exports = {
  apiPath: 'stubs/api',
  webpackConfig: {
    output: { publicPath: `/static/${pkg.name}/${process.env.VERSION || pkg.version}/` },
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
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
  features: { 'wolves-web': {} },
  config: {
    'wolves-web.agent': process.env.AGENT_URL || 'http://localhost:8787',
  },
  htmlTemplatePath: undefined,
};
