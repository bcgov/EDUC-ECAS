const mix = require('laravel-mix');
const path = require('path');

/*
 |--------------------------------------------------------------------------
 | Mix Asset Management
 |--------------------------------------------------------------------------
 |
 | Mix provides a clean, fluent API for defining some Webpack build steps
 | for your Laravel application. By default, we are compiling the Sass
 | file for the application as well as bundling up all the JS files.
 |
 */

// keycloak-js 26 ships modern ESM only: webpack 4 can't read its `exports` map or parse its syntax, so alias and transpile it
mix.webpackConfig({
    resolve: {
        alias: {
            'keycloak-js$': path.resolve(__dirname, 'node_modules/keycloak-js/lib/keycloak.js')
        }
    },
    module: {
        rules: [{
            test: /\.js$/,
            include: path.resolve(__dirname, 'node_modules/keycloak-js'),
            use: {
                loader: 'babel-loader',
                options: {
                    presets: ['@babel/preset-env'],
                    plugins: [
                        '@babel/plugin-proposal-optional-chaining',
                        '@babel/plugin-proposal-nullish-coalescing-operator',
                        '@babel/plugin-proposal-class-properties',
                        '@babel/plugin-proposal-private-methods',
                        // its lazily loaded DPoP module would become a split chunk, which Mix 4 merges into app.css
                        'dynamic-import-node'
                    ]
                }
            }
        }]
    }
});

mix.js('resources/js/app.js', 'public/js')
   .sass('resources/sass/app.scss', 'public/css');

mix.js('node_modules/popper.js/dist/popper.js', 'public/js').sourceMaps();

// adds a content hash to the asset urls so browsers fetch the new files after each deploy
mix.version();