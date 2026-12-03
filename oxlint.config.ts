import { defineConfig } from 'oxlint';
import solidV2 from 'eslint-plugin-solid/configs/v2';

// One lint config for every app and package in the npm workspace (D-0024).
export default defineConfig({
  jsPlugins: ['eslint-plugin-solid'],
  ignorePatterns: ['**/*.gen.*', '**/dist', '**/src/server/wasm'],
  settings: solidV2.settings,
  rules: solidV2.rules,
});
