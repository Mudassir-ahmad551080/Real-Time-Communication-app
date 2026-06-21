# Real-Time Communication App - Specification

## Project Overview
- **Project Name**: CommTool - Video Conferencing & Collaboration
- **Type**: Full-stack MERN Web Application
- **Core Functionality**: Real-time video conferencing with collaborative features including screen sharing, file sharing, whiteboard, and secure authentication
- **Target Users**: Teams, remote workers, educators needing real-time communication and collaboration

## Technology Stack

### Backend
- **Runtime**: Node.js with Express
- **Database**: MongoDB with Mongoose ODM
- **Real-time**: Socket.io for WebSocket connections
- **Authentication**: JWT with bcrypt for password hashing
- **File Storage**: Local storage with multer

### Frontend
- **Framework**: React with Vite
- **Styling**: Custom CSS with CSS variables
- **Real-time**: Socket.io-client
- **WebRTC**: Simple-peer for peer-to-peer connections
- **State Management**: React Context API

## UI/UX Specification

### Color Palette
- **Primary**: #1a1a2e (Deep navy)
- **Secondary**: #16213e (Dark blue)
- **Accent**: #0f3460 (Medium blue)
- **Highlight**: #e94560 (Coral red)
- **Success**: #00d9a5 (Teal green)
- **Warning**: #ffc107 (Amber)
- **Text Primary**: #ffffff
- **Text Secondary**: #a0a0a0
- **Background**: #0d0d1a
- **Card Background**: #1a1a2e

### Typography
- **Font Family**: 'Inter', 'Segoe UI', sans-serif
- **Headings**: 700 weight
- **Body**: 400 weight
- **Sizes**: H1: 2.5rem, H2: 2rem, H3: 1.5rem, Body: 1rem

### Layout Structure
- **Header**: Fixed top, 60px height, logo + nav + user menu
- **Sidebar**: Collapsible, 280px width, navigation + room list
- **Main Content**: Fluid, fills remaining space
- **Footer**: None (full-screen app)

### Responsive Breakpoints
- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

## Functionality Specification

### 1. User Authentication
- Registration with email, username, password
- Login with JWT token
- Password hashing with bcrypt (12 rounds)
- Token stored in localStorage
- Protected routes
- Logout functionality

### 2. Video Calling (Multi-user)
- Create/join video rooms
- WebRTC peer-to-peer connections via Simple-peer
- Socket.io for signaling server
- Multiple participants supported
- Audio/video toggle controls
- Grid layout for multiple participants (max 9 visible)
- Speaker highlight indicator

### 3. Screen Sharing
- Share entire screen or application window
- Stop sharing button
- View shared screens in grid
- Automatic layout adjustment

### 4. File Sharing
- Upload files in room
- Supported: images, PDFs, documents
- File list in room
- Download shared files
- Max file size: 10MB

### 5. Whiteboard
- Real-time collaborative drawing
- Tools: Pen, Eraser, Clear
- Color picker (preset colors)
- Line width selector
- Sync via Socket.io
- Download whiteboard as image

### 6. Data Encryption
- Passwords encrypted with bcrypt
- JWT tokens for session
- HTTPS in production (development uses HTTP)
- Secure WebSocket connections

## Page Structure

### Pages
1. **Login** - Email/password login form
2. **Register** - Registration form
3. **Dashboard** - Room list, create room, join room
4. **Room** - Video conference with all features
5. **404** - Not found page

### Room Layout
- Header: Room name, participant count, leave button
- Main: Video grid (flexible)
- Sidebar (toggle): Chat, Participants, Files, Whiteboard
- Controls: Mute, Video, Screen Share, Whiteboard, Settings

## API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me

### Rooms
- POST /api/rooms (create)
- GET /api/rooms (list user's rooms)
- GET /api/rooms/:id
- DELETE /api/rooms/:id

### Files
- POST /api/rooms/:id/files (upload)
- GET /api/rooms/:id/files (list)
- GET /api/files/:id/download (download)

## Socket Events

### Room
- join-room
- leave-room
- user-joined
- user-left

### WebRTC Signaling
- offer
- answer
- ice-candidate

### Whiteboard
- draw
- clear

### Chat
- message
- typing

## Acceptance Criteria

1. ✅ User can register and login
2. ✅ User can create and join rooms
3. ✅ Multiple users can join same room
4. ✅ Video/audio streams work between participants
5. ✅ Screen sharing works
6. ✅ Files can be uploaded and downloaded
7. ✅ Whiteboard syncs in real-time
8. ✅ Chat messages appear in real-time
9. ✅ UI is responsive and works on all screen sizes
10. ✅ No console errors in normal operation