import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// React Router uses this non-network dummy origin when resolving relative URLs.
// Keep the production output free of loopback URLs without editing dependencies
// or changing BrowserRouter's normal current-window origin on either public host.
const canonicalRouterFallback: Plugin = {
  name: 'anicraze-canonical-router-fallback',
  apply: 'build',
  transform(code, id) {
    if (!id.includes('/node_modules/react-router/')) return null
    const next = code.replace(/(['"])http:\/\/localhost\1/g, '"https://anicraze.com"')
    return next === code ? null : { code: next, map: null }
  },
}

export default defineConfig({ plugins: [react(), canonicalRouterFallback], build: { chunkSizeWarningLimit: 650,
  rollupOptions: { output: { onlyExplicitManualChunks: true, manualChunks(id) {
    if (id.includes('three') || id.includes('react-three')) return 'showroom-3d'
    if (id.includes('gsap')) return 'motion'
  } } }
} })
