// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

import sitemap from '@astrojs/sitemap';

/**
 * Prevents remark-math from converting stray `$` characters into KaTeX
 * in posts that do not explicitly set `math: true` in frontmatter.
 */
function remarkGuardMath() {
  return (tree, file) => {
    const mathEnabled = Boolean(file?.data?.astro?.frontmatter?.math);
    if (mathEnabled) return;

    const visit = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'inlineMath') {
        node.type = 'text';
        node.value = `$${node.value}$`;
        return;
      }
      if (node.type === 'math') {
        node.type = 'text';
        node.value = `$$${node.value}$$`;
        return;
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          visit(child);
        }
      }
    };

    visit(tree);
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://lgrando.com.br',
  output: 'static',
  trailingSlash: 'always',

  build: {
    format: 'directory',
  },

  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkGuardMath],
      rehypePlugins: [rehypeKatex],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      wrap: true,
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [sitemap({ filter: (page) => !page.includes("/partials/") })]
});