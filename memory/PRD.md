# FamilyLink - Private Family Social Media App

## Original Problem Statement
Build a private family social media web app inspired by Facebook/MySpace, designed only for invited family members with secure authentication, profile management, main feed (Family Stream), events calendar with automatic birthdays, photo gallery, and admin moderation.

## Architecture

### Tech Stack
- **Frontend**: React 19 with Tailwind CSS, Shadcn/UI components
- **Backend**: FastAPI (Python) with JWT authentication
- **Database**: MongoDB (Motor async driver)
- **File Storage**: Local file storage with static file serving

### Key Design Decisions
- JWT-based authentication with invite code system
- Pastel theme system with 4 color palettes (Soft Salmon, Sky Blue, Lime Grass, Neutral Grey)
- Dark/Light mode toggle with theme persistence
- In-app notifications (no external email/push service)

## User Personas

1. **Family Member (Standard User)**
   - Can create posts, comments, star posts
   - Can view and RSVP to events
   - Can edit own profile and upload photos
   - Can switch themes and toggle dark mode
   - Can send direct messages to family members
   - Can create and view family memories
   - Can organize photos in albums

2. **Family Admin**
   - All standard user capabilities
   - Can create invite codes
   - Can delete any post/comment/event
   - Can manage family access
   - Can feature memories

## Core Requirements (Static)

### Authentication
- [x] JWT-based secure login
- [x] Invite-only registration
- [x] Session persistence

### Profile Management
- [x] Profile picture upload
- [x] Edit name, bio, birthday, location
- [x] Theme preference saving

### Family Stream (Main Feed)
- [x] Create posts with text
- [x] Upload multiple photos per post
- [x] Optional location/geotag
- [x] Star (like) posts
- [x] Comments on posts
- [x] Chronological display (newest first)

### Calendar & Events
- [x] Monthly calendar view
- [x] Create custom events
- [x] Automatic birthday events from user profiles
- [x] RSVP system (Attending/Maybe/Not Attending)
- [x] Event detail pages

### Theme System
- [x] 4 Pastel themes (Soft Salmon, Sky Blue, Lime Grass, Neutral Grey)
- [x] Dark/Light mode toggle
- [x] Live preview when switching
- [x] Preference persistence

### Admin Features
- [x] Invite code generation
- [x] Moderation (delete posts/comments)

## What's Been Implemented

### Phase 1 (Feb 6, 2026)
- Core authentication and user management
- Family Stream with posts, stars, comments
- Calendar with events and birthdays
- Photo gallery
- Notification system
- Theme system with 4 palettes

### Phase 2 (Feb 6, 2026) - NEW FEATURES
- **Direct Messaging**: Private 1-on-1 messaging between family members
  - `/api/conversations` - Conversation management
  - `/api/conversations/{id}/messages` - Send/receive messages
  - Real-time unread count in navigation
  
- **Family Memories (Scrapbook/Timeline)**
  - Categories: Special Moment, Milestone, Celebration, Travel, Family Tradition
  - Grid and Timeline view modes
  - Heart/like memories
  - Admin can feature special memories
  - Photo support for memories
  
- **Photo Albums**
  - Create albums with cover photos
  - Add/remove photos from albums
  - Album detail view with photo grid
  
- **Birthday Notifications**
  - Automatic check for birthdays
  - In-app notifications on birthday day

### Phase 3 (Feb 6, 2026) - SAFETY & MODERATION
- **Profanity Filter for Minors (Under 13)**
  - Automatically detects users under 13 based on birthday
  - Blocks severe profanity in posts, comments, and messages
  - Filters mild profanity with asterisks for all users
  - Word-boundary matching to avoid false positives
  
- **Admin Panel** (`/admin`)
  - User management dashboard with stats
  - View all users with age, admin status, ban status
  - "Under 13" badge highlighting for minors
  - Make/Remove admin functionality
  - Ban users with reason (prevents login)
  - Unban users
  - Delete users (removes all their content)
  - Search users by name or email

### Backend API Endpoints (Full List)
- `/api/auth/*` - Authentication (register, login, me)
- `/api/users/*` - User management
- `/api/posts/*` - Posts, stars, comments
- `/api/events/*` - Calendar events, RSVP
- `/api/notifications/*` - In-app notifications
- `/api/invite-codes` - Admin invite codes
- `/api/gallery/*` - Photo gallery
- `/api/conversations/*` - Direct messaging
- `/api/memories/*` - Family memories/scrapbook
- `/api/albums/*` - Photo albums
- `/api/birthdays/today` - Birthday checker

### Frontend Pages
- Auth (Login/Register)
- Feed (Family Stream)
- Profile (View/Edit)
- Calendar (Monthly view)
- Event Detail (RSVP)
- Family (Member list)
- Gallery (Photo browsing)
- Notifications (Activity feed)
- Settings (Theme selector)
- **Messages** (Direct messaging) - NEW
- **Memories** (Family scrapbook) - NEW
- **Albums** (Photo organization) - NEW

## Prioritized Backlog

### Completed
- [x] User authentication
- [x] Post creation and feed
- [x] Calendar with events
- [x] Theme system
- [x] Photo gallery
- [x] Notifications
- [x] Admin moderation
- [x] Birthday notifications
- [x] Direct messaging
- [x] Photo albums
- [x] Family Memories scrapbook

### Future Enhancements
- [ ] Video uploads and playback
- [ ] Family tree visualization
- [ ] Recipe/cookbook feature
- [ ] Shared shopping lists
- [ ] Real-time chat (WebSocket)
- [ ] Mobile push notifications
- [ ] Export memories as PDF

## Available Invite Codes
- JOINUS
- TESTCODE
- DEMO123

## Test Credentials
- Email: emma@family.com
- Password: password123
