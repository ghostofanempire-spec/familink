import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { 
  FolderHeart, 
  Plus, 
  Image as ImageIcon,
  Trash2,
  ChevronLeft,
  X,
  Upload
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Albums() {
  const { albumId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [albums, setAlbums] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [newAlbum, setNewAlbum] = useState({ name: '', description: '' });

  useEffect(() => {
    fetchAlbums();
  }, []);

  useEffect(() => {
    if (albumId) {
      fetchAlbumDetail(albumId);
    } else {
      setSelectedAlbum(null);
    }
  }, [albumId]);

  const fetchAlbums = async () => {
    try {
      const response = await axios.get(`${API}/albums`);
      setAlbums(response.data);
    } catch (error) {
      toast.error('Failed to load albums');
    } finally {
      setLoading(false);
    }
  };

  const fetchAlbumDetail = async (id) => {
    try {
      const response = await axios.get(`${API}/albums/${id}`);
      setSelectedAlbum(response.data);
    } catch (error) {
      toast.error('Album not found');
      navigate('/albums');
    }
  };

  const handleCoverSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleUploadSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + uploadFiles.length > 20) {
      toast.error('Maximum 20 photos at a time');
      return;
    }
    setUploadFiles(prev => [...prev, ...files]);
    const urls = files.map(file => URL.createObjectURL(file));
    setUploadPreviews(prev => [...prev, ...urls]);
  };

  const removeUploadFile = (index) => {
    URL.revokeObjectURL(uploadPreviews[index]);
    setUploadFiles(prev => prev.filter((_, i) => i !== index));
    setUploadPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!newAlbum.name.trim()) return;

    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('name', newAlbum.name);
      if (newAlbum.description) formData.append('description', newAlbum.description);
      if (coverFile) formData.append('cover_photo', coverFile);

      const response = await axios.post(`${API}/albums`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setNewAlbum({ name: '', description: '' });
      setCoverFile(null);
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      setCoverPreview(null);
      setCreateDialogOpen(false);
      fetchAlbums();
      toast.success('Album created!');
      navigate(`/albums/${response.data.id}`);
    } catch (error) {
      toast.error('Failed to create album');
    } finally {
      setCreating(false);
    }
  };

  const handleUploadPhotos = async () => {
    if (uploadFiles.length === 0 || !albumId) return;

    setUploading(true);
    try {
      const formData = new FormData();
      uploadFiles.forEach(file => formData.append('photos', file));

      await axios.post(`${API}/albums/${albumId}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setUploadFiles([]);
      uploadPreviews.forEach(url => URL.revokeObjectURL(url));
      setUploadPreviews([]);
      setUploadDialogOpen(false);
      fetchAlbumDetail(albumId);
      toast.success('Photos uploaded!');
    } catch (error) {
      toast.error('Failed to upload photos');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAlbum = async () => {
    if (!window.confirm('Are you sure you want to delete this album?')) return;
    try {
      await axios.delete(`${API}/albums/${albumId}`);
      toast.success('Album deleted');
      navigate('/albums');
      fetchAlbums();
    } catch (error) {
      toast.error('Failed to delete album');
    }
  };

  const handleRemovePhoto = async (photoId) => {
    try {
      await axios.delete(`${API}/albums/${albumId}/photos/${photoId}`);
      fetchAlbumDetail(albumId);
      toast.success('Photo removed');
    } catch (error) {
      toast.error('Failed to remove photo');
    }
  };

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  };

  // Album Detail View
  if (albumId && selectedAlbum) {
    const isOwner = selectedAlbum.created_by === user?.id || user?.is_admin;
    return (
      <div className="feed-container">
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            className="rounded-full"
            onClick={() => navigate('/albums')}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back to Albums
          </Button>
          {isOwner && (
            <div className="flex gap-2">
              <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="rounded-full" data-testid="upload-photos-btn">
                    <Upload className="w-4 h-4 mr-2" />
                    Add Photos
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl">
                  <DialogHeader>
                    <DialogTitle>Add Photos to Album</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    {uploadPreviews.length > 0 && (
                      <div className="grid grid-cols-4 gap-2">
                        {uploadPreviews.map((url, index) => (
                          <div key={index} className="relative aspect-square rounded-xl overflow-hidden">
                            <img src={url} alt="" className="w-full h-full object-cover" />
                            <button
                              onClick={() => removeUploadFile(index)}
                              className="absolute top-1 right-1 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center"
                            >
                              <X className="w-4 h-4 text-white" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="flex items-center justify-center h-32 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleUploadSelect}
                      />
                      <div className="text-center">
                        <ImageIcon className="w-10 h-10 mx-auto text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Select photos (max 20)</span>
                      </div>
                    </label>
                    <Button
                      className="w-full rounded-full"
                      onClick={handleUploadPhotos}
                      disabled={uploading || uploadFiles.length === 0}
                    >
                      {uploading ? 'Uploading...' : `Upload ${uploadFiles.length} Photos`}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Button
                variant="destructive"
                size="icon"
                className="rounded-full"
                onClick={handleDeleteAlbum}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        <Card className="rounded-3xl mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              {selectedAlbum.cover_photo && (
                <div className="w-32 h-32 rounded-2xl overflow-hidden shrink-0">
                  <img
                    src={getImageUrl(selectedAlbum.cover_photo)}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold">{selectedAlbum.name}</h1>
                {selectedAlbum.description && (
                  <p className="text-muted-foreground mt-1">{selectedAlbum.description}</p>
                )}
                <p className="text-sm text-muted-foreground mt-2">
                  {selectedAlbum.photos?.length || 0} photos • Created by {selectedAlbum.creator_name}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Photo Grid */}
        {selectedAlbum.photos?.length === 0 ? (
          <Card className="rounded-3xl text-center py-12">
            <CardContent>
              <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No photos in this album yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {selectedAlbum.photos?.map((photo, index) => (
              <div
                key={photo.id || index}
                className="relative aspect-square rounded-2xl overflow-hidden group"
              >
                <img
                  src={getImageUrl(photo.url)}
                  alt=""
                  className="w-full h-full object-cover"
                />
                {isOwner && (
                  <button
                    onClick={() => handleRemovePhoto(photo.id)}
                    className="absolute top-2 right-2 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Albums List View
  return (
    <div className="feed-container">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FolderHeart className="w-6 h-6" />
          Photo Albums
        </h1>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full" data-testid="create-album-btn">
              <Plus className="w-4 h-4 mr-2" />
              New Album
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle>Create Album</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateAlbum} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Album Name *</Label>
                <Input
                  value={newAlbum.name}
                  onChange={(e) => setNewAlbum({ ...newAlbum, name: e.target.value })}
                  placeholder="Summer Vacation 2024"
                  className="rounded-xl"
                  required
                  data-testid="album-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={newAlbum.description}
                  onChange={(e) => setNewAlbum({ ...newAlbum, description: e.target.value })}
                  placeholder="What's this album about?"
                  className="rounded-xl resize-none"
                  data-testid="album-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Cover Photo</Label>
                {coverPreview ? (
                  <div className="relative w-full h-32 rounded-xl overflow-hidden">
                    <img src={coverPreview} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setCoverFile(null);
                        URL.revokeObjectURL(coverPreview);
                        setCoverPreview(null);
                      }}
                      className="absolute top-2 right-2 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center h-24 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCoverSelect}
                    />
                    <div className="text-center">
                      <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Add cover photo</span>
                    </div>
                  </label>
                )}
              </div>
              <Button
                type="submit"
                className="w-full rounded-full"
                disabled={creating}
                data-testid="submit-album"
              >
                {creating ? 'Creating...' : 'Create Album'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="rounded-3xl animate-pulse">
              <div className="h-48 bg-muted" />
              <CardContent className="p-4 space-y-2">
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-3 bg-muted rounded w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : albums.length === 0 ? (
        <Card className="rounded-3xl text-center py-12">
          <CardContent>
            <FolderHeart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No albums yet. Create one to organize your photos!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {albums.map((album, index) => (
            <Link key={album.id} to={`/albums/${album.id}`}>
              <Card
                className="rounded-3xl overflow-hidden hover:shadow-lg transition-shadow animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
                data-testid={`album-${album.id}`}
              >
                <div className="relative h-48">
                  {album.cover_photo ? (
                    <img
                      src={getImageUrl(album.cover_photo)}
                      alt={album.name}
                      className="w-full h-full object-cover"
                    />
                  ) : album.photos?.[0]?.url ? (
                    <img
                      src={getImageUrl(album.photos[0].url)}
                      alt={album.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                      <FolderHeart className="w-12 h-12 text-primary/50" />
                    </div>
                  )}
                  {album.photos?.length > 0 && (
                    <div className="absolute bottom-2 right-2 bg-black/50 text-white px-2 py-1 rounded-full text-sm">
                      {album.photos.length} photos
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold truncate">{album.name}</h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {album.description || `By ${album.creator_name}`}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
