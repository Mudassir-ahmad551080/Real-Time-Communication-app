import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import Peer from 'simple-peer'
import { useAuth } from '../context/AuthContext'

const API_URL = 'http://localhost:5000/api'
const SOCKET_URL = 'http://localhost:5000'

const COLORS = ['#000000', '#e94560', '#00d9a5', '#ffc107', '#0f3460', '#8b5cf6']

function Room() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [socket, setSocket] = useState(null)
  const [peers, setPeers] = useState([])
  const [participants, setParticipants] = useState([])
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [files, setFiles] = useState([])
  const [activeTab, setActiveTab] = useState('chat')
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [showWhiteboard, setShowWhiteboard] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const [whiteboardTool, setWhiteboardTool] = useState('pen')
  const [whiteboardColor, setWhiteboardColor] = useState('#000000')
  const [lineWidth, setLineWidth] = useState(3)

  const localStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const peersRef = useRef([])
  const socketRef = useRef(null)

  const localVideoRef = useRef(null)
  const whiteboardCanvasRef = useRef(null)
  const isDrawingRef = useRef(false)
  const lastPosRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    joinRoom()
    initSocket()
    fetchFiles()

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave-room', { roomId })
        socketRef.current.disconnect()
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop())
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [roomId])

  async function joinRoom() {
    try {
      const token = localStorage.getItem('token')
      await fetch(`${API_URL}/rooms/${roomId}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
    } catch (error) {
      console.error('Failed to join room:', error)
    }
  }

  useEffect(() => {
    if (whiteboardCanvasRef.current) {
      const canvas = whiteboardCanvasRef.current
      const ctx = canvas.getContext('2d')
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
  }, [showWhiteboard])

  async function initSocket() {
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      })
    } catch (err) {
      console.error('Failed to get media:', err)
      return
    }

    localStreamRef.current = stream
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream
    }

    const newSocket = io(SOCKET_URL)
    socketRef.current = newSocket
    setSocket(newSocket)

    newSocket.on('connect', () => {
      newSocket.emit('join-room', {
        roomId,
        userId: user.id,
        username: user.username
      })
    })

    newSocket.on('user-joined', ({ socketId, userId, username }) => {
      if (!localStreamRef.current) return
      const peer = createPeer(socketId, newSocket.id, localStreamRef.current)
      if (!peer) return
      peersRef.current.push({
        peerID: socketId,
        peer,
        username
      })
      const peerObj = { peer, username, socketId }
      setPeers(users => [...users, peerObj])
    })

    newSocket.on('user-left', ({ socketId }) => {
      const peerObj = peersRef.current.find(p => p.peerID === socketId)
      if (peerObj && peerObj.peer) {
        peerObj.peer.destroy()
      }
      peersRef.current = peersRef.current.filter(p => p.peerID !== socketId)
      setPeers(users => users.filter(p => p.socketId !== socketId))
    })

    newSocket.on('participants-update', (updatedParticipants) => {
      setParticipants(updatedParticipants)

      // Connect to existing participants when joining
      if (localStreamRef.current && newSocket.id) {
        updatedParticipants.forEach(p => {
          if (p.socketId !== newSocket.id && !peersRef.current.find(peer => peer.peerID === p.socketId)) {
            const peer = createPeer(p.socketId, newSocket.id, localStreamRef.current)
            if (peer) {
              peersRef.current.push({
                peerID: p.socketId,
                peer,
                username: p.username
              })
              setPeers(users => [...users, { peer, username: p.username, socketId: p.socketId }])
            }
          }
        })
      }
    })

    newSocket.on('offer', ({ socketId, offer }) => {
      if (!localStreamRef.current) return
      const peer = addPeer(offer, socketId, localStreamRef.current)
      if (!peer) return
      peersRef.current.push({
        peerID: socketId,
        peer,
        username: 'Unknown'
      })
      setPeers(users => [...users, { peer, username: 'Unknown', socketId }])
    })

    newSocket.on('answer', ({ socketId, answer }) => {
      const peerObj = peersRef.current.find(p => p.peerID === socketId)
      if (peerObj && peerObj.peer) {
        peerObj.peer.signal(answer)
      }
    })

    newSocket.on('ice-candidate', ({ socketId, candidate }) => {
      const peerObj = peersRef.current.find(p => p.peerID === socketId)
      if (peerObj && peerObj.peer) {
        peerObj.peer.signal(candidate)
      }
    })

    newSocket.on('chat-message', ({ message, username, timestamp }) => {
      setMessages(prev => [...prev, { message, username, timestamp }])
    })

    newSocket.on('draw', (data) => {
      drawOnCanvas(data, false)
    })

    newSocket.on('clear-whiteboard', () => {
      clearCanvas(false)
    })
  }

  function createPeer(socketId, initiator, stream) {
    try {
      const peer = new Peer({
        initiator,
        trickle: false,
        stream
      })

      peer.on('signal', signal => {
        socketRef.current.emit('offer', {
          roomId,
          targetSocketId: socketId,
          offer: signal
        })
      })

      peer.on('error', err => {
        console.error('Peer error:', err)
      })

      return peer
    } catch (err) {
      console.error('Failed to create peer:', err)
      return null
    }
  }

  function addPeer(incomingSignal, socketId, stream) {
    try {
      const peer = new Peer({
        initiator: false,
        trickle: false,
        stream
      })

      peer.on('signal', signal => {
        socketRef.current.emit('answer', {
          roomId,
          targetSocketId: socketId,
          answer: signal
        })
      })

      peer.on('icecandidate', candidate => {
        socketRef.current.emit('ice-candidate', {
          roomId,
          targetSocketId: socketId,
          candidate
        })
      })

      peer.on('error', err => {
        console.error('Peer error:', err)
      })

      peer.signal(incomingSignal)
      return peer
    } catch (err) {
      console.error('Failed to add peer:', err)
      return null
    }
  }

  async function fetchFiles() {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/rooms/${roomId}/files`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setFiles(data)
      }
    } catch (error) {
      console.error('Failed to fetch files:', error)
    }
  }

  function toggleMute() {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMuted
      })
      setIsMuted(!isMuted)
    }
  }

  function toggleVideo() {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = isVideoOff
      })
      setIsVideoOff(!isVideoOff)
    }
  }

  async function startScreenShare() {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true
      })
      screenStreamRef.current = screenStream

      screenStream.getVideoTracks()[0].onended = () => {
        stopScreenShare()
      }

      peersRef.current.forEach(({ peer }) => {
        const videoTrack = screenStream.getVideoTracks()[0]
        const sender = peer._pc?.getSenders().find(s => s.track?.kind === 'video')
        if (sender) {
          sender.replaceTrack(videoTrack)
        }
      })

      setIsScreenSharing(true)
    } catch (error) {
      console.error('Screen share error:', error)
    }
  }

  function stopScreenShare() {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop())
    }
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0]
      peersRef.current.forEach(({ peer }) => {
        const sender = peer._pc?.getSenders().find(s => s.track?.kind === 'video')
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack)
        }
      })
    }
    setIsScreenSharing(false)
  }

  function leaveRoom() {
    if (socketRef.current) {
      socketRef.current.emit('leave-room', { roomId })
      socketRef.current.disconnect()
    }
    navigate('/')
  }

  function sendMessage(e) {
    e.preventDefault()
    if (!newMessage.trim()) return

    socketRef.current?.emit('chat-message', {
      roomId,
      message: newMessage,
      username: user.username
    })
    setNewMessage('')
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/rooms/${roomId}/files`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
      if (res.ok) {
        fetchFiles()
      }
    } catch (error) {
      console.error('Upload failed:', error)
    }
  }

  function startDrawing(e) {
    if (!whiteboardCanvasRef.current) return
    const canvas = whiteboardCanvasRef.current
    const rect = canvas.getBoundingClientRect()
    isDrawingRef.current = true
    lastPosRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }

  function draw(e) {
    if (!isDrawingRef.current || !whiteboardCanvasRef.current) return

    const canvas = whiteboardCanvasRef.current
    const ctx = canvas.getContext('2d')
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const data = {
      x0: lastPosRef.current.x,
      y0: lastPosRef.current.y,
      x1: x,
      y1: y,
      color: whiteboardColor,
      width: lineWidth,
      tool: whiteboardTool
    }

    drawOnCanvas(data, true)
    lastPosRef.current = { x, y }
  }

  function stopDrawing() {
    isDrawingRef.current = false
  }

  function drawOnCanvas(data, emit) {
    if (!whiteboardCanvasRef.current) return
    const ctx = whiteboardCanvasRef.current.getContext('2d')

    ctx.beginPath()
    ctx.strokeStyle = data.color
    ctx.lineWidth = data.width
    ctx.lineCap = 'round'

    if (data.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
    } else {
      ctx.globalCompositeOperation = 'source-over'
    }

    ctx.moveTo(data.x0, data.y0)
    ctx.lineTo(data.x1, data.y1)
    ctx.stroke()
    ctx.globalCompositeOperation = 'source-over'

    if (emit && socketRef.current) {
      socketRef.current.emit('draw', { roomId, data })
    }
  }

  function clearWhiteboard() {
    clearCanvas(true)
    socketRef.current?.emit('clear-whiteboard', { roomId })
  }

  function clearCanvas(emit) {
    if (!whiteboardCanvasRef.current) return
    const ctx = whiteboardCanvasRef.current.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, whiteboardCanvasRef.current.width, whiteboardCanvasRef.current.height)
  }

  return (
    <div className="room-container">
      <header className="room-header">
        <h2>Room: {roomId}</h2>
        <div className="room-header-info">
          <span className="participant-count">
            {participants.length} participant{participants.length !== 1 ? 's' : ''}
          </span>
          <button className="btn-leave" onClick={leaveRoom}>
            Leave Room
          </button>
        </div>
      </header>

      {isScreenSharing && (
        <div className="screen-share-notice">
          <span>You are sharing your screen</span>
          <button className="btn btn-secondary" onClick={stopScreenShare}>
            Stop Sharing
          </button>
        </div>
      )}

      <main className="room-main">
        {showWhiteboard ? (
          <div className="whiteboard-container">
            <div className="whiteboard-toolbar">
              <button
                className={`whiteboard-tool ${whiteboardTool === 'pen' ? 'active' : ''}`}
                onClick={() => setWhiteboardTool('pen')}
                title="Pen"
              >
                ✏️
              </button>
              <button
                className={`whiteboard-tool ${whiteboardTool === 'eraser' ? 'active' : ''}`}
                onClick={() => setWhiteboardTool('eraser')}
                title="Eraser"
              >
                🧹
              </button>
              <div className="color-picker">
                {COLORS.map(color => (
                  <div
                    key={color}
                    className={`color-option ${whiteboardColor === color ? 'active' : ''}`}
                    style={{ background: color }}
                    onClick={() => setWhiteboardColor(color)}
                  />
                ))}
              </div>
              <select
                className="line-width-select"
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
              >
                <option value={1}>Thin</option>
                <option value={3}>Normal</option>
                <option value={5}>Thick</option>
                <option value={8}>Extra Thick</option>
              </select>
              <div className="whiteboard-actions">
                <button className="btn btn-secondary" onClick={clearWhiteboard}>
                  Clear
                </button>
                <button className="btn btn-primary" onClick={() => setShowWhiteboard(false)}>
                  Close
                </button>
              </div>
            </div>
            <canvas
              ref={whiteboardCanvasRef}
              className="whiteboard-canvas"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
            />
          </div>
        ) : (
          <div className="video-grid">
            {peers.map(({ peer, username, socketId }, index) => (
              <div key={socketId} className="video-container">
                <Video peer={peer} />
                <div className="video-label">{username}</div>
              </div>
            ))}
          </div>
        )}

        <aside className={`room-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
          <div className="sidebar-tabs">
            <button
              className={`sidebar-tab ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              Chat
            </button>
            <button
              className={`sidebar-tab ${activeTab === 'participants' ? 'active' : ''}`}
              onClick={() => setActiveTab('participants')}
            >
              People
            </button>
            <button
              className={`sidebar-tab ${activeTab === 'files' ? 'active' : ''}`}
              onClick={() => setActiveTab('files')}
            >
              Files
            </button>
          </div>

          <div className="sidebar-content">
            {activeTab === 'chat' && (
              <>
                <div className="chat-messages">
                  {messages.map((msg, i) => (
                    <div key={i} className="chat-message">
                      <div className="message-header">
                        <span className="message-author">{msg.username}</span>
                        <span className="message-time">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="message-text">{msg.message}</div>
                    </div>
                  ))}
                </div>
                <form className="chat-input" onSubmit={sendMessage}>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                  />
                  <button type="submit">Send</button>
                </form>
              </>
            )}

            {activeTab === 'participants' && (
              <div className="participants-list">
                {participants.map((p, i) => (
                  <div key={i} className="participant-item">
                    <div className="participant-avatar">
                      {p.username?.charAt(0).toUpperCase()}
                    </div>
                    <div className="participant-name">{p.username}</div>
                    <div className="participant-status">
                      {p.socketId === socketRef.current?.id ? 'You' : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'files' && (
              <>
                <div
                  className="upload-area"
                  onClick={() => document.getElementById('fileInput').click()}
                >
                  <p>Click to upload file</p>
                  <p style={{ fontSize: '0.8rem', color: '#a0a0a0' }}>Max 10MB</p>
                </div>
                <input
                  id="fileInput"
                  type="file"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
                <div className="files-list">
                  {files.map((file) => (
                    <div key={file._id} className="file-item">
                      <div className="file-icon">📄</div>
                      <div className="file-info">
                        <div className="file-name">{file.originalName}</div>
                        <div className="file-meta">
                          {(file.size / 1024).toFixed(1)} KB • {file.uploadedBy?.username}
                        </div>
                      </div>
                      <a
                        className="file-download"
                        href={`${API_URL}/files/${file._id}/download`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Download
                      </a>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>
      </main>

      <div className="room-controls">
        <button
          className={`control-btn ${isMuted ? 'muted' : ''}`}
          onClick={toggleMute}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? '🔇' : '🎤'}
        </button>
        <button
          className={`control-btn ${isVideoOff ? 'video-off' : ''}`}
          onClick={toggleVideo}
          title={isVideoOff ? 'Turn on video' : 'Turn off video'}
        >
          {isVideoOff ? '📵' : '📹'}
        </button>
        <button
          className={`control-btn ${isScreenSharing ? 'active' : ''}`}
          onClick={isScreenSharing ? stopScreenShare : startScreenShare}
          title="Share screen"
        >
          🖥️
        </button>
        <button
          className={`control-btn ${showWhiteboard ? 'active' : ''}`}
          onClick={() => setShowWhiteboard(!showWhiteboard)}
          title="Whiteboard"
        >
          ✏️
        </button>
        <button
          className="control-btn"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          title="Toggle sidebar"
        >
          💬
        </button>
        <button
          className="control-btn leave"
          onClick={leaveRoom}
          title="Leave room"
        >
          📞
        </button>
      </div>

      {localStreamRef.current && (
        <div className="local-video">
          <video ref={localVideoRef} autoPlay muted playsInline />
        </div>
      )}
    </div>
  )
}

function Video({ peer }) {
  const ref = useRef()

  useEffect(() => {
    peer.on('stream', stream => {
      if (ref.current) {
        ref.current.srcObject = stream
      }
    })
  }, [peer])

  return <video ref={ref} autoPlay playsInline />
}

export default Room