import react from '@csl/config/eslint/react';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  react,
  {
    // Static English-only project showcase page; does not use multi-locale i18n.
    rules: {
      'i18next/no-literal-string': 'off',
    },
  },
]);
