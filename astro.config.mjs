import { defineConfig } from 'astro/config';
import remarkPublicImages from './scripts/remark-public-images.mjs';

export default defineConfig({
  site: 'https://dashcloud.in',
  base: '/blog',
  trailingSlash: 'always',
  integrations: [],
  markdown: { remarkPlugins: [[remarkPublicImages, { base: '/blog' }]] },
});
