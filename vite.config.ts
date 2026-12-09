import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' makes the build work under any GitHub Pages sub-path (https://USER.github.io/REPO/).
// HashRouter (see main.tsx) means page refreshes and shared deep links work without server rewrites.
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] })
