import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { 
  BookHeart, 
  Plus, 
  Heart,
  Calendar,
  Star,
  Sparkles,
  Plane,
  Users,
  X,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Trash2
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CATEGORIES = [
  { id: 'moment', name: 'Special Moment', icon: Sparkles, color: 'bg-purple-100 text-purple-600' },
  { id: 'milestone', name: 'Milestone', icon: Star, color: 'bg-yellow-100 text-yellow-600' },
  { id: 'celebration', name: 'Celebration', icon: Heart, color: 'bg-pink-100 text-pink-600' },
  { id: 'travel', name: 'Travel', icon: Plane, color: 'bg-blue-100 text-blue-600' },
  { id: 'tradition', name: 'Family Tradition', icon: Users, color: 'bg-green-100 text-green-600' }
];

export default function Memories() {
  const { memoryId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [memories, setMemories] = useState([]);
  const [timeline, setTimeline] = useState({});
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // grid or timeline
  const [filterCategory, setFilterCategory] = useState('all');
  const [creating, setCreating] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [newMemory, setNewMemory] = useState({
    title: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    category: 'moment'
  });

  useEffect(() => {
    fetchMemories();
    fetchTimeline();
  }, [filterCategory]);

  useEffect(() => {
    if (memoryId) {
      fetchMemoryDetail(memoryId);
    } else {
      setSelectedMemory(null);
    }
  }, [memoryId]);

  const fetchMemories = async () => {
    try {
      const params = filterCategory !== 'all' ? `?category=${filterCategory}` : '';
      const response = await axios.get(`${API}/memories${params}`);
      setMemories(response.data);
    } catch (error) {
      toast.error('Failed to load memories');
    } finally {
      setLoading(false);
    }
  };

  const fetchTimeline = async () => {
    try {
      const response = await axios.get(`${API}/memories/timeline`);
      setTimeline(response.data);
    } catch (error) {
      console.error('Failed to fetch timeline:', error);
    }
  };

  const fetchMemoryDetail = async (id) => {
    try {
      const response = await axios.get(`${API}/memories/${id}`);
      setSelectedMemory(response.data);
    } catch (error) {
      toast.error('Memory not found');
      navigate('/memories');
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + selectedFiles.length > 10) {
      toast.error('Maximum 10 photos allowed');
      return;
    }
    setSelectedFiles(prev => [...prev, ...files]);
    const urls = files.map(file => URL.createObjectURL(file));
    setPreviewUrls(prev => [...prev, ...urls]);
  };

  const removeFile = (index) => {
    URL.revokeObjectURL(previewUrls[index]);
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateMemory = async (e) => {
    e.preventDefault();
    if (!newMemory.title.trim()) return;

    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('title', newMemory.title);
      if (newMemory.description) formData.append('description', newMemory.description);
      formData.append('date', newMemory.date);
      formData.append('category', newMemory.category);
      selectedFiles.forEach(file => formData.append('photos', file));

      await axios.post(`${API}/memories`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setNewMemory({
        title: '',
        description: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        category: 'moment'
      });
      setSelectedFiles([]);
      previewUrls.forEach(url => URL.revokeObjectURL(url));
      setPreviewUrls([]);
      setCreateDialogOpen(false);
      fetchMemories();
      fetchTimeline();
      toast.success('Memory created!');
    } catch (error) {
      toast.error('Failed to create memory');
    } finally {
      setCreating(false);
    }
  };

  const handleHeart = async (memoryId) => {
    try {
      const response = await axios.post(`${API}/memories/${memoryId}/heart`);
      setMemories(memories.map(m =>
        m.id === memoryId ? { ...m, hearts: response.data.hearts } : m
      ));
      if (selectedMemory?.id === memoryId) {
        setSelectedMemory({ ...selectedMemory, hearts: response.data.hearts });
      }
    } catch (error) {
      toast.error('Failed to heart memory');
    }
  };

  const handleFeature = async (memoryId) => {
    try {
      const response = await axios.put(`${API}/memories/${memoryId}/feature`);
      setMemories(memories.map(m =>
        m.id === memoryId ? { ...m, featured: response.data.featured } : m
      ));
      toast.success(response.data.featured ? 'Memory featured!' : 'Memory unfeatured');
    } catch (error) {
      toast.error('Failed to feature memory');
    }
  };

  const handleDelete = async (memoryId) => {
    if (!window.confirm('Are you sure you want to delete this memory?')) return;
    try {
      await axios.delete(`${API}/memories/${memoryId}`);
      setMemories(memories.filter(m => m.id !== memoryId));
      if (selectedMemory?.id === memoryId) {
        navigate('/memories');
      }
      toast.success('Memory deleted');
    } catch (error) {
      toast.error('Failed to delete memory');
    }
  };

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  };

  const getCategoryInfo = (categoryId) => {
    return CATEGORIES.find(c => c.id === categoryId) || CATEGORIES[0];
  };

  const featuredMemories = memories.filter(m => m.featured);
  const years = Object.keys(timeline).sort((a, b) => b - a);

  if (memoryId && selectedMemory) {
    const category = getCategoryInfo(selectedMemory.category);
    return (
      <div className="feed-container">
        <Button
          variant="ghost"
          className="mb-4 rounded-full"
          onClick={() => navigate('/memories')}
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Memories
        </Button>

        <Card className="rounded-3xl overflow-hidden" data-testid="memory-detail">
          {/* Photo Gallery */}
          {selectedMemory.photos?.length > 0 && (
            <div className="relative h-80 bg-black">
              <img
                src={getImageUrl(selectedMemory.photos[0])}
                alt={selectedMemory.title}
                className="w-full h-full object-contain"
              />
              {selectedMemory.photos.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {selectedMemory.photos.map((_, i) => (
                    <div key={i} className="w-2 h-2 rounded-full bg-white/50" />
                  ))}
                </div>
              )}
            </div>
          )}

          <CardContent className="p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <Badge className={`mb-2 ${category.color}`}>
                  <category.icon className="w-3 h-3 mr-1" />
                  {category.name}
                </Badge>
                <h1 className="text-2xl font-bold">{selectedMemory.title}</h1>
                <p className="text-muted-foreground">
                  {format(parseISO(selectedMemory.date), 'MMMM d, yyyy')} • by {selectedMemory.creator_name}
                </p>
              </div>
              {(selectedMemory.created_by === user?.id || user?.is_admin) && (
                <Button
                  variant="destructive"
                  size="icon"
                  className="rounded-full"
                  onClick={() => handleDelete(selectedMemory.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>

            {selectedMemory.description && (
              <p className="text-foreground">{selectedMemory.description}</p>
            )}

            {/* Photo Grid */}
            {selectedMemory.photos?.length > 1 && (
              <div className="grid grid-cols-3 gap-2">
                {selectedMemory.photos.map((photo, i) => (
                  <div key={i} className="aspect-square rounded-xl overflow-hidden">
                    <img
                      src={getImageUrl(photo)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-4 pt-4 border-t border-border">
              <button
                onClick={() => handleHeart(selectedMemory.id)}
                className={`flex items-center gap-2 transition-colors ${
                  selectedMemory.hearts?.includes(user?.id)
                    ? 'text-pink-500'
                    : 'text-muted-foreground hover:text-pink-500'
                }`}
                data-testid="heart-memory"
              >
                <Heart className={`w-6 h-6 ${selectedMemory.hearts?.includes(user?.id) ? 'fill-current' : ''}`} />
                <span>{selectedMemory.hearts?.length || 0}</span>
              </button>
              {user?.is_admin && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => handleFeature(selectedMemory.id)}
                >
                  <Star className={`w-4 h-4 mr-2 ${selectedMemory.featured ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                  {selectedMemory.featured ? 'Featured' : 'Feature'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="feed-container">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookHeart className="w-6 h-6" />
          Family Memories
        </h1>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full" data-testid="create-memory-btn">
              <Plus className="w-4 h-4 mr-2" />
              Add Memory
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create a Family Memory</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateMemory} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input
                  value={newMemory.title}
                  onChange={(e) => setNewMemory({ ...newMemory, title: e.target.value })}
                  placeholder="Summer vacation 2024"
                  className="rounded-xl"
                  required
                  data-testid="memory-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={newMemory.description}
                  onChange={(e) => setNewMemory({ ...newMemory, description: e.target.value })}
                  placeholder="Share the story behind this memory..."
                  className="rounded-xl resize-none"
                  data-testid="memory-description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={newMemory.date}
                    onChange={(e) => setNewMemory({ ...newMemory, date: e.target.value })}
                    className="rounded-xl"
                    required
                    data-testid="memory-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={newMemory.category} onValueChange={(v) => setNewMemory({ ...newMemory, category: v })}>
                    <SelectTrigger className="rounded-xl" data-testid="memory-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          <span className="flex items-center gap-2">
                            <cat.icon className="w-4 h-4" />
                            {cat.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Photos</Label>
                {previewUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {previewUrls.map((url, index) => (
                      <div key={index} className="relative w-20 h-20 rounded-xl overflow-hidden">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="absolute top-1 right-1 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center"
                        >
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="flex items-center justify-center h-24 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                    data-testid="memory-photos"
                  />
                  <div className="text-center">
                    <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Add photos (max 10)</span>
                  </div>
                </label>
              </div>
              <Button
                type="submit"
                className="w-full rounded-full"
                disabled={creating}
                data-testid="submit-memory"
              >
                {creating ? 'Creating...' : 'Create Memory'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Featured Memories */}
      {featuredMemories.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" />
            Featured Memories
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {featuredMemories.slice(0, 2).map((memory) => {
              const category = getCategoryInfo(memory.category);
              return (
                <Link key={memory.id} to={`/memories/${memory.id}`}>
                  <Card className="rounded-3xl overflow-hidden hover:shadow-lg transition-shadow h-full">
                    <div className="relative h-48">
                      {memory.photos?.[0] ? (
                        <img
                          src={getImageUrl(memory.photos[0])}
                          alt={memory.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                          <BookHeart className="w-12 h-12 text-primary/50" />
                        </div>
                      )}
                      <Badge className="absolute top-3 right-3 bg-yellow-500 text-white">
                        <Star className="w-3 h-3 mr-1 fill-current" />
                        Featured
                      </Badge>
                    </div>
                    <CardContent className="p-4">
                      <Badge className={`mb-2 ${category.color}`}>
                        <category.icon className="w-3 h-3 mr-1" />
                        {category.name}
                      </Badge>
                      <h3 className="font-semibold">{memory.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {format(parseISO(memory.date), 'MMMM d, yyyy')}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
        <Button
          variant={filterCategory === 'all' ? 'default' : 'outline'}
          size="sm"
          className="rounded-full shrink-0"
          onClick={() => setFilterCategory('all')}
        >
          All
        </Button>
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.id}
            variant={filterCategory === cat.id ? 'default' : 'outline'}
            size="sm"
            className="rounded-full shrink-0"
            onClick={() => setFilterCategory(cat.id)}
          >
            <cat.icon className="w-4 h-4 mr-1" />
            {cat.name}
          </Button>
        ))}
      </div>

      {/* Timeline View Toggle */}
      <div className="flex items-center gap-2 mb-6">
        <Button
          variant={viewMode === 'grid' ? 'default' : 'outline'}
          size="sm"
          className="rounded-full"
          onClick={() => setViewMode('grid')}
        >
          Grid
        </Button>
        <Button
          variant={viewMode === 'timeline' ? 'default' : 'outline'}
          size="sm"
          className="rounded-full"
          onClick={() => setViewMode('timeline')}
        >
          Timeline
        </Button>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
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
      ) : viewMode === 'grid' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {memories.length === 0 ? (
            <Card className="rounded-3xl col-span-full text-center py-12">
              <CardContent>
                <BookHeart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No memories yet. Start creating!</p>
              </CardContent>
            </Card>
          ) : (
            memories.map((memory, index) => {
              const category = getCategoryInfo(memory.category);
              return (
                <Link key={memory.id} to={`/memories/${memory.id}`}>
                  <Card
                    className="rounded-3xl overflow-hidden hover:shadow-lg transition-shadow animate-fade-in"
                    style={{ animationDelay: `${index * 0.05}s` }}
                    data-testid={`memory-${memory.id}`}
                  >
                    <div className="relative h-48">
                      {memory.photos?.[0] ? (
                        <img
                          src={getImageUrl(memory.photos[0])}
                          alt={memory.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                          <BookHeart className="w-12 h-12 text-primary/50" />
                        </div>
                      )}
                      {memory.photos?.length > 1 && (
                        <Badge className="absolute bottom-2 right-2 bg-black/50 text-white">
                          +{memory.photos.length - 1}
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <Badge className={`mb-2 ${category.color}`}>
                        <category.icon className="w-3 h-3 mr-1" />
                        {category.name}
                      </Badge>
                      <h3 className="font-semibold truncate">{memory.title}</h3>
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-sm text-muted-foreground">
                          {format(parseISO(memory.date), 'MMM d, yyyy')}
                        </p>
                        <span className="flex items-center gap-1 text-sm text-pink-500">
                          <Heart className={`w-4 h-4 ${memory.hearts?.length > 0 ? 'fill-current' : ''}`} />
                          {memory.hearts?.length || 0}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })
          )}
        </div>
      ) : (
        /* Timeline View */
        <div className="space-y-8">
          {years.map((year) => (
            <div key={year}>
              <h2 className="text-2xl font-bold mb-4 sticky top-0 bg-background py-2">{year}</h2>
              <div className="space-y-4 border-l-2 border-primary/30 pl-6 ml-4">
                {timeline[year]?.map((memory) => {
                  const category = getCategoryInfo(memory.category);
                  return (
                    <Link key={memory.id} to={`/memories/${memory.id}`} className="block relative">
                      <div className="absolute -left-8 top-4 w-4 h-4 rounded-full bg-primary" />
                      <Card className="rounded-2xl hover:shadow-md transition-shadow">
                        <CardContent className="p-4 flex gap-4">
                          {memory.photos?.[0] && (
                            <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0">
                              <img
                                src={getImageUrl(memory.photos[0])}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <Badge className={`mb-1 ${category.color}`}>
                              <category.icon className="w-3 h-3 mr-1" />
                              {category.name}
                            </Badge>
                            <h3 className="font-semibold truncate">{memory.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {format(parseISO(memory.date), 'MMMM d')}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
