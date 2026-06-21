const rooms = new Map()

const initializeSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`)

    socket.on('join-room', ({ roomId, userId, username }) => {
      socket.join(roomId)

      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Map())
      }

      rooms.get(roomId).set(socket.id, {
        userId,
        username,
        socketId: socket.id,
        isMuted: false,
        isVideoOff: false,
        isScreenSharing: false
      })

      socket.to(roomId).emit('user-joined', {
        userId,
        username,
        socketId: socket.id
      })

      const participants = Array.from(rooms.get(roomId).values()).map(p => ({
        userId: p.userId,
        username: p.username,
        socketId: p.socketId
      }))
      io.to(roomId).emit('participants-update', participants)

      console.log(`User ${username} joined room ${roomId}`)
    })

    socket.on('offer', ({ roomId, targetSocketId, offer }) => {
      socket.to(targetSocketId).emit('offer', {
        socketId: socket.id,
        offer
      })
    })

    socket.on('answer', ({ roomId, targetSocketId, answer }) => {
      socket.to(targetSocketId).emit('answer', {
        socketId: socket.id,
        answer
      })
    })

    socket.on('ice-candidate', ({ roomId, targetSocketId, candidate }) => {
      socket.to(targetSocketId).emit('ice-candidate', {
        socketId: socket.id,
        candidate
      })
    })

    socket.on('toggle-audio', ({ roomId, isMuted }) => {
      const room = rooms.get(roomId)
      if (room && room.has(socket.id)) {
        const user = room.get(socket.id)
        user.isMuted = isMuted
        io.to(roomId).emit('user-audio-toggle', {
          socketId: socket.id,
          isMuted
        })
      }
    })

    socket.on('toggle-video', ({ roomId, isVideoOff }) => {
      const room = rooms.get(roomId)
      if (room && room.has(socket.id)) {
        const user = room.get(socket.id)
        user.isVideoOff = isVideoOff
        io.to(roomId).emit('user-video-toggle', {
          socketId: socket.id,
          isVideoOff
        })
      }
    })

    socket.on('draw', ({ roomId, data }) => {
      socket.to(roomId).emit('draw', data)
    })

    socket.on('clear-whiteboard', ({ roomId }) => {
      io.to(roomId).emit('clear-whiteboard')
    })

    socket.on('chat-message', ({ roomId, message, username }) => {
      io.to(roomId).emit('chat-message', {
        message,
        username,
        socketId: socket.id,
        timestamp: new Date().toISOString()
      })
    })

    socket.on('typing', ({ roomId, username, isTyping }) => {
      socket.to(roomId).emit('user-typing', {
        username,
        isTyping
      })
    })

    socket.on('leave-room', ({ roomId }) => {
      handleUserLeave(socket, roomId, io)
    })

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`)
      rooms.forEach((participants, roomId) => {
        if (participants.has(socket.id)) {
          handleUserLeave(socket, roomId, io)
        }
      })
    })
  })

  function handleUserLeave(socket, roomId, io) {
    const room = rooms.get(roomId)
    if (room) {
      const user = room.get(socket.id)
      room.delete(socket.id)

      socket.to(roomId).emit('user-left', {
        socketId: socket.id,
        userId: user?.userId,
        username: user?.username
      })

      const participants = Array.from(room.values()).map(p => ({
        userId: p.userId,
        username: p.username,
        socketId: p.socketId,
        isMuted: p.isMuted,
        isVideoOff: p.isVideoOff
      }))

      io.to(roomId).emit('participants-update', participants)

      if (room.size === 0) {
        rooms.delete(roomId)
        console.log(`Room ${roomId} deleted as no participants left`)
      }
    }
    socket.leave(roomId)
  }
}

module.exports = initializeSocket