const Room = require('../models/Room')
const File = require('../models/File')

const createRoom = async (req, res) => {
  try {
    const { name, description, maxParticipants, settings } = req.body

    const room = await Room.create({
      name,
      description,
      createdBy: req.user._id,
      participants: [req.user._id],
      maxParticipants: maxParticipants || 10,
      settings: settings || {}
    })

    res.status(201).json(room)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getRooms = async (req, res) => {
  try {
    const { search } = req.query
    let query = { isActive: true }

    if (search) {
      query.name = { $regex: search, $options: 'i' }
    }

    const rooms = await Room.find(query)
      .populate('createdBy', 'username email')
      .populate('participants', 'username email')
      .sort({ createdAt: -1 })

    res.json(rooms)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('createdBy', 'username email')
      .populate('participants', 'username email')

    if (!room) {
      return res.status(404).json({ message: 'Room not found' })
    }

    res.json(room)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const joinRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)

    if (!room) {
      return res.status(404).json({ message: 'Room not found' })
    }

    if (room.participants.length >= room.maxParticipants) {
      return res.status(400).json({ message: 'Room is full' })
    }

    await room.addParticipant(req.user._id)

    res.json({
      message: 'Joined room successfully',
      room
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const leaveRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)

    if (!room) {
      return res.status(404).json({ message: 'Room not found' })
    }

    await room.removeParticipant(req.user._id)

    if (room.participants.length === 0) {
      await room.deleteOne()
      return res.json({ message: 'Room deleted as no participants left' })
    }

    res.json({ message: 'Left room successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    })

    if (!room) {
      return res.status(404).json({
        message: 'Room not found or you are not the owner'
      })
    }

    await File.deleteMany({ roomId: req.params.id })
    await room.deleteOne()

    res.json({ message: 'Room deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const updateRoom = async (req, res) => {
  try {
    const { name, description, settings, maxParticipants } = req.body
    const updates = {}

    if (name) updates.name = name
    if (description !== undefined) updates.description = description
    if (settings) updates.settings = settings
    if (maxParticipants) updates.maxParticipants = maxParticipants

    const room = await Room.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      updates,
      { new: true, runValidators: true }
    )

    if (!room) {
      return res.status(404).json({
        message: 'Room not found or you are not the owner'
      })
    }

    res.json(room)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  createRoom,
  getRooms,
  getRoom,
  joinRoom,
  leaveRoom,
  deleteRoom,
  updateRoom
}