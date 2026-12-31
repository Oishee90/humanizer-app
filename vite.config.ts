import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A relative base lets the same build work locally and under /<repo>/ on GitHub Pages.
export default defineConfig({ base: './', plugins: [react()] });
