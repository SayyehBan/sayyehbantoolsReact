import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'mui/index': 'src/mui/index.ts',
    'redux/index': 'src/redux/index.ts',
  },
  format: ['esm', 'cjs'],
  // TS 7 does not expose the legacy compiler API required by rollup-plugin-dts; emit .d.ts via tsc in package.json build script.
  dts: false,
  splitting: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  target: 'es2020',
  loader: {
    '.svg': 'dataurl',
  },
  outExtension({ format }) {
    return {
      js: format === 'esm' ? '.mjs' : '.cjs',
    };
  },
  external: [
    'react',
    'react-dom',
    'react/jsx-runtime',
    '@mui/material',
    '@mui/icons-material',
    '@emotion/react',
    '@emotion/styled',
    '@emotion/cache',
    'stylis',
    'stylis-plugin-rtl',
    'i18next',
    'react-i18next',
    'react-toastify',
    'react-country-flag',
    'react-router-dom',
    'formik',
    'framer-motion',
    '@reduxjs/toolkit',
  ],
});
