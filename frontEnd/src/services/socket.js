import { io } from 'socket.io-client'

const SOCKET_URL = 'http://localhost:5000'

class SocketService {
  constructor() {
    this.socket = null
    this.listeners = new Map()
  }

  connect() {
    if (this.socket?.connected) {
      return this.socket
    }

    this.socket = io(SOCKET_URL, {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    })

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id)
    })

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
    })

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
    })

    this.socket.connect()
    return this.socket
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  joinRoom(roomId, userId, username) {
    this.socket?.emit('join-room', { roomId, userId, username })
  }

  leaveRoom(roomId) {
    this.socket?.emit('leave-room', { roomId })
  }

  sendOffer(targetSocketId, offer, roomId) {
    this.socket?.emit('offer', { targetSocketId, offer, roomId })
  }

  sendAnswer(targetSocketId, answer, roomId) {
    this.socket?.emit('answer', { targetSocketId, answer, roomId })
  }

  sendIceCandidate(targetSocketId, candidate, roomId) {
    this.socket?.emit('ice-candidate', { targetSocketId, candidate, roomId })
  }

  sendChatMessage(roomId, message, username) {
    this.socket?.emit('chat-message', { roomId, message, username })
  }

  sendTyping(roomId, username, isTyping) {
    this.socket?.emit('typing', { roomId, username, isTyping })
  }

  sendDraw(roomId, data) {
    this.socket?.emit('draw', { roomId, data })
  }

  clearWhiteboard(roomId) {
    this.socket?.emit('clear-whiteboard', { roomId })
  }

  toggleAudio(roomId, isMuted) {
    this.socket?.emit('toggle-audio', { roomId, isMuted })
  }

  toggleVideo(roomId, isVideoOff) {
    this.socket?.emit('toggle-video', { roomId, isVideoOff })
  }

  on(event, callback) {
    this.socket?.on(event, callback)
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event).push(callback)
  }

  off(event, callback) {
    this.socket?.off(event, callback)
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event)
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  removeAllListeners() {
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach(callback => {
        this.socket?.off(event, callback)
      })
    })
    this.listeners.clear()
  }

  getSocket() {
    return this.socket
  }

  isConnected() {
    return this.socket?.connected || false
  }
}

export const socketService = new SocketService()
export default socketService