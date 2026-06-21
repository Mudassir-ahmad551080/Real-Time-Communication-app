const path = require('path')
const fs = require('fs')
const File = require('../models/File')
const Room = require('../models/Room')

const uploadFile = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)

    if (!room) {
      return res.status(404).json({ message: 'Room not found' })
    }

    if (!room.settings.allowFileShare) {
      return res.status(403).json({ message: 'File sharing is disabled in this room' })
    }

    const file = new File({
      roomId: req.params.id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id
    })

    await file.save()
    await file.populate('uploadedBy', 'username')

    res.status(201).json(file)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getFiles = async (req, res) => {
  try {
    const files = await File.find({ roomId: req.params.id })
      .populate('uploadedBy', 'username')
      .sort({ createdAt: -1 })

    res.json(files)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const downloadFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id)

    if (!file) {
      return res.status(404).json({ message: 'File not found' })
    }

    const filePath = path.join(__dirname, '../../uploads', file.filename)

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server' })
    }

    res.download(filePath, file.originalName)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const deleteFile = async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      uploadedBy: req.user._id
    })

    if (!file) {
      return res.status(404).json({
        message: 'File not found or you are not the owner'
      })
    }

    const filePath = path.join(__dirname, '../../uploads', file.filename)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    await file.deleteOne()

    res.json({ message: 'File deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  uploadFile,
  getFiles,
  downloadFile,
  deleteFile
}