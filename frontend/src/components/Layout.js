import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import axios from 'axios';
import { Home, Calendar, Image, Settings, User, Bell, LogOut, Plus, Sun, Moon, Users, MessageCircle, BookHeart, FolderHeart, Shield } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Badge } from './ui/badge';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    fetchUnreadMessages();
    checkBirthdays();
    const interval = setInterval(() => {
      fetchUnreadCount();
      fetchUnreadMessages();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const response = await axios.get(`${API}/notifications/unread-count`);
      setUnreadCount(response.data.count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  const fetchUnreadMessages = async () => {
    try {
      const response = await axios.get(`${API}/messages/unread-count`);
      setUnreadMessages(response.data.count);
    } catch (error) {
      console.error('Failed to fetch unread messages:', error);
    }
  };

  const checkBirthdays = async () => {
    try {
      await axios.get(`${API}/birthdays/today`);
    } catch (error) {
      console.error('Failed to check birthdays:', error);
    }
  };

  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/messages', icon: MessageCircle, label: 'Messages', badge: unreadMessages },
    { path: '/memories', icon: BookHeart, label: 'Memories' },
    { path: '/calendar', icon: Calendar, label: 'Calendar' },
    { path: '/albums', icon: FolderHeart, label: 'Albums' },
    { path: '/family', icon: Users, label: 'Family' },
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  };

  return (
    <div className="app-container">
      {/* Desktop Sidebar */}
      <aside className="desktop-sidebar">
        <div className="mb-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Home className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold font-nunito">FamilyLink</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${location.pathname === item.path || location.pathname.startsWith(item.path + '/') ? 'active' : ''}`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <Badge variant="destructive" className="ml-auto text-xs px-2">
                  {item.badge}
                </Badge>
              )}
            </Link>
          ))}
        </nav>

        <div className="space-y-3 pt-4 border-t border-border">
          <Link to="/notifications" className="sidebar-nav-item relative" data-testid="nav-notifications">
            <Bell className="w-5 h-5" />
            <span>Notifications</span>
            {unreadCount > 0 && (
              <Badge variant="destructive" className="ml-auto text-xs px-2">
                {unreadCount}
              </Badge>
            )}
          </Link>
          <Link to="/settings" className="sidebar-nav-item" data-testid="nav-settings">
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </Link>
          {user?.is_admin && (
            <Link 
              to="/admin" 
              className={`sidebar-nav-item ${location.pathname === '/admin' ? 'active' : ''}`}
              data-testid="nav-admin"
            >
              <Shield className="w-5 h-5" />
              <span>Admin Panel</span>
            </Link>
          )}
          <button
            onClick={toggleDarkMode}
            className="sidebar-nav-item w-full"
            data-testid="toggle-dark-mode"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        <div className="pt-4 border-t border-border mt-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-3 w-full p-2 rounded-xl hover:bg-secondary" data-testid="user-menu">
                <Avatar className="w-10 h-10 border-2 border-primary">
                  <AvatarImage src={getAvatarUrl(user?.profile_picture)} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {getInitials(user?.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="text-left flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{user?.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link to={`/profile/${user?.id}`} className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  View Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings" className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive" data-testid="logout-btn">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav glass">
        <Link
          to="/"
          className={`mobile-nav-item ${location.pathname === '/' ? 'active' : ''}`}
          data-testid="mobile-nav-home"
        >
          <Home />
          <span>Home</span>
        </Link>
        <Link
          to="/messages"
          className={`mobile-nav-item relative ${location.pathname.startsWith('/messages') ? 'active' : ''}`}
          data-testid="mobile-nav-messages"
        >
          <MessageCircle />
          {unreadMessages > 0 && (
            <span className="notification-badge">{unreadMessages > 9 ? '9+' : unreadMessages}</span>
          )}
          <span>Chat</span>
        </Link>
        <Link
          to="/memories"
          className={`mobile-nav-item ${location.pathname.startsWith('/memories') ? 'active' : ''}`}
          data-testid="mobile-nav-memories"
        >
          <BookHeart />
          <span>Memories</span>
        </Link>
        <Link
          to="/calendar"
          className={`mobile-nav-item ${location.pathname === '/calendar' ? 'active' : ''}`}
          data-testid="mobile-nav-calendar"
        >
          <Calendar />
          <span>Calendar</span>
        </Link>
        <Link
          to="/notifications"
          className={`mobile-nav-item relative ${location.pathname === '/notifications' ? 'active' : ''}`}
          data-testid="mobile-nav-notifications"
        >
          <Bell />
          {unreadCount > 0 && (
            <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
          <span>Alerts</span>
        </Link>
      </nav>

      {/* Floating Create Button (Mobile) */}
      <Link
        to="/create-post"
        className="fixed bottom-24 right-4 md:hidden z-50"
        data-testid="create-post-mobile"
      >
        <Button size="icon" className="w-14 h-14 rounded-full shadow-lg">
          <Plus className="w-6 h-6" />
        </Button>
      </Link>
    </div>
  );
};
