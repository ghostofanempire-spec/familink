import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users,
  Cake,
  Trash2,
  Check,
  HelpCircle,
  X,
  ArrowLeft
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function EventDetail() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvent();
    fetchUsers();
  }, [eventId]);

  const fetchEvent = async () => {
    try {
      const response = await axios.get(`${API}/events/${eventId}`);
      setEvent(response.data);
    } catch (error) {
      toast.error('Failed to load event');
      navigate('/calendar');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleRSVP = async (status) => {
    try {
      const response = await axios.post(`${API}/events/${eventId}/rsvp`, { status });
      setEvent({ ...event, attendees: response.data.attendees });
      toast.success('RSVP updated!');
    } catch (error) {
      toast.error('Failed to update RSVP');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await axios.delete(`${API}/events/${eventId}`);
      toast.success('Event deleted');
      navigate('/calendar');
    } catch (error) {
      toast.error('Failed to delete event');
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

  const getUserById = (id) => users.find(u => u.id === id);

  const getUserStatus = () => {
    if (!event?.attendees) return null;
    if (event.attendees.attending?.includes(user?.id)) return 'attending';
    if (event.attendees.maybe?.includes(user?.id)) return 'maybe';
    if (event.attendees.not_attending?.includes(user?.id)) return 'not_attending';
    return null;
  };

  if (loading) {
    return (
      <div className="feed-container">
        <Card className="rounded-3xl animate-pulse">
          <CardContent className="p-8">
            <div className="h-48 bg-muted rounded-2xl mb-6" />
            <div className="h-8 bg-muted rounded w-1/2 mb-4" />
            <div className="h-4 bg-muted rounded w-3/4" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!event) return null;

  const currentStatus = getUserStatus();

  return (
    <div className="feed-container">
      {/* Back Button */}
      <Button
        variant="ghost"
        className="mb-4 rounded-full"
        onClick={() => navigate('/calendar')}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Calendar
      </Button>

      <Card className="rounded-3xl overflow-hidden" data-testid="event-detail">
        {/* Event Photo */}
        {event.photo && (
          <div className="h-64 relative">
            <img
              src={getImageUrl(event.photo)}
              alt={event.title}
              className="w-full h-full object-cover"
            />
            {event.is_birthday && (
              <div className="absolute top-4 right-4">
                <Badge className="bg-pink-500 text-white">
                  <Cake className="w-4 h-4 mr-1" />
                  Birthday
                </Badge>
              </div>
            )}
          </div>
        )}

        <CardContent className="p-6 space-y-6">
          {/* Title & Actions */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{event.title}</h1>
              <p className="text-muted-foreground">Created by {event.creator_name}</p>
            </div>
            {(event.created_by === user?.id || user?.is_admin) && !event.is_birthday && (
              <Button
                variant="destructive"
                size="icon"
                className="rounded-full"
                onClick={handleDelete}
                data-testid="delete-event-btn"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Description */}
          {event.description && (
            <p className="text-foreground">{event.description}</p>
          )}

          {/* Event Details */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-2xl">
              <Calendar className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Date</p>
                <p className="font-semibold">
                  {format(parseISO(event.date), 'EEEE, MMMM d, yyyy')}
                </p>
              </div>
            </div>
            {event.time && (
              <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-2xl">
                <Clock className="w-5 h-5 text-accent" />
                <div>
                  <p className="text-sm text-muted-foreground">Time</p>
                  <p className="font-semibold">{event.time}</p>
                </div>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-2xl sm:col-span-2">
                <MapPin className="w-5 h-5 text-accent" />
                <div>
                  <p className="text-sm text-muted-foreground">Location</p>
                  <p className="font-semibold">{event.location}</p>
                </div>
              </div>
            )}
          </div>

          {/* RSVP (not for birthdays) */}
          {!event.is_birthday && (
            <div className="space-y-4">
              <h3 className="font-semibold">Your Response</h3>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant={currentStatus === 'attending' ? 'default' : 'outline'}
                  className="rounded-full"
                  onClick={() => handleRSVP('attending')}
                  data-testid="rsvp-attending"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Attending
                </Button>
                <Button
                  variant={currentStatus === 'maybe' ? 'default' : 'outline'}
                  className="rounded-full"
                  onClick={() => handleRSVP('maybe')}
                  data-testid="rsvp-maybe"
                >
                  <HelpCircle className="w-4 h-4 mr-2" />
                  Maybe
                </Button>
                <Button
                  variant={currentStatus === 'not_attending' ? 'default' : 'outline'}
                  className="rounded-full"
                  onClick={() => handleRSVP('not_attending')}
                  data-testid="rsvp-not-attending"
                >
                  <X className="w-4 h-4 mr-2" />
                  Can't Go
                </Button>
              </div>
            </div>
          )}

          {/* Attendees */}
          {!event.is_birthday && event.attendees && (
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Users className="w-5 h-5" />
                Attendees
              </h3>
              
              <div className="grid sm:grid-cols-3 gap-4">
                {/* Attending */}
                <div className="p-4 bg-green-50 dark:bg-green-950/30 rounded-2xl">
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-3">
                    Attending ({event.attendees.attending?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {event.attendees.attending?.map(userId => {
                      const u = getUserById(userId);
                      return u ? (
                        <Avatar key={userId} className="w-8 h-8 border-2 border-green-200">
                          <AvatarImage src={getImageUrl(u.profile_picture)} />
                          <AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback>
                        </Avatar>
                      ) : null;
                    })}
                  </div>
                </div>

                {/* Maybe */}
                <div className="p-4 bg-yellow-50 dark:bg-yellow-950/30 rounded-2xl">
                  <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400 mb-3">
                    Maybe ({event.attendees.maybe?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {event.attendees.maybe?.map(userId => {
                      const u = getUserById(userId);
                      return u ? (
                        <Avatar key={userId} className="w-8 h-8 border-2 border-yellow-200">
                          <AvatarImage src={getImageUrl(u.profile_picture)} />
                          <AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback>
                        </Avatar>
                      ) : null;
                    })}
                  </div>
                </div>

                {/* Not Attending */}
                <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-2xl">
                  <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-3">
                    Can't Go ({event.attendees.not_attending?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {event.attendees.not_attending?.map(userId => {
                      const u = getUserById(userId);
                      return u ? (
                        <Avatar key={userId} className="w-8 h-8 border-2 border-red-200">
                          <AvatarImage src={getImageUrl(u.profile_picture)} />
                          <AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback>
                        </Avatar>
                      ) : null;
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
