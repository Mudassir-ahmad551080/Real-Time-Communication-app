require('dotenv').config({ path: './.env' })
const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const cors = require('cors')
const path = require('path')
const fs = require('fs')

const connectDB = require('./src/config/db')
const errorHandler = require('./src/middleware/errorMiddleware')
const { authRoutes, roomRoutes } = require('./src/routes')
const initializeSocket = require('./src/socket/socketHandler')

const app = express()
const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
})

app.use(cors({ origin: '*' }))
app.use(express.json())
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

const uploadDir = path.join(__dirname, 'uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomRoutes)

app.get('/', (req, res) => {
  res.json({ message: 'CommTool API is running', version: '1.0.0' })
})

app.use(errorHandler)

initializeSocket(io)

const PORT = process.env.PORT || 5000

const startServer = async () => {
  try {
    await connectDB()
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
      console.log(`Client URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()