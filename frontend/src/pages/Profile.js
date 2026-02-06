import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Camera, 
  Edit2, 
  MapPin, 
  Calendar, 
  Star,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Profile() {
  const { userId } = useParams();
  const { user: currentUser, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [uploading, setUploading] = useState(false);

  const isOwnProfile = currentUser?.id === userId;

  useEffect(() => {
    fetchProfile();
    fetchPosts();
  }, [userId]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API}/users/${userId}`);
      setProfile(response.data);
      setEditData({
        name: response.data.name || '',
        bio: response.data.bio || '',
        birthday: response.data.birthday || '',
        location: response.data.location || ''
      });
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API}/posts?user_id=${userId}`);
      setPosts(response.data);
    } catch (error) {
      console.error('Failed to load posts:', error);
    }
  };

  const handleProfilePictureChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axios.post(`${API}/users/me/profile-picture`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setProfile({ ...profile, profile_picture: response.data.profile_picture });
      updateUser({ profile_picture: response.data.profile_picture });
      toast.success('Profile picture updated!');
    } catch (error) {
      toast.error('Failed to update profile picture');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const response = await axios.put(`${API}/users/me`, editData);
      setProfile(response.data);
      updateUser(response.data);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  };

  const formatTime = (dateString) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return 'recently';
    }
  };

  if (loading) {
    return (
      <div className="feed-container">
        <Card className="rounded-3xl animate-pulse">
          <CardContent className="p-8">
            <div className="flex flex-col items-center">
              <div className="w-32 h-32 rounded-full bg-muted" />
              <div className="h-6 bg-muted rounded w-48 mt-4" />
              <div className="h-4 bg-muted rounded w-64 mt-2" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="feed-container">
        <Card className="rounded-3xl text-center py-12">
          <CardContent>
            <p className="text-muted-foreground">User not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="feed-container">
      {/* Profile Header */}
      <Card className="rounded-3xl mb-6 overflow-hidden" data-testid="profile-card">
        <div className="h-32 bg-gradient-to-r from-primary/30 to-accent/30" />
        <CardContent className="relative px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-16">
            {/* Profile Picture */}
            <div className="relative">
              <Avatar className="w-32 h-32 border-4 border-card shadow-lg">
                <AvatarImage src={getImageUrl(profile.profile_picture)} />
                <AvatarFallback className="text-3xl bg-primary text-primary-foreground">
                  {getInitials(profile.name)}
                </AvatarFallback>
              </Avatar>
              {isOwnProfile && (
                <label className="absolute bottom-0 right-0 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleProfilePictureChange}
                    disabled={uploading}
                    data-testid="profile-picture-input"
                  />
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center hover:bg-accent transition-colors">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                </label>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1 pt-4 sm:pt-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold">{profile.name}</h1>
                {profile.is_admin && (
                  <Badge variant="secondary">Admin</Badge>
                )}
              </div>
              {profile.bio && (
                <p className="text-muted-foreground mt-1">{profile.bio}</p>
              )}
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                {profile.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {profile.location}
                  </span>
                )}
                {profile.birthday && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Birthday: {format(new Date(profile.birthday), 'MMMM d')}
                  </span>
                )}
              </div>
            </div>

            {/* Edit Button */}
            {isOwnProfile && (
              <Dialog open={editing} onOpenChange={setEditing}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="rounded-full" data-testid="edit-profile-btn">
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl">
                  <DialogHeader>
                    <DialogTitle>Edit Profile</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Name</Label>
                      <Input
                        value={editData.name}
                        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                        className="rounded-xl"
                        data-testid="edit-name-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Bio</Label>
                      <Textarea
                        value={editData.bio}
                        onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                        className="rounded-xl resize-none"
                        placeholder="Tell your family about yourself..."
                        data-testid="edit-bio-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Birthday</Label>
                      <Input
                        type="date"
                        value={editData.birthday}
                        onChange={(e) => setEditData({ ...editData, birthday: e.target.value })}
                        className="rounded-xl"
                        data-testid="edit-birthday-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Location</Label>
                      <Input
                        value={editData.location}
                        onChange={(e) => setEditData({ ...editData, location: e.target.value })}
                        className="rounded-xl"
                        placeholder="City, Country"
                        data-testid="edit-location-input"
                      />
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button
                        variant="outline"
                        className="flex-1 rounded-full"
                        onClick={() => setEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="flex-1 rounded-full"
                        onClick={handleSaveProfile}
                        data-testid="save-profile-btn"
                      >
                        Save Changes
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card className="rounded-2xl">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{posts.length}</p>
            <p className="text-sm text-muted-foreground">Posts</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">
              {posts.reduce((acc, post) => acc + (post.stars?.length || 0), 0)}
            </p>
            <p className="text-sm text-muted-foreground">Stars Received</p>
          </CardContent>
        </Card>
      </div>

      {/* Photo Gallery Preview */}
      {posts.some(p => p.photos?.length > 0) && (
        <Card className="rounded-3xl mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              Photos
            </CardTitle>
            <Link to={`/gallery?user=${userId}`}>
              <Button variant="ghost" size="sm" className="rounded-full">
                See All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2">
              {posts
                .flatMap(p => p.photos || [])
                .slice(0, 6)
                .map((photo, i) => (
                  <div key={i} className="aspect-square rounded-xl overflow-hidden img-zoom">
                    <img
                      src={getImageUrl(photo)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Posts */}
      <div className="space-y-6">
        <h2 className="text-lg font-semibold">Posts</h2>
        {posts.length === 0 ? (
          <Card className="rounded-3xl text-center py-8">
            <CardContent>
              <p className="text-muted-foreground">No posts yet</p>
            </CardContent>
          </Card>
        ) : (
          posts.map((post, index) => (
            <Card 
              key={post.id} 
              className="post-card animate-fade-in"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={getImageUrl(post.author_picture)} />
                    <AvatarFallback>{getInitials(post.author_name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">{post.author_name}</p>
                    <p className="text-xs text-muted-foreground">{formatTime(post.created_at)}</p>
                  </div>
                </div>
                <p className="whitespace-pre-wrap mb-4">{post.content}</p>
                {post.photos?.length > 0 && (
                  <div className={`photo-grid mb-4 ${
                    post.photos.length === 1 ? 'single' : 
                    post.photos.length === 2 ? 'double' : 'triple'
                  }`}>
                    {post.photos.map((photo, i) => (
                      <div key={i} className="aspect-square rounded-xl overflow-hidden">
                        <img src={getImageUrl(photo)} alt="" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Star className="w-4 h-4" />
                    {post.stars?.length || 0}
                  </span>
                  <span>{post.comments?.length || 0} comments</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
