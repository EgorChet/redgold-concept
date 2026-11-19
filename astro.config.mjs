import { defineConfig } from 'astro/config';

// BASE_PATH is set by the GitHub Actions workflow (/<repo>/new); locally it is /new
export default defineConfig({
  base: process.env.BASE_PATH || '/new',
  output: 'static',
  trailingSlash: 'ignore',
});
