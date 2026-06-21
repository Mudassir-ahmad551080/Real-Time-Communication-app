import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const API_URL = 'http://localhost:5000/api'

function Dashboard() {
  const [rooms, setRooms] = useState([])
  const [roomName, setRoomName] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    fetchRooms()
  }, [])

  async function fetchRooms() {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setRooms(data)
      }
    } catch (error) {
      console.error('Failed to fetch rooms:', error)
    } finally {
      setLoading(false)
    }
  }

  async function createRoom(e) {
    e.preventDefault()
    if (!roomName.trim()) return

    setCreating(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: roomName })
      })
      if (res.ok) {
        const room = await res.json()
        setRoomName('')
        fetchRooms()
        navigate(`/room/${room._id}`)
      }
    } catch (error) {
      console.error('Failed to create room:', error)
    } finally {
      setCreating(false)
    }
  }

  async function joinRoom(roomId) {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/rooms/${roomId}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        navigate(`/room/${roomId}`)
      }
    } catch (error) {
      console.error('Failed to join room:', error)
    }
  }

  async function deleteRoom(roomId) {
    if (!confirm('Are you sure you want to delete this room?')) return

    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        fetchRooms()
      }
    } catch (error) {
      console.error('Failed to delete room:', error)
    }
  }

  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>CommTool</h1>
        <div className="user-menu">
          <span>Welcome, {user?.username}</span>
          <button className="btn-logout" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="create-room-section">
          <h2>Create New Room</h2>
          <form className="create-room-form" onSubmit={createRoom}>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Enter room name"
            />
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create Room'}
            </button>
          </form>
        </section>

        <section className="rooms-section">
          <h2>Your Rooms</h2>
          {loading ? (
            <div className="empty-state">
              <div className="spinner"></div>
            </div>
          ) : rooms.length > 0 ? (
            <div className="rooms-grid">
              {rooms.map((room) => (
                <div key={room._id} className="room-card">
                  <h3>{room.name}</h3>
                  <p>Created {formatDate(room.createdAt)}</p>
                  <div className="room-card-actions">
                    <button
                      className="join-btn"
                      onClick={() => joinRoom(room._id)}
                    >
                      Join
                    </button>
                    {room.createdBy?._id === user?.id && (
                      <button
                        className="delete-btn"
                        onClick={() => deleteRoom(room._id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No rooms yet</h3>
              <p>Create your first room to start collaborating!</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default Dashboard