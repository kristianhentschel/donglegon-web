import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  base: '/donglegon-web/',
  plugins: [
    svelte({

    }),
  ]
});
