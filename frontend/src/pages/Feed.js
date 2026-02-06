import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import { 
  Star, 
  MessageCircle, 
  MapPin, 
  Image as ImageIcon, 
  Send, 
  MoreHorizontal,
  Trash2,
  X,
  Plus
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { formatDistanceToNow } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Feed() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState({ content: '', location: '' });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [posting, setPosting] = useState(false);
  const [expandedComments, setExpandedComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API}/posts`);
      setPosts(response.data);
    } catch (error) {
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + selectedFiles.length > 4) {
      toast.error('Maximum 4 photos allowed');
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

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPost.content.trim() && selectedFiles.length === 0) return;

    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('content', newPost.content);
      if (newPost.location) formData.append('location', newPost.location);
      selectedFiles.forEach(file => formData.append('photos', file));

      await axios.post(`${API}/posts`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setNewPost({ content: '', location: '' });
      setSelectedFiles([]);
      previewUrls.forEach(url => URL.revokeObjectURL(url));
      setPreviewUrls([]);
      fetchPosts();
      toast.success('Post shared!');
    } catch (error) {
      toast.error('Failed to create post');
    } finally {
      setPosting(false);
    }
  };

  const handleStar = async (postId) => {
    try {
      const response = await axios.post(`${API}/posts/${postId}/star`);
      setPosts(posts.map(post => 
        post.id === postId 
          ? { ...post, stars: response.data.stars }
          : post
      ));
    } catch (error) {
      toast.error('Failed to star post');
    }
  };

  const handleComment = async (postId) => {
    const content = commentInputs[postId]?.trim();
    if (!content) return;

    try {
      const response = await axios.post(`${API}/posts/${postId}/comments`, { content });
      setPosts(posts.map(post =>
        post.id === postId
          ? { ...post, comments: [...(post.comments || []), response.data] }
          : post
      ));
      setCommentInputs({ ...commentInputs, [postId]: '' });
    } catch (error) {
      toast.error('Failed to add comment');
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await axios.delete(`${API}/posts/${postId}`);
      setPosts(posts.filter(post => post.id !== postId));
      toast.success('Post deleted');
    } catch (error) {
      toast.error('Failed to delete post');
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      await axios.delete(`${API}/posts/${postId}/comments/${commentId}`);
      setPosts(posts.map(post =>
        post.id === postId
          ? { ...post, comments: post.comments.filter(c => c.id !== commentId) }
          : post
      ));
      toast.success('Comment deleted');
    } catch (error) {
      toast.error('Failed to delete comment');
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
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="rounded-3xl animate-pulse">
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-muted" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-muted rounded w-1/3" />
                  <div className="h-3 bg-muted rounded w-1/4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-20 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="feed-container">
      {/* Create Post Card */}
      <Card className="rounded-3xl mb-6 shadow-sm" data-testid="create-post-card">
        <CardContent className="p-6">
          <form onSubmit={handleCreatePost}>
            <div className="flex gap-4">
              <Avatar className="w-12 h-12 border-2 border-primary">
                <AvatarImage src={getImageUrl(user?.profile_picture)} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {getInitials(user?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-4">
                <Textarea
                  placeholder="Share something with your family..."
                  className="resize-none rounded-2xl border-0 bg-secondary/50 min-h-[80px] focus:ring-2 focus:ring-primary/30"
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  data-testid="post-content-input"
                />
                
                {/* Photo Previews */}
                {previewUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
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

                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleFileSelect}
                        data-testid="post-photo-input"
                      />
                      <Button type="button" variant="ghost" size="sm" className="rounded-full" asChild>
                        <span>
                          <ImageIcon className="w-5 h-5 mr-2" />
                          Photo
                        </span>
                      </Button>
                    </label>
                    <div className="relative">
                      <Input
                        placeholder="Add location"
                        className="pl-8 h-9 rounded-full text-sm w-40"
                        value={newPost.location}
                        onChange={(e) => setNewPost({ ...newPost, location: e.target.value })}
                        data-testid="post-location-input"
                      />
                      <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                  <Button 
                    type="submit" 
                    className="rounded-full"
                    disabled={posting || (!newPost.content.trim() && selectedFiles.length === 0)}
                    data-testid="post-submit-btn"
                  >
                    {posting ? 'Posting...' : 'Share'}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Posts Feed */}
      <div className="space-y-6">
        {posts.length === 0 ? (
          <Card className="rounded-3xl text-center py-12">
            <CardContent>
              <p className="text-muted-foreground">No posts yet. Be the first to share!</p>
            </CardContent>
          </Card>
        ) : (
          posts.map((post, index) => (
            <Card 
              key={post.id} 
              className="post-card animate-fade-in"
              style={{ animationDelay: `${index * 0.05}s` }}
              data-testid={`post-${post.id}`}
            >
              <CardHeader className="flex flex-row items-start gap-4 p-6 pb-4">
                <Link to={`/profile/${post.author_id}`}>
                  <Avatar className="w-12 h-12 border-2 border-primary hover:border-accent transition-colors">
                    <AvatarImage src={getImageUrl(post.author_picture)} />
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getInitials(post.author_name)}
                    </AvatarFallback>
                  </Avatar>
                </Link>
                <div className="flex-1 min-w-0">
                  <Link 
                    to={`/profile/${post.author_id}`}
                    className="font-semibold hover:text-accent transition-colors"
                  >
                    {post.author_name}
                  </Link>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{formatTime(post.created_at)}</span>
                    {post.location && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {post.location}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {(post.author_id === user?.id || user?.is_admin) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="rounded-full" data-testid={`post-menu-${post.id}`}>
                        <MoreHorizontal className="w-5 h-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem 
                        onClick={() => handleDeletePost(post.id)}
                        className="text-destructive"
                        data-testid={`delete-post-${post.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Post
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </CardHeader>

              <CardContent className="px-6 pb-4 space-y-4">
                {/* Post Content */}
                <p className="whitespace-pre-wrap">{post.content}</p>

                {/* Photos */}
                {post.photos && post.photos.length > 0 && (
                  <div className={`photo-grid ${
                    post.photos.length === 1 ? 'single' : 
                    post.photos.length === 2 ? 'double' :
                    post.photos.length === 3 ? 'triple' : 'quad'
                  }`}>
                    {post.photos.map((photo, i) => (
                      <div key={i} className="img-zoom aspect-square">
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
                <div className="flex items-center gap-6 pt-2">
                  <button
                    onClick={() => handleStar(post.id)}
                    className={`star-button flex items-center gap-2 text-sm transition-colors ${
                      post.stars?.includes(user?.id) 
                        ? 'text-yellow-500 starred' 
                        : 'text-muted-foreground hover:text-yellow-500'
                    }`}
                    data-testid={`star-${post.id}`}
                  >
                    <Star className={`w-5 h-5 ${post.stars?.includes(user?.id) ? 'fill-current' : ''}`} />
                    <span>{post.stars?.length || 0}</span>
                  </button>
                  <button
                    onClick={() => setExpandedComments({ ...expandedComments, [post.id]: !expandedComments[post.id] })}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-accent transition-colors"
                    data-testid={`comments-toggle-${post.id}`}
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{post.comments?.length || 0}</span>
                  </button>
                </div>

                {/* Comments Section */}
                {expandedComments[post.id] && (
                  <div className="pt-4 border-t border-border space-y-4 animate-fade-in">
                    {/* Comment List */}
                    {post.comments?.map((comment) => (
                      <div key={comment.id} className="flex gap-3" data-testid={`comment-${comment.id}`}>
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={getImageUrl(comment.author_picture)} />
                          <AvatarFallback className="text-xs bg-secondary">
                            {getInitials(comment.author_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 bg-secondary/50 rounded-2xl p-3">
                          <div className="flex items-center justify-between">
                            <Link 
                              to={`/profile/${comment.author_id}`}
                              className="text-sm font-semibold hover:text-accent"
                            >
                              {comment.author_name}
                            </Link>
                            {(comment.author_id === user?.id || user?.is_admin) && (
                              <button
                                onClick={() => handleDeleteComment(post.id, comment.id)}
                                className="text-muted-foreground hover:text-destructive"
                                data-testid={`delete-comment-${comment.id}`}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <p className="text-sm mt-1">{comment.content}</p>
                          <span className="text-xs text-muted-foreground">{formatTime(comment.created_at)}</span>
                        </div>
                      </div>
                    ))}

                    {/* Add Comment */}
                    <div className="flex gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={getImageUrl(user?.profile_picture)} />
                        <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                          {getInitials(user?.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 flex gap-2">
                        <Input
                          placeholder="Write a comment..."
                          className="rounded-full bg-secondary/50 border-0"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                          onKeyPress={(e) => e.key === 'Enter' && handleComment(post.id)}
                          data-testid={`comment-input-${post.id}`}
                        />
                        <Button
                          size="icon"
                          className="rounded-full shrink-0"
                          onClick={() => handleComment(post.id)}
                          disabled={!commentInputs[post.id]?.trim()}
                          data-testid={`comment-submit-${post.id}`}
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
