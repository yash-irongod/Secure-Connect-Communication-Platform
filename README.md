# Lab 4 - Secure Connect and Communication Platform

A Node.js backend with user signup/login, bcrypt password hashing, JWT authentication, protected Notes CRUD, role-based access control, Socket.IO chat and EventEmitter events.

## Requirements

- Node.js 20 or later
- MongoDB running locally or a MongoDB connection string

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI`, `DB_NAME` and a `JWT_SECRET` containing at least 32 characters.
4. Start MongoDB.
5. Start the application:

   ```bash
   npm start
   ```

The API runs at `http://localhost:5000` by default.

## API routes

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | Public | Register a user |
| POST | `/api/auth/login` | Public | Login and receive a JWT |
| GET | `/api/notes` | Authenticated | List the signed-in user's notes |
| POST | `/api/notes` | Authenticated | Create a note |
| GET | `/api/notes/:id` | Owner or admin | Get one note |
| PUT | `/api/notes/:id` | Owner or admin | Update a note |
| DELETE | `/api/notes/:id` | Owner or admin | Delete a note |
| GET | `/api/admin/users` | Admin | List users without password hashes |

Send protected HTTP requests with this header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

### Signup body

```json
{
  "username": "victor",
  "email": "victor@example.com",
  "password": "123456"
}
```

### Login body

```json
{
  "email": "victor@example.com",
  "password": "123456"
}
```

### Create note body

```json
{
  "title": "My First Note",
  "content": "This is my first note of web dev - III"
}
```

## Admin role

Public signup always creates a normal user. To create the admin account, set `ADMIN_USERNAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run:

```bash
npm run create-admin
```

Login with that account to receive an admin JWT. The admin token can access `/api/admin/users` and all notes. Normal users can access only their own notes.

## Real-time chat

Socket.IO runs on the same server. Connect to `http://localhost:5000` with a valid JWT in the Socket.IO authentication object:

```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

socket.on('connect', () => {
  socket.emit('chat:message', {
    room: 'general',
    message: 'Hello team'
  });
});

socket.on('chat:message', (message) => {
  console.log(message);
});
```

The server joins authenticated connections to `general` by default. Use `chat:join` to join another room, and `chat:message` to broadcast a message to that room. The server also logs chat activity through Node.js EventEmitter.

For a browser test, open `postman/chat-test.html` after the server is running, paste a JWT from Login, and connect. Open the same file in a second tab with another user's JWT to exchange messages in real time.

## Postman

Import `postman/Secure_Connect_API.postman_collection.json`. Run Signup first, then Login. The login request stores the returned JWT in the collection variable used by protected requests. The collection includes note CRUD, the no-token check and the admin role check.

To test the Socket.IO section, use the connection example above with the JWT returned by Login.
