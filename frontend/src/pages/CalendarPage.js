import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Calendar } from '../components/ui/calendar';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { 
  Plus, 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  Users,
  Cake,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { format, isSameDay, parseISO, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CalendarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '',
    location: ''
  });

  useEffect(() => {
    fetchEvents();
  }, [currentMonth]);

  const fetchEvents = async () => {
    try {
      const month = currentMonth.getMonth() + 1;
      const year = currentMonth.getFullYear();
      const response = await axios.get(`${API}/events?month=${month}&year=${year}`);
      setEvents(response.data);
    } catch (error) {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!newEvent.title.trim()) return;

    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('title', newEvent.title);
      if (newEvent.description) formData.append('description', newEvent.description);
      formData.append('date', newEvent.date);
      if (newEvent.time) formData.append('time', newEvent.time);
      if (newEvent.location) formData.append('location', newEvent.location);
      if (selectedFile) formData.append('photo', selectedFile);

      await axios.post(`${API}/events`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setNewEvent({
        title: '',
        description: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        time: '',
        location: ''
      });
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setCreateDialogOpen(false);
      fetchEvents();
      toast.success('Event created!');
    } catch (error) {
      toast.error('Failed to create event');
    } finally {
      setCreating(false);
    }
  };

  const getEventsForDate = (date) => {
    return events.filter(event => {
      try {
        const eventDate = parseISO(event.date);
        return isSameDay(eventDate, date);
      } catch {
        return false;
      }
    });
  };

  const hasEventsOnDate = (date) => {
    return getEventsForDate(date).length > 0;
  };

  const hasBirthdayOnDate = (date) => {
    return events.some(event => {
      try {
        const eventDate = parseISO(event.date);
        return isSameDay(eventDate, date) && event.is_birthday;
      } catch {
        return false;
      }
    });
  };

  const selectedDateEvents = getEventsForDate(selectedDate);

  const upcomingEvents = events
    .filter(e => {
      try {
        return new Date(e.date) >= new Date();
      } catch {
        return false;
      }
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  return (
    <div className="feed-container">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Family Calendar</h1>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full" data-testid="create-event-btn">
              <Plus className="w-4 h-4 mr-2" />
              Create Event
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl max-w-md">
            <DialogHeader>
              <DialogTitle>Create Event</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateEvent} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Event Title *</Label>
                <Input
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  placeholder="Family dinner, reunion, etc."
                  className="rounded-xl"
                  required
                  data-testid="event-title-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder="Event details..."
                  className="rounded-xl resize-none"
                  data-testid="event-description-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                    className="rounded-xl"
                    required
                    data-testid="event-date-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={newEvent.time}
                    onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
                    className="rounded-xl"
                    data-testid="event-time-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  value={newEvent.location}
                  onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                  placeholder="Address or place name"
                  className="rounded-xl"
                  data-testid="event-location-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Photo</Label>
                {previewUrl ? (
                  <div className="relative w-full h-32 rounded-xl overflow-hidden">
                    <img src={previewUrl} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(null);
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
                      onChange={handleFileSelect}
                      data-testid="event-photo-input"
                    />
                    <div className="text-center">
                      <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Add photo</span>
                    </div>
                  </label>
                )}
              </div>
              <Button 
                type="submit" 
                className="w-full rounded-full" 
                disabled={creating}
                data-testid="create-event-submit"
              >
                {creating ? 'Creating...' : 'Create Event'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="rounded-3xl lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="rounded-full"
                data-testid="prev-month"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <h2 className="text-lg font-semibold">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="rounded-full"
                data-testid="next-month"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentMonth(new Date())}
              className="rounded-full"
            >
              Today
            </Button>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              className="w-full"
              modifiers={{
                hasEvent: (date) => hasEventsOnDate(date),
                hasBirthday: (date) => hasBirthdayOnDate(date)
              }}
              modifiersClassNames={{
                hasEvent: 'calendar-day-event',
                hasBirthday: 'calendar-day-birthday'
              }}
              data-testid="calendar"
            />
          </CardContent>
        </Card>

        {/* Selected Date Events & Upcoming */}
        <div className="space-y-6">
          {/* Selected Date */}
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className="text-base">
                {format(selectedDate, 'EEEE, MMMM d')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedDateEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events on this day</p>
              ) : (
                <div className="space-y-3">
                  {selectedDateEvents.map((event) => (
                    <div
                      key={event.id}
                      className="p-3 bg-secondary/50 rounded-2xl cursor-pointer hover:bg-secondary transition-colors"
                      onClick={() => navigate(`/events/${event.id}`)}
                      data-testid={`event-${event.id}`}
                    >
                      <div className="flex items-start gap-3">
                        {event.is_birthday ? (
                          <div className="w-10 h-10 rounded-full bg-pink-100 flex items-center justify-center">
                            <Cake className="w-5 h-5 text-pink-500" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <CalendarIcon className="w-5 h-5 text-accent" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate">{event.title}</p>
                          {event.time && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <Clock className="w-3 h-3" />
                              {event.time}
                            </p>
                          )}
                          {event.location && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="w-3 h-3" />
                              {event.location}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Events */}
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Upcoming
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming events</p>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/events/${event.id}`)}
                    >
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground uppercase">
                          {format(parseISO(event.date), 'MMM')}
                        </p>
                        <p className="text-lg font-bold">
                          {format(parseISO(event.date), 'd')}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{event.title}</p>
                        {event.is_birthday && (
                          <Badge variant="secondary" className="text-xs mt-1">
                            <Cake className="w-3 h-3 mr-1" />
                            Birthday
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
