# CommTool - Video Conferencing App

A real-time video conferencing and collaboration tool built with MERN stack.

## Features

- **Video Calling**: Multi-user video calls using WebRTC
- **Screen Sharing**: Share your screen with other participants
- **File Sharing**: Upload and share files within rooms
- **Whiteboard**: Real-time collaborative whiteboard
- **Chat**: Real-time chat in rooms
- **User Authentication**: Secure JWT-based authentication

## Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

## Installation

### Backend

```bash
cd backend
npm install
```

### Frontend

```bash
cd frontend
npm install
```

## Configuration

Create a `.env` file in the backend directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/commtool
JWT_SECRET=your_secret_key_here
CLIENT_URL=http://localhost:5173
```

## Running the App

### Start Backend

```bash
cd backend
npm run dev
```

### Start Frontend

```bash
cd frontend
npm run dev
```

The app will be available at `http://localhost:5173`

## Project Structure

### Backend

```
backend/
├── src/
│   ├── config/         # Database configuration
│   ├── controllers/    # Route controllers
│   ├── middleware/     # Custom middleware
│   ├── models/        # Mongoose models
│   ├── routes/        # API routes
│   ├── socket/       # Socket.io handlers
│   └── utils/        # Utility functions
├── uploads/           # File uploads directory
├── server.js          # Entry point
└── package.json
```

### Frontend

```
frontend/
├── public/            # Static assets
├── src/
│   ├── components/   # React components
│   ├── context/      # React context providers
│   ├── pages/       # Page components
│   ├── services/    # API and socket services
│   ├── utils/       # Utility functions
│   ├── App.jsx      # Main app component
│   ├── main.jsx     # Entry point
│   └── index.css    # Global styles
├── package.json
└── vite.config.js
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Rooms
- `POST /api/rooms` - Create room
- `GET /api/rooms` - Get user's rooms
- `GET /api/rooms/:id` - Get room details
- `POST /api/rooms/:id/join` - Join room
- `POST /api/rooms/:id/leave` - Leave room
- `DELETE /api/rooms/:id` - Delete room

### Files
- `POST /api/rooms/:id/files` - Upload file
- `GET /api/rooms/:id/files` - Get room files
- `GET /api/files/:id/download` - Download file

## Socket Events

- `join-room` - Join a room
- `leave-room` - Leave a room
- `offer` / `answer` - WebRTC signaling
- `ice-candidate` - ICE candidate exchange
- `chat-message` - Chat messages
- `draw` / `clear-whiteboard` - Whiteboard sync

## License

MIT