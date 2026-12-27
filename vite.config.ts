import { defineConfig, type Connect } from 'vite'
import steamNews from './api/steam-news.ts'
import react from '@vitejs/plugin-react'
import { localEditor } from './scripts/local-editor.ts'

function newsEndpoint(server: { middlewares: Connect.Server }) {
  server.middlewares.use('/api/steam-news', (req, res, next) => {
    void steamNews(req, res).catch(next)
  })
}
export default defineConfig({
  plugins: [
    react(),
    { name: 'local-studio-editor', configureServer: localEditor },
    { name: 'steam-news', configureServer: newsEndpoint, configurePreviewServer: newsEndpoint },
  ],
})
