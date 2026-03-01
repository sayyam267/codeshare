import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { getSessionCount } from './sessions.js'
import { setupSocketHandlers } from './socket.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const PORT = process.env.PORT || 3000
const NODE_ENV = process.env.NODE_ENV || 'development'
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

const app = express()
const httpServer = createServer(app)

// CORS — relaxed in dev, same-origin in production
const corsOptions = NODE_ENV === 'production'
  ? { origin: true }
  : { origin: CLIENT_URL, credentials: true }

app.use(cors(corsOptions))

// Rate limiting on API routes
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
})
app.use('/api', limiter)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', sessions: getSessionCount() })
})

// Serve built client — single application deployment
// The client dist is always at ../client/dist relative to this file
const clientDist = path.join(__dirname, '..', 'client', 'dist')

if (fs.existsSync(clientDist)) {
  // Serve static assets (JS, CSS, images, fonts)
  app.use(express.static(clientDist))

  // SPA fallback — any non-API route serves index.html
  // so Vue Router handles client-side routing
  app.get('/{*splat}', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/socket.io')) {
      res.sendFile(path.join(clientDist, 'index.html'))
    }
  })
} else if (NODE_ENV === 'production') {
  console.warn('WARNING: client/dist not found. Run "pnpm --filter codeshare-client build" first.')
}

// Socket.io
const io = new Server(httpServer, {
  cors: NODE_ENV === 'production'
    ? {}
    : { origin: CLIENT_URL, credentials: true },
})

setupSocketHandlers(io)

httpServer.listen(PORT, () => {
  console.log(`CodeShare server running on port ${PORT} (${NODE_ENV})`)
  if (fs.existsSync(clientDist)) {
    console.log(`Serving client from ${clientDist}`)
  }
})
