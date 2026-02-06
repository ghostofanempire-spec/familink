import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Image as ImageIcon, X, ChevronLeft, ChevronRight, Users } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Gallery() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [photos, setPhotos] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedUser = searchParams.get('user') || 'all';

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchPhotos();
  }, [selectedUser]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      if (selectedUser === 'all') {
        // Fetch all posts with photos
        const response = await axios.get(`${API}/posts`);
        const allPhotos = response.data
          .filter(post => post.photos?.length > 0)
          .flatMap(post => post.photos.map(photo => ({
            url: photo,
            post_id: post.id,
            author_id: post.author_id,
            author_name: post.author_name,
            created_at: post.created_at
          })));
        setPhotos(allPhotos);
      } else {
        const response = await axios.get(`${API}/gallery/${selectedUser}`);
        const userPhotos = response.data.map(p => ({
          ...p,
          author_id: selectedUser,
          author_name: users.find(u => u.id === selectedUser)?.name || 'Unknown'
        }));
        setPhotos(userPhotos);
      }
    } catch (error) {
      toast.error('Failed to load photos');
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  };

  const handleUserChange = (value) => {
    if (value === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ user: value });
    }
  };

  const openLightbox = (index) => {
    setSelectedIndex(index);
    setSelectedPhoto(photos[index]);
  };

  const nextPhoto = () => {
    const newIndex = (selectedIndex + 1) % photos.length;
    setSelectedIndex(newIndex);
    setSelectedPhoto(photos[newIndex]);
  };

  const prevPhoto = () => {
    const newIndex = (selectedIndex - 1 + photos.length) % photos.length;
    setSelectedIndex(newIndex);
    setSelectedPhoto(photos[newIndex]);
  };

  if (loading) {
    return (
      <div className="feed-container">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Photo Gallery</h1>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="aspect-square bg-muted rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="feed-container">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ImageIcon className="w-6 h-6" />
          Photo Gallery
        </h1>
        <Select value={selectedUser} onValueChange={handleUserChange}>
          <SelectTrigger className="w-48 rounded-xl" data-testid="gallery-filter">
            <SelectValue placeholder="Filter by member" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                All Family
              </span>
            </SelectItem>
            {users.map(u => (
              <SelectItem key={u.id} value={u.id}>
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {photos.length === 0 ? (
        <Card className="rounded-3xl text-center py-12">
          <CardContent>
            <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No photos yet</p>
            <Link to="/">
              <Button className="mt-4 rounded-full">
                Share your first photo
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {photos.map((photo, index) => (
            <div
              key={`${photo.url}-${index}`}
              className="aspect-square rounded-2xl overflow-hidden cursor-pointer img-zoom animate-fade-in"
              style={{ animationDelay: `${index * 0.03}s` }}
              onClick={() => openLightbox(index)}
              data-testid={`gallery-photo-${index}`}
            >
              <img
                src={getImageUrl(photo.url)}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
        <DialogContent className="max-w-4xl p-0 bg-black/90 border-0 rounded-3xl overflow-hidden">
          <div className="relative">
            <img
              src={getImageUrl(selectedPhoto?.url)}
              alt=""
              className="w-full max-h-[80vh] object-contain"
            />
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
            >
              <X className="w-6 h-6 text-white" />
            </button>
            {photos.length > 1 && (
              <>
                <button
                  onClick={prevPhoto}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-6 h-6 text-white" />
                </button>
                <button
                  onClick={nextPhoto}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-6 h-6 text-white" />
                </button>
              </>
            )}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/10 px-4 py-2 rounded-full text-white text-sm">
              {selectedIndex + 1} / {photos.length}
            </div>
          </div>
          {selectedPhoto && (
            <div className="p-4 bg-card">
              <Link 
                to={`/profile/${selectedPhoto.author_id}`}
                className="text-sm font-medium hover:text-accent"
              >
                {selectedPhoto.author_name}
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
