# Vibe — Full-Stack Social Media Platform

A modern, production-ready, full-stack social media platform built for the **CodeAlpha Internship**. Features a visual **Glassmorphism UI** styled with Tailwind CSS, custom dark mode, infinite scrolling feeds, a complete JWT auth pipeline with refresh token rotation, and real-time push notifications using Socket.io.

---

## 🚀 Key Features

### Frontend (Client-Side)
- 💎 **Glassmorphism Design**: Inspired by Instagram, Threads, and X (Twitter). Translucent elements, beautiful gradients, micro-animations, and custom scrollbars.
- 🌓 **Adaptive Dark Mode**: Class-based theme toggle with local storage persistence and automated system preference detection.
- 📱 **Fully Responsive Layout**: 3-column configuration on desktop (Navigation Sidebar | Feed | Suggestions & Trending), collapsing sidebars on tablet, and bottom action bars on mobile.
- ⚡ **Real-Time Push Notifications**: Receives instant notifications when other users like, comment, or start following, featuring a pulsing unread counter badge.
- 🔄 **Infinite Scroll**: Utilizes the high-performance HTML5 Intersection Observer API for seamless post loading without scroll event lags.
- 📸 **Rich Media Previews**: Supports drag-and-drop file inputs, immediate uploads, and custom image file size/type validations.

### Backend (Server-Side)
- 🔐 **Secure Auth Pipeline**: Combines short-lived memory access tokens (15m) with rotating, HTTP-Only refresh cookies (7d) featuring built-in token reuse/replay attack protection.
- 💾 **Robust DB Relations**: Uses separate Follow, Like, Comment, and User MongoDB collections rather than embedded arrays, eliminating document sizing constraints.
- 📈 **Pre-computed Stats**: User and Post statistics (likes, comments, followers) are pre-calculated during write operations to optimize feed read performance.
- 🗂️ **Denormalized Snapshots**: Posts embed an author details snapshot (username, display name, avatar) to avoid complex, high-frequency DB queries.
- 🚧 **Input Sanitization & Limits**: Leverages `express-validator` checks, `express-rate-limit` restrictions, and `helmet` headers.
- 📁 **Multer Uploader**: Encrypts uploaded media filenames with UUID hashes, blocking directory traversal risks.

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, Tailwind CSS v3 (CDN), Vanilla JavaScript, Socket.io client (CDN)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB, Mongoose ODM
- **Real-Time**: Socket.io
- **Uploads**: Multer
- **Security**: JWT (jsonwebtoken), bcrypt (12 salt rounds), Helmet, CORS, Express Rate Limit

---

## 📁 Project Structure

```
CODE ALPHA SOCIAL MEDIA/
├── client/                     # Frontend Assets & Pages
│   ├── css/
│   │   └── styles.css          # Custom glassmorphism, scrollbars, and animations
│   ├── js/
│   │   ├── api.js              # Token refresh queue and auth fetch client
│   │   ├── auth.js             # Login/Register state controller
│   │   ├── darkmode.js         # Theme utility
│   │   ├── feed.js             # Post rendering & infinite feed observer
│   │   ├── post.js             # Create-post modal & post page logic
│   │   ├── comments.js         # Comments pagination & list compiler
│   │   ├── profile.js          # Profiles, stat counters, and follow triggers
│   │   ├── search.js           # Debounced account search & trending cards
│   │   ├── notifications.js    # Unread badge updates and event lists
│   │   ├── socket.js           # Socket.io connection manager
│   │   └── utils.js            # Toasts, skeletons, and formatting helper
│   ├── images/
│   │   └── default-avatar.svg  # Fallback user avatar
│   ├── index.html              # Landing, Login, & Registration
│   ├── home.html               # Main Social Feed
│   ├── profile.html            # User profile detail grids
│   ├── edit-profile.html       # Bio & media settings
│   ├── explore.html            # Trending posts and account search
│   ├── notifications.html      # Notifications history
│   └── post.html               # Single post detail view
│
├── server/                     # Backend Source Code
│   ├── config/
│   │   └── db.js               # MongoDB connector
│   ├── controllers/
│   │   ├── authController.js   # Access/refresh token generation
│   │   ├── userController.js   # Profile details & follows logic
│   │   ├── postController.js   # Cursor feed aggregation & posts CRUD
│   │   ├── commentController.js# Adding and removing comments
│   │   ├── likeController.js   # Idempotent like handling
│   │   └── notificationController.js # Unread listing and marking
│   ├── middleware/
│   │   ├── auth.js             # JWT verification middleware
│   │   ├── upload.js           # Multer media filter and disk storage
│   │   ├── validate.js         # express-validator schemas
│   │   └── errorHandler.js     # Centralized operational error mapping
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   ├── Comment.js
│   │   ├── Like.js
│   │   ├── Follow.js
│   │   └── Notification.js
│   ├── routes/
│   │   └── *Routes.js          # REST endpoints mapping
│   ├── utils/
│   │   ├── AppError.js         # Standardized Error class
│   │   ├── asyncHandler.js     # Promise catch-block wrapper
│   │   └── socketManager.js    # Socket.io emitter manager
│   └── uploads/                # Local uploaded files (Gitignored)
```

---

## ⚙️ Getting Started

### 1. Install MongoDB
Make sure MongoDB is installed on your machine and running on port `27017`.

### 2. Configure Environment Variables
Create a `.env` file at the root:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5000
MONGODB_URI=mongodb://localhost:27017/vibe-social
JWT_ACCESS_SECRET=your_super_secret_access_key
JWT_REFRESH_SECRET=your_super_secret_refresh_key
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Run Development Server
```bash
npm run dev
```

The application will start, connect to MongoDB, and serve the client at `http://localhost:5000`.

---

## 📌 API Reference

### Auth (`/api/auth`)
- `POST /register`: Registers user, returns details + accessToken
- `POST /login`: Validates password, returns details + accessToken (sets HTTP-Only refresh cookie)
- `POST /logout`: Invalidates user's current refresh token, clears cookie
- `POST /refresh`: Rotates credentials and returns a new accessToken
- `GET /me`: Returns current user details from JWT

### Users (`/api/users`)
- `GET /suggested`: Returns recommended users list (not followed yet)
- `GET /search?q=query`: Searches users via text indexes on display name/username
- `GET /:username`: Returns user profile stats and follow state
- `PUT /profile`: Updates bio and display name details
- `PUT /avatar`: Uploads user profile image (FormData `avatar`)
- `PUT /cover`: Uploads user profile cover image (FormData `coverImage`)
- `POST /:id/follow`: Follows a user (idempotent, triggers real-time notification)
- `DELETE /:id/follow`: Unfollows a user
- `GET /:id/followers`: Returns paginated followers list
- `GET /:id/following`: Returns paginated following list

### Posts (`/api/posts`)
- `POST /`: Creates post with text/hashtags/mentions and image (FormData `image`)
- `GET /feed`: Returns paginated feed containing posts from followed users + self
- `GET /trending`: Returns top liked posts created in the last 7 days
- `GET /user/:userId`: Returns paginated posts by a specific user
- `GET /:id`: Returns a single post card details with follow/like states
- `PUT /:id`: Updates caption of own post
- `DELETE /:id`: Cascade deletes post, comments, likes, and decrements user post count

### Comments (`/api/comments`)
- `POST /:postId`: Appends comment to post (triggers real-time notification)
- `GET /:postId`: Returns paginated comments for post
- `DELETE /:commentId`: Deletes own comment

### Likes (`/api/likes`)
- `POST /:postId`: Likes post (idempotent, updates counter, triggers notification)
- `DELETE /:postId`: Unlikes post
- `GET /:postId`: Returns like state for current user + total counts

### Notifications (`/api/notifications`)
- `GET /`: Returns paginated user notification logs (sorted by most recent)
- `PUT /read-all`: Marks all notifications as read
- `GET /unread-count`: Returns unread notifications count for badge update

---

## 🧪 Verification & Testing
1. **Server Compile Verification**: Checks that app loaders, route handlers, DB layers, and Socket configs compile without errors:
   ```bash
   node server/app.js
   ```
2. **API Verification**: Creates and authenticates test users via `curl` payloads:
   ```bash
   curl -X POST http://localhost:5000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"displayName":"Tester","username":"test","email":"test@test.com","password":"Password123!"}'
   ```
3. **UI & Responsive Check**: Verifies browser views, dark mode toggling, infinite scroll observers, and Socket alerts.
