import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Settings as SettingsIcon, 
  Palette, 
  Moon, 
  Sun, 
  Shield,
  Key,
  Plus,
  Copy,
  Check
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Settings() {
  const { user } = useAuth();
  const { theme, darkMode, themes, setTheme, toggleDarkMode } = useTheme();
  const [inviteCodes, setInviteCodes] = useState([]);
  const [loadingCodes, setLoadingCodes] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);

  const fetchInviteCodes = async () => {
    setLoadingCodes(true);
    try {
      const response = await axios.get(`${API}/invite-codes`);
      setInviteCodes(response.data);
    } catch (error) {
      toast.error('Failed to load invite codes');
    } finally {
      setLoadingCodes(false);
    }
  };

  const createInviteCode = async () => {
    setCreating(true);
    try {
      const response = await axios.post(`${API}/invite-codes`, { code: newCode || null });
      setInviteCodes([...inviteCodes, response.data]);
      setNewCode('');
      toast.success('Invite code created!');
    } catch (error) {
      toast.error('Failed to create invite code');
    } finally {
      setCreating(false);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    toast.success('Code copied to clipboard!');
  };

  const themeOptions = [
    { id: 'soft_salmon', name: 'Soft Salmon', color: '#E5989B', description: 'Warm & cozy' },
    { id: 'sky_blue', name: 'Sky Blue', color: '#A7C7E7', description: 'Calm & peaceful' },
    { id: 'lime_grass', name: 'Lime Grass', color: '#B7D3A8', description: 'Natural & grounded' },
    { id: 'neutral_grey', name: 'Neutral Grey', color: '#B0B7C3', description: 'Simple & timeless' }
  ];

  return (
    <div className="feed-container">
      <h1 className="text-2xl font-bold flex items-center gap-2 mb-6">
        <SettingsIcon className="w-6 h-6" />
        Settings
      </h1>

      <div className="space-y-6">
        {/* Theme Selection */}
        <Card className="rounded-3xl" data-testid="theme-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Theme
            </CardTitle>
            <CardDescription>Choose your preferred color scheme</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Theme Swatches */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {themeOptions.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    theme === t.id 
                      ? 'border-foreground shadow-lg scale-105' 
                      : 'border-transparent hover:border-border'
                  }`}
                  data-testid={`theme-${t.id}`}
                >
                  <div 
                    className="w-12 h-12 rounded-full mx-auto mb-3 shadow-inner"
                    style={{ backgroundColor: t.color }}
                  />
                  <p className="font-medium text-sm">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </button>
              ))}
            </div>

            {/* Dark Mode Toggle */}
            <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-2xl">
              <div className="flex items-center gap-3">
                {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                <div>
                  <Label className="font-medium">Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">Toggle dark/light appearance</p>
                </div>
              </div>
              <Switch
                checked={darkMode}
                onCheckedChange={toggleDarkMode}
                data-testid="dark-mode-toggle"
              />
            </div>
          </CardContent>
        </Card>

        {/* Admin Settings */}
        {user?.is_admin && (
          <Card className="rounded-3xl" data-testid="admin-settings">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Admin Settings
              </CardTitle>
              <CardDescription>Manage invite codes and family access</CardDescription>
            </CardHeader>
            <CardContent>
              <Dialog open={adminDialogOpen} onOpenChange={(open) => {
                setAdminDialogOpen(open);
                if (open) fetchInviteCodes();
              }}>
                <DialogTrigger asChild>
                  <Button className="rounded-full" data-testid="manage-invites-btn">
                    <Key className="w-4 h-4 mr-2" />
                    Manage Invite Codes
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl max-w-md max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Invite Codes</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    {/* Create New Code */}
                    <div className="flex gap-2">
                      <Input
                        placeholder="Custom code (optional)"
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                        className="rounded-xl"
                        data-testid="new-invite-code-input"
                      />
                      <Button
                        onClick={createInviteCode}
                        disabled={creating}
                        className="rounded-xl shrink-0"
                        data-testid="create-invite-btn"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* Code List */}
                    {loadingCodes ? (
                      <div className="text-center py-4 text-muted-foreground">Loading...</div>
                    ) : (
                      <div className="space-y-2">
                        {inviteCodes.map((invite) => (
                          <div
                            key={invite.id}
                            className={`flex items-center justify-between p-3 rounded-xl ${
                              invite.used ? 'bg-muted' : 'bg-secondary'
                            }`}
                          >
                            <div>
                              <p className="font-mono font-bold">{invite.code}</p>
                              <p className="text-xs text-muted-foreground">
                                {invite.used ? `Used by ${invite.used_by}` : 'Available'}
                              </p>
                            </div>
                            {!invite.used && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => copyCode(invite.code)}
                                className="rounded-full"
                              >
                                {copiedCode === invite.code ? (
                                  <Check className="w-4 h-4 text-green-500" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </Button>
                            )}
                            {invite.used && (
                              <Badge variant="secondary">Used</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        )}

        {/* Account Info */}
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-secondary/50 rounded-2xl">
              <div>
                <p className="font-medium">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
              {user?.is_admin && (
                <Badge variant="outline">
                  <Shield className="w-3 h-3 mr-1" />
                  Admin
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
