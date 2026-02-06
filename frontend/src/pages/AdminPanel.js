import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Shield, 
  UserX, 
  UserCheck, 
  Trash2, 
  Ban,
  ShieldOff,
  ShieldCheck,
  Search,
  AlertTriangle,
  Calendar
} from 'lucide-react';
import { format } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [banReason, setBanReason] = useState('Violation of community guidelines');
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (!user?.is_admin) {
      navigate('/');
      return;
    }
    fetchUsers();
  }, [user]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleMakeAdmin = async (userId) => {
    try {
      await axios.post(`${API}/admin/make-admin/${userId}`);
      setUsers(users.map(u => u.id === userId ? { ...u, is_admin: true } : u));
      toast.success('User is now an admin');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to make admin');
    }
  };

  const handleRemoveAdmin = async (userId) => {
    try {
      await axios.post(`${API}/admin/remove-admin/${userId}`);
      setUsers(users.map(u => u.id === userId ? { ...u, is_admin: false } : u));
      toast.success('Admin status removed');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove admin');
    }
  };

  const handleBanUser = async () => {
    if (!selectedUser) return;
    try {
      const formData = new FormData();
      formData.append('reason', banReason);
      await axios.post(`${API}/admin/ban-user/${selectedUser.id}`, formData);
      setUsers(users.map(u => u.id === selectedUser.id ? { ...u, is_banned: true, ban_reason: banReason } : u));
      setBanDialogOpen(false);
      setSelectedUser(null);
      setBanReason('Violation of community guidelines');
      toast.success(`${selectedUser.name} has been banned`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to ban user');
    }
  };

  const handleUnbanUser = async (userId) => {
    try {
      await axios.post(`${API}/admin/unban-user/${userId}`);
      setUsers(users.map(u => u.id === userId ? { ...u, is_banned: false, ban_reason: null } : u));
      toast.success('User has been unbanned');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to unban user');
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      await axios.delete(`${API}/admin/delete-user/${selectedUser.id}`);
      setUsers(users.filter(u => u.id !== selectedUser.id));
      setDeleteDialogOpen(false);
      setSelectedUser(null);
      toast.success(`${selectedUser.name} has been removed`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete user');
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

  const calculateAge = (birthday) => {
    if (!birthday) return null;
    try {
      const birth = new Date(birthday);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      if (today.getMonth() < birth.getMonth() || 
          (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) {
        age--;
      }
      return age;
    } catch {
      return null;
    }
  };

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!user?.is_admin) {
    return null;
  }

  return (
    <div className="feed-container">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6" />
          Admin Panel
        </h1>
        <Badge variant="outline" className="text-sm">
          {users.length} members
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="rounded-2xl">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{users.length}</p>
            <p className="text-sm text-muted-foreground">Total Users</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{users.filter(u => u.is_admin).length}</p>
            <p className="text-sm text-muted-foreground">Admins</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{users.filter(u => u.is_banned).length}</p>
            <p className="text-sm text-muted-foreground">Banned</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-500">
              {users.filter(u => {
                const age = calculateAge(u.birthday);
                return age !== null && age < 13;
              }).length}
            </p>
            <p className="text-sm text-muted-foreground">Under 13</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search users by name or email..."
          className="pl-10 rounded-xl"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="search-users"
        />
      </div>

      {/* User List */}
      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle>Family Members</CardTitle>
          <CardDescription>Manage user accounts, permissions, and moderation</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 animate-pulse">
                  <div className="w-12 h-12 rounded-full bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-1/3" />
                    <div className="h-3 bg-muted rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredUsers.map((member) => {
                const age = calculateAge(member.birthday);
                const isMinor = age !== null && age < 13;
                const isSelf = member.id === user.id;
                
                return (
                  <div
                    key={member.id}
                    className={`flex items-center gap-4 p-4 ${member.is_banned ? 'opacity-60 bg-red-50 dark:bg-red-950/20' : ''}`}
                    data-testid={`user-row-${member.id}`}
                  >
                    <Avatar className="w-12 h-12 border-2 border-primary">
                      <AvatarImage src={getImageUrl(member.profile_picture)} />
                      <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold truncate">{member.name}</p>
                        {isSelf && <Badge variant="secondary">You</Badge>}
                        {member.is_admin && (
                          <Badge variant="outline" className="text-blue-600 border-blue-600">
                            <Shield className="w-3 h-3 mr-1" />
                            Admin
                          </Badge>
                        )}
                        {member.is_banned && (
                          <Badge variant="destructive">
                            <Ban className="w-3 h-3 mr-1" />
                            Banned
                          </Badge>
                        )}
                        {isMinor && (
                          <Badge variant="outline" className="text-amber-600 border-amber-600">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Under 13
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{member.email}</p>
                      {age !== null && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Calendar className="w-3 h-3" />
                          Age: {age} years old
                        </p>
                      )}
                      {member.ban_reason && (
                        <p className="text-xs text-destructive mt-1">
                          Ban reason: {member.ban_reason}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 shrink-0">
                      {!isSelf && !member.is_banned && (
                        <>
                          {member.is_admin ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-full"
                              onClick={() => handleRemoveAdmin(member.id)}
                              data-testid={`remove-admin-${member.id}`}
                            >
                              <ShieldOff className="w-4 h-4 mr-1" />
                              Remove Admin
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-full"
                              onClick={() => handleMakeAdmin(member.id)}
                              data-testid={`make-admin-${member.id}`}
                            >
                              <ShieldCheck className="w-4 h-4 mr-1" />
                              Make Admin
                            </Button>
                          )}
                        </>
                      )}
                      
                      {!isSelf && !member.is_admin && (
                        <>
                          {member.is_banned ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-full text-green-600 border-green-600 hover:bg-green-50"
                              onClick={() => handleUnbanUser(member.id)}
                              data-testid={`unban-${member.id}`}
                            >
                              <UserCheck className="w-4 h-4 mr-1" />
                              Unban
                            </Button>
                          ) : (
                            <Dialog open={banDialogOpen && selectedUser?.id === member.id} onOpenChange={(open) => {
                              setBanDialogOpen(open);
                              if (open) setSelectedUser(member);
                            }}>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full text-amber-600 border-amber-600 hover:bg-amber-50"
                                  data-testid={`ban-${member.id}`}
                                >
                                  <Ban className="w-4 h-4 mr-1" />
                                  Ban
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="rounded-3xl">
                                <DialogHeader>
                                  <DialogTitle>Ban User</DialogTitle>
                                  <DialogDescription>
                                    Are you sure you want to ban {selectedUser?.name}? They will not be able to log in.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="space-y-2">
                                    <Label>Reason for ban</Label>
                                    <Input
                                      value={banReason}
                                      onChange={(e) => setBanReason(e.target.value)}
                                      placeholder="Enter reason..."
                                      className="rounded-xl"
                                      data-testid="ban-reason-input"
                                    />
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button variant="outline" onClick={() => setBanDialogOpen(false)} className="rounded-full">
                                    Cancel
                                  </Button>
                                  <Button variant="destructive" onClick={handleBanUser} className="rounded-full" data-testid="confirm-ban">
                                    <Ban className="w-4 h-4 mr-2" />
                                    Ban User
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}
                          
                          <Dialog open={deleteDialogOpen && selectedUser?.id === member.id} onOpenChange={(open) => {
                            setDeleteDialogOpen(open);
                            if (open) setSelectedUser(member);
                          }}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-full text-destructive border-destructive hover:bg-red-50"
                                data-testid={`delete-${member.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="rounded-3xl">
                              <DialogHeader>
                                <DialogTitle className="text-destructive">Delete User Permanently</DialogTitle>
                                <DialogDescription>
                                  Are you sure you want to permanently delete {selectedUser?.name}? This will remove their account and ALL their content (posts, comments, messages, memories). This action cannot be undone.
                                </DialogDescription>
                              </DialogHeader>
                              <DialogFooter>
                                <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} className="rounded-full">
                                  Cancel
                                </Button>
                                <Button variant="destructive" onClick={handleDeleteUser} className="rounded-full" data-testid="confirm-delete">
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete Permanently
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
