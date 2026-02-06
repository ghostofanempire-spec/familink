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

2. **Family Admin**
   - All standard user capabilities
   - Can create invite codes
   - Can delete any post/comment/event
   - Can manage family access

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

## What's Been Implemented (Feb 6, 2026)

### Backend API Endpoints
- `/api/auth/register` - User registration with invite code
- `/api/auth/login` - User authentication
- `/api/auth/me` - Get current user
- `/api/users/*` - User management and profile updates
- `/api/posts/*` - CRUD for posts, stars, comments
- `/api/events/*` - Calendar events and RSVP
- `/api/notifications/*` - In-app notifications
- `/api/invite-codes` - Admin invite code management
- `/api/gallery/*` - Photo gallery per user

### Frontend Pages
- Auth (Login/Register with tabs)
- Feed (Family Stream with post creation)
- Profile (View/Edit with photo gallery)
- Calendar (Monthly view with event creation)
- Event Detail (RSVP and attendees)
- Family (Member list)
- Gallery (Photo browsing with lightbox)
- Notifications (Activity feed)
- Settings (Theme selector, dark mode)

### Theme Implementation
- CSS variables for dynamic theming
- 4 pastel palettes with dark mode variants
- Nunito + DM Sans font pairing
- Soft shadows and rounded corners aesthetic

## Prioritized Backlog

### P0 (Critical) - COMPLETED
- [x] User authentication
- [x] Post creation and feed
- [x] Calendar with events

### P1 (Important) - COMPLETED
- [x] Theme system
- [x] Photo gallery
- [x] Notifications

### P2 (Nice to Have) - PARTIAL
- [x] Admin moderation basics
- [ ] Birthday notifications on the day
- [ ] Push notifications

### P3 (Future)
- [ ] Direct messaging between family members
- [ ] Family tree visualization
- [ ] Recipe/memory book features
- [ ] Video uploads

## Available Invite Codes
- JOINUS
- TESTCODE
- DEMO123

## Test Credentials
- Email: emma@family.com
- Password: password123
