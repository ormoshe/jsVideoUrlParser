const js = require('@eslint/js');
const jest = require('eslint-plugin-jest');
const globals = require('globals');

module.exports = [
  {
    ignores: ['dist/', 'node_modules/', 'coverage/', '*.js', '*.mjs', '*.json', 'lib/provider/template.js', 'lib/provider/template.d.ts'],
  },
  js.configs.recommended,
  {
    files: ['lib/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {...globals.node, ...globals.browser},
    },
    rules: {
      'arrow-body-style': ['error', 'as-needed', {requireReturnForObjectLiteral: true}],
      'arrow-parens': ['error', 'as-needed'],
      'arrow-spacing': 'error',
      'camelcase': ['error', {properties: 'never'}],
      'comma-dangle': ['error', 'always-multiline'],
      'guard-for-in': 'error',
      'indent': ['error', 2],
      'keyword-spacing': 'error',
      'linebreak-style': ['error', 'unix'],
      'no-eq-null': 'error',
      'no-multi-str': 'error',
      'no-trailing-spaces': 'error',
      'no-useless-escape': 'error',
      'no-use-before-define': ['error', {functions: false}],
      'quotes': ['error', 'single'],
      'semi': ['error', 'always'],
      'space-before-blocks': ['error', {classes: 'always', functions: 'always', keywords: 'always'}],
      'space-before-function-paren': ['error', 'never'],
      'space-infix-ops': 'error',
      'space-unary-ops': ['error', {nonwords: false, words: true}],
    },
  },
  {
    files: ['lib/**/*.test.js', 'lib/testUrls.js'],
    ...jest.configs['flat/recommended'],
    rules: {
      ...jest.configs['flat/recommended'].rules,
      'jest/expect-expect': 'off',
      'jest/valid-expect': 'off',
    },
  },
];
