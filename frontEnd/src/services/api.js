const API_URL = 'http://localhost:5000/api'

const getToken = () => localStorage.getItem('token')

const handleResponse = async (response) => {
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong')
  }
  return data
}

export const authService = {
  async register(username, email, password) {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    })
    return handleResponse(response)
  },

  async login(email, password) {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    return handleResponse(response)
  },

  async getMe() {
    const response = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  },

  async updateProfile(data) {
    const response = await fetch(`${API_URL}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`
      },
      body: JSON.stringify(data)
    })
    return handleResponse(response)
  }
}

export const roomService = {
  async createRoom(name, description = '') {
    const response = await fetch(`${API_URL}/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`
      },
      body: JSON.stringify({ name, description })
    })
    return handleResponse(response)
  },

  async getRooms(search = '') {
    const url = search
      ? `${API_URL}/rooms?search=${encodeURIComponent(search)}`
      : `${API_URL}/rooms`
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  },

  async getRoom(roomId) {
    const response = await fetch(`${API_URL}/rooms/${roomId}`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  },

  async joinRoom(roomId) {
    const response = await fetch(`${API_URL}/rooms/${roomId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  },

  async leaveRoom(roomId) {
    const response = await fetch(`${API_URL}/rooms/${roomId}/leave`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  },

  async deleteRoom(roomId) {
    const response = await fetch(`${API_URL}/rooms/${roomId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  }
}

export const fileService = {
  async uploadFile(roomId, file) {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch(`${API_URL}/rooms/${roomId}/files`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData
    })
    return handleResponse(response)
  },

  async getFiles(roomId) {
    const response = await fetch(`${API_URL}/rooms/${roomId}/files`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    return handleResponse(response)
  },

  getDownloadUrl(fileId) {
    return `${API_URL}/files/${fileId}/download`
  }
}

export default {
  auth: authService,
  room: roomService,
  file: fileService
}