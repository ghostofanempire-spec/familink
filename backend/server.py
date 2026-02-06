from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'family-link-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 72

# File Upload Settings
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Create the main app
app = FastAPI()

# Mount static files for uploads
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    invite_code: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    birthday: Optional[str] = None
    location: Optional[str] = None
    theme: Optional[str] = None
    dark_mode: Optional[bool] = None

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    bio: Optional[str] = None
    birthday: Optional[str] = None
    location: Optional[str] = None
    profile_picture: Optional[str] = None
    theme: str = "sky_blue"
    dark_mode: bool = False
    is_admin: bool = False
    created_at: str

class PostCreate(BaseModel):
    content: str
    location: Optional[str] = None

class CommentCreate(BaseModel):
    content: str

class EventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    date: str
    time: Optional[str] = None
    location: Optional[str] = None

class EventRSVP(BaseModel):
    status: str  # attending, maybe, not_attending

class InviteCodeCreate(BaseModel):
    code: Optional[str] = None

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register(data: UserCreate):
    # Check invite code
    invite = await db.invite_codes.find_one({"code": data.invite_code, "used": False}, {"_id": 0})
    if not invite:
        raise HTTPException(status_code=400, detail="Invalid or used invite code")
    
    # Check if email exists
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": data.email,
        "password": hash_password(data.password),
        "name": data.name,
        "bio": None,
        "birthday": None,
        "location": None,
        "profile_picture": None,
        "theme": "sky_blue",
        "dark_mode": False,
        "is_admin": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Mark invite code as used
    await db.invite_codes.update_one({"code": data.invite_code}, {"$set": {"used": True, "used_by": user_id}})
    
    token = create_token(user_id)
    # Create response without password and _id
    user_response = {
        "id": user_id,
        "email": data.email,
        "name": data.name,
        "bio": None,
        "birthday": None,
        "location": None,
        "profile_picture": None,
        "theme": "sky_blue",
        "dark_mode": False,
        "is_admin": False,
        "created_at": user_doc["created_at"]
    }
    return {"token": token, "user": user_response}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"])
    user_response = {k: v for k, v in user.items() if k != "password"}
    return {"token": token, "user": user_response}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user = Depends(get_current_user)):
    return {k: v for k, v in user.items() if k != "password"}

# ==================== USER ROUTES ====================

@api_router.put("/users/me")
async def update_profile(data: UserUpdate, user = Depends(get_current_user)):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"id": user["id"]}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password": 0})
    return updated_user

@api_router.post("/users/me/profile-picture")
async def upload_profile_picture(
    file: UploadFile = File(...),
    user = Depends(get_current_user)
):
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type")
    
    # Save file
    file_ext = file.filename.split(".")[-1]
    filename = f"profile_{user['id']}_{uuid.uuid4()}.{file_ext}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Update user profile
    profile_url = f"/uploads/{filename}"
    await db.users.update_one({"id": user["id"]}, {"$set": {"profile_picture": profile_url}})
    
    return {"profile_picture": profile_url}

@api_router.get("/users/{user_id}")
async def get_user(user_id: str, current_user = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@api_router.get("/users")
async def get_all_users(current_user = Depends(get_current_user)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

# ==================== POST ROUTES ====================

@api_router.post("/posts")
async def create_post(
    content: str = Form(...),
    location: Optional[str] = Form(None),
    photos: List[UploadFile] = File(default=[]),
    user = Depends(get_current_user)
):
    post_id = str(uuid.uuid4())
    photo_urls = []
    
    for photo in photos:
        if photo.content_type in ["image/jpeg", "image/png", "image/gif", "image/webp"]:
            file_ext = photo.filename.split(".")[-1]
            filename = f"post_{post_id}_{uuid.uuid4()}.{file_ext}"
            file_path = UPLOAD_DIR / filename
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(photo.file, buffer)
            photo_urls.append(f"/uploads/{filename}")
    
    post = {
        "id": post_id,
        "author_id": user["id"],
        "author_name": user["name"],
        "author_picture": user.get("profile_picture"),
        "content": content,
        "photos": photo_urls,
        "location": location,
        "stars": [],
        "comments": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.posts.insert_one(post)
    
    # Create notifications for all users except author
    all_users = await db.users.find({"id": {"$ne": user["id"]}}, {"_id": 0, "id": 1}).to_list(1000)
    for u in all_users:
        notification = {
            "id": str(uuid.uuid4()),
            "user_id": u["id"],
            "type": "new_post",
            "title": "New Post",
            "message": f"{user['name']} shared a new post",
            "link": f"/post/{post_id}",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
    
    return {k: v for k, v in post.items() if k != "_id"}

@api_router.get("/posts")
async def get_posts(
    skip: int = Query(0),
    limit: int = Query(20),
    user_id: Optional[str] = Query(None),
    current_user = Depends(get_current_user)
):
    query = {}
    if user_id:
        query["author_id"] = user_id
    
    posts = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return posts

@api_router.get("/posts/{post_id}")
async def get_post(post_id: str, current_user = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post

@api_router.post("/posts/{post_id}/star")
async def toggle_star(post_id: str, user = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    stars = post.get("stars", [])
    if user["id"] in stars:
        stars.remove(user["id"])
    else:
        stars.append(user["id"])
    
    await db.posts.update_one({"id": post_id}, {"$set": {"stars": stars}})
    return {"stars": stars, "count": len(stars)}

@api_router.post("/posts/{post_id}/comments")
async def add_comment(post_id: str, data: CommentCreate, user = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    comment = {
        "id": str(uuid.uuid4()),
        "author_id": user["id"],
        "author_name": user["name"],
        "author_picture": user.get("profile_picture"),
        "content": data.content,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.posts.update_one({"id": post_id}, {"$push": {"comments": comment}})
    
    # Notify post author
    if post["author_id"] != user["id"]:
        notification = {
            "id": str(uuid.uuid4()),
            "user_id": post["author_id"],
            "type": "comment",
            "title": "New Comment",
            "message": f"{user['name']} commented on your post",
            "link": f"/post/{post_id}",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
    
    return comment

@api_router.delete("/posts/{post_id}")
async def delete_post(post_id: str, user = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    if post["author_id"] != user["id"] and not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.posts.delete_one({"id": post_id})
    return {"message": "Post deleted"}

@api_router.delete("/posts/{post_id}/comments/{comment_id}")
async def delete_comment(post_id: str, comment_id: str, user = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    comment = next((c for c in post.get("comments", []) if c["id"] == comment_id), None)
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    if comment["author_id"] != user["id"] and not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.posts.update_one({"id": post_id}, {"$pull": {"comments": {"id": comment_id}}})
    return {"message": "Comment deleted"}

# ==================== EVENT ROUTES ====================

@api_router.post("/events")
async def create_event(
    title: str = Form(...),
    description: Optional[str] = Form(None),
    date: str = Form(...),
    time: Optional[str] = Form(None),
    location: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    user = Depends(get_current_user)
):
    event_id = str(uuid.uuid4())
    photo_url = None
    
    if photo and photo.content_type in ["image/jpeg", "image/png", "image/gif", "image/webp"]:
        file_ext = photo.filename.split(".")[-1]
        filename = f"event_{event_id}.{file_ext}"
        file_path = UPLOAD_DIR / filename
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(photo.file, buffer)
        photo_url = f"/uploads/{filename}"
    
    event = {
        "id": event_id,
        "title": title,
        "description": description,
        "date": date,
        "time": time,
        "location": location,
        "photo": photo_url,
        "created_by": user["id"],
        "creator_name": user["name"],
        "attendees": {
            "attending": [user["id"]],
            "maybe": [],
            "not_attending": []
        },
        "is_birthday": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.events.insert_one(event)
    
    # Notify all users
    all_users = await db.users.find({"id": {"$ne": user["id"]}}, {"_id": 0, "id": 1}).to_list(1000)
    for u in all_users:
        notification = {
            "id": str(uuid.uuid4()),
            "user_id": u["id"],
            "type": "new_event",
            "title": "New Event",
            "message": f"{user['name']} created a new event: {title}",
            "link": f"/events/{event_id}",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
    
    return {k: v for k, v in event.items() if k != "_id"}

@api_router.get("/events")
async def get_events(
    month: Optional[int] = Query(None),
    year: Optional[int] = Query(None),
    current_user = Depends(get_current_user)
):
    events = await db.events.find({}, {"_id": 0}).to_list(1000)
    
    # Add birthday events from users
    users = await db.users.find({"birthday": {"$ne": None}}, {"_id": 0}).to_list(1000)
    for user in users:
        if user.get("birthday"):
            birthday_event = {
                "id": f"birthday_{user['id']}",
                "title": f"{user['name']}'s Birthday",
                "description": f"Happy Birthday to {user['name']}!",
                "date": user["birthday"],
                "time": None,
                "location": None,
                "photo": user.get("profile_picture"),
                "created_by": user["id"],
                "creator_name": user["name"],
                "attendees": {"attending": [], "maybe": [], "not_attending": []},
                "is_birthday": True,
                "created_at": user.get("created_at", datetime.now(timezone.utc).isoformat())
            }
            events.append(birthday_event)
    
    # Filter by month/year if provided
    if month and year:
        filtered = []
        for event in events:
            try:
                event_date = datetime.fromisoformat(event["date"].replace("Z", "+00:00"))
                if event_date.month == month and event_date.year == year:
                    filtered.append(event)
                elif event.get("is_birthday"):
                    # For birthdays, check month only (recurring yearly)
                    if event_date.month == month:
                        # Adjust year for display
                        event["date"] = event_date.replace(year=year).isoformat()
                        filtered.append(event)
            except:
                pass
        events = filtered
    
    return sorted(events, key=lambda x: x.get("date", ""))

@api_router.get("/events/{event_id}")
async def get_event(event_id: str, current_user = Depends(get_current_user)):
    # Check if it's a birthday event
    if event_id.startswith("birthday_"):
        user_id = event_id.replace("birthday_", "")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user and user.get("birthday"):
            return {
                "id": event_id,
                "title": f"{user['name']}'s Birthday",
                "description": f"Happy Birthday to {user['name']}!",
                "date": user["birthday"],
                "time": None,
                "location": None,
                "photo": user.get("profile_picture"),
                "created_by": user["id"],
                "creator_name": user["name"],
                "attendees": {"attending": [], "maybe": [], "not_attending": []},
                "is_birthday": True
            }
    
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event

@api_router.post("/events/{event_id}/rsvp")
async def rsvp_event(event_id: str, data: EventRSVP, user = Depends(get_current_user)):
    if event_id.startswith("birthday_"):
        raise HTTPException(status_code=400, detail="Cannot RSVP to birthday events")
    
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    attendees = event.get("attendees", {"attending": [], "maybe": [], "not_attending": []})
    
    # Remove user from all lists
    for key in attendees:
        if user["id"] in attendees[key]:
            attendees[key].remove(user["id"])
    
    # Add to appropriate list
    if data.status in attendees:
        attendees[data.status].append(user["id"])
    
    await db.events.update_one({"id": event_id}, {"$set": {"attendees": attendees}})
    return {"attendees": attendees}

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, user = Depends(get_current_user)):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event["created_by"] != user["id"] and not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.events.delete_one({"id": event_id})
    return {"message": "Event deleted"}

# ==================== NOTIFICATION ROUTES ====================

@api_router.get("/notifications")
async def get_notifications(user = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, user = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": user["id"]},
        {"$set": {"read": True}}
    )
    return {"message": "Marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(user = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": user["id"]},
        {"$set": {"read": True}}
    )
    return {"message": "All marked as read"}

@api_router.get("/notifications/unread-count")
async def get_unread_count(user = Depends(get_current_user)):
    count = await db.notifications.count_documents({"user_id": user["id"], "read": False})
    return {"count": count}

# ==================== INVITE CODE ROUTES ====================

@api_router.post("/invite-codes")
async def create_invite_code(data: InviteCodeCreate, user = Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Only admins can create invite codes")
    
    code = data.code or str(uuid.uuid4())[:8].upper()
    invite = {
        "id": str(uuid.uuid4()),
        "code": code,
        "created_by": user["id"],
        "used": False,
        "used_by": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.invite_codes.insert_one(invite)
    return {k: v for k, v in invite.items() if k != "_id"}

@api_router.get("/invite-codes")
async def get_invite_codes(user = Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Only admins can view invite codes")
    
    codes = await db.invite_codes.find({}, {"_id": 0}).to_list(1000)
    return codes

# ==================== ADMIN ROUTES ====================

@api_router.post("/admin/make-admin/{user_id}")
async def make_admin(user_id: str, user = Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Only admins can make other admins")
    
    await db.users.update_one({"id": user_id}, {"$set": {"is_admin": True}})
    return {"message": "User is now an admin"}

# ==================== PHOTO GALLERY ====================

@api_router.get("/gallery/{user_id}")
async def get_user_gallery(user_id: str, current_user = Depends(get_current_user)):
    posts = await db.posts.find(
        {"author_id": user_id, "photos": {"$ne": []}},
        {"_id": 0, "id": 1, "photos": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(100)
    
    photos = []
    for post in posts:
        for photo in post.get("photos", []):
            photos.append({
                "url": photo,
                "post_id": post["id"],
                "created_at": post["created_at"]
            })
    
    return photos

# ==================== SETUP/INIT ====================

@api_router.post("/setup/init")
async def initialize_app():
    # Create default admin invite code if none exists
    existing = await db.invite_codes.find_one({"code": "FAMILY2024"})
    if not existing:
        invite = {
            "id": str(uuid.uuid4()),
            "code": "FAMILY2024",
            "created_by": "system",
            "used": False,
            "used_by": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.invite_codes.insert_one(invite)
    
    return {"message": "Initialized", "default_invite_code": "FAMILY2024"}

@api_router.get("/")
async def root():
    return {"message": "FamilyLink API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
