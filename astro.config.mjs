import { defineConfig } from 'astro/config';

// BASE_PATH is set by the GitHub Actions workflow (/<repo>); locally the site lives at /
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  output: 'static',
  trailingSlash: 'ignore',
});
