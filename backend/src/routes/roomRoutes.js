const express = require('express')
const router = express.Router()
const multer = require('multer')
const path = require('path')
const { v4: uuidv4 } = require('uuid')
const { protect } = require('../middleware/auth')
const {
  createRoom,
  getRooms,
  getRoom,
  joinRoom,
  leaveRoom,
  deleteRoom,
  updateRoom
} = require('../controllers/roomController')
const { uploadFile, getFiles, downloadFile, deleteFile } = require('../controllers/fileController')

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads')
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`
    cb(null, uniqueName)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }
})

router.route('/')
  .post(protect, createRoom)
  .get(protect, getRooms)

router.route('/:id')
  .get(protect, getRoom)
  .put(protect, updateRoom)
  .delete(protect, deleteRoom)

router.post('/:id/join', protect, joinRoom)
router.post('/:id/leave', protect, leaveRoom)

router.post('/:id/files', protect, upload.single('file'), uploadFile)
router.get('/:id/files', protect, getFiles)

router.get('/files/:fileId/download', protect, downloadFile)
router.delete('/files/:fileId', protect, deleteFile)

module.exports = router