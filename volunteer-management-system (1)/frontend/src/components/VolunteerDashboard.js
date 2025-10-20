import { useState, useEffect } from "react";
import axios from "axios";
import { API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  User, 
  FolderKanban, 
  Clock, 
  MessageSquare, 
  LogOut,
  Plus,
  Edit
} from "lucide-react";

const VolunteerDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [hourLogs, setHourLogs] = useState([]);
  const [communications, setCommunications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const token = localStorage.getItem("token");
  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      if (activeTab === "profile") {
        const res = await axios.get(`${API}/volunteers/me`, axiosConfig);
        setProfile(res.data);
      }
      
      if (activeTab === "projects") {
        const res = await axios.get(`${API}/projects`, axiosConfig);
        // Filter projects assigned to this volunteer
        const myProfile = await axios.get(`${API}/volunteers/me`, axiosConfig);
        const myProjects = res.data.filter(p => 
          p.assigned_volunteers?.includes(myProfile.data.id)
        );
        setProjects(myProjects);
      }
      
      if (activeTab === "hours") {
        const res = await axios.get(`${API}/hours`, axiosConfig);
        setHourLogs(res.data);
      }
      
      if (activeTab === "messages") {
        const res = await axios.get(`${API}/communications`, axiosConfig);
        setCommunications(res.data);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target);
    const skills = formData.get("skills").split(",").map(s => s.trim()).filter(s => s);
    
    try {
      await axios.put(`${API}/volunteers/me`, {
        full_name: formData.get("full_name"),
        phone: formData.get("phone"),
        skills: skills,
        availability: formData.get("availability"),
      }, axiosConfig);
      
      toast.success("Profile updated successfully!");
      setEditMode(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleLogHours = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target);
    try {
      await axios.post(`${API}/hours`, {
        project_id: formData.get("project_id"),
        hours: parseFloat(formData.get("hours")),
        date: new Date(formData.get("date")).toISOString(),
        description: formData.get("description"),
      }, axiosConfig);
      
      toast.success("Hours logged successfully!");
      fetchData();
      e.target.reset();
    } catch (error) {
      toast.error("Failed to log hours");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50" data-testid="volunteer-dashboard">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Volunteer Portal</h1>
                <p className="text-sm text-slate-600">Welcome back!</p>
              </div>
            </div>
            <Button variant="outline" onClick={onLogout} data-testid="volunteer-logout-button">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="inline-flex h-12 items-center justify-start rounded-xl bg-white p-1 shadow-md">
            <TabsTrigger value="profile" className="data-[state=active]:bg-blue-100" data-testid="profile-tab">
              <User className="w-4 h-4 mr-2" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="projects" className="data-[state=active]:bg-blue-100" data-testid="volunteer-projects-tab">
              <FolderKanban className="w-4 h-4 mr-2" />
              My Projects
            </TabsTrigger>
            <TabsTrigger value="hours" className="data-[state=active]:bg-blue-100" data-testid="volunteer-hours-tab">
              <Clock className="w-4 h-4 mr-2" />
              Hours
            </TabsTrigger>
            <TabsTrigger value="messages" className="data-[state=active]:bg-blue-100" data-testid="messages-tab">
              <MessageSquare className="w-4 h-4 mr-2" />
              Messages
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" data-testid="profile-content">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>My Profile</CardTitle>
                    <CardDescription>Manage your volunteer profile information</CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setEditMode(!editMode)}
                    data-testid="edit-profile-button"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    {editMode ? "Cancel" : "Edit"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {editMode ? (
                  <form onSubmit={handleUpdateProfile} className="space-y-4" data-testid="update-profile-form">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Full Name</Label>
                      <Input
                        id="full_name"
                        name="full_name"
                        defaultValue={profile?.full_name}
                        required
                        data-testid="full-name-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        name="phone"
                        defaultValue={profile?.phone}
                        data-testid="phone-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="skills">Skills (comma-separated)</Label>
                      <Input
                        id="skills"
                        name="skills"
                        defaultValue={profile?.skills?.join(", ")}
                        placeholder="e.g., Teaching, Event Planning, Marketing"
                        data-testid="skills-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="availability">Availability</Label>
                      <Textarea
                        id="availability"
                        name="availability"
                        defaultValue={profile?.availability}
                        placeholder="e.g., Weekends, Evenings"
                        data-testid="availability-input"
                      />
                    </div>
                    <Button type="submit" disabled={loading} data-testid="save-profile-button">
                      Save Changes
                    </Button>
                  </form>
                ) : (
                  <div className="space-y-6">
                    <div>
                      <Label className="text-slate-600">Full Name</Label>
                      <p className="text-lg font-medium mt-1" data-testid="profile-full-name">{profile?.full_name || "Not set"}</p>
                    </div>
                    <div>
                      <Label className="text-slate-600">Email</Label>
                      <p className="text-lg font-medium mt-1" data-testid="profile-email">{profile?.email}</p>
                    </div>
                    <div>
                      <Label className="text-slate-600">Phone</Label>
                      <p className="text-lg font-medium mt-1" data-testid="profile-phone">{profile?.phone || "Not set"}</p>
                    </div>
                    <div>
                      <Label className="text-slate-600">Skills</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {profile?.skills?.length > 0 ? (
                          profile.skills.map((skill, idx) => (
                            <Badge key={idx} variant="secondary">{skill}</Badge>
                          ))
                        ) : (
                          <p className="text-slate-500">No skills added</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <Label className="text-slate-600">Availability</Label>
                      <p className="text-lg font-medium mt-1" data-testid="profile-availability">{profile?.availability || "Not set"}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" data-testid="projects-content">
            <Card>
              <CardHeader>
                <CardTitle>My Projects</CardTitle>
                <CardDescription>Projects you're assigned to</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="p-4 border rounded-lg hover:bg-slate-50 transition-colors"
                      data-testid={`volunteer-project-${project.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-900">{project.name}</h3>
                          <p className="text-sm text-slate-600 mt-1">{project.description}</p>
                          <div className="flex items-center gap-4 mt-3">
                            <Badge variant={project.status === "active" ? "default" : "secondary"}>
                              {project.status}
                            </Badge>
                            <span className="text-sm text-slate-600">
                              Started: {new Date(project.start_date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {projects.length === 0 && (
                    <p className="text-center text-slate-600 py-8">No projects assigned yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Hours Tab */}
          <TabsContent value="hours" data-testid="hours-content">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Log Hours</CardTitle>
                  <CardDescription>Record your volunteer time</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleLogHours} className="space-y-4" data-testid="log-hours-form">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="project_id">Project ID</Label>
                        <Input
                          id="project_id"
                          name="project_id"
                          placeholder="Enter project ID"
                          required
                          data-testid="log-project-id-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="hours">Hours</Label>
                        <Input
                          id="hours"
                          name="hours"
                          type="number"
                          step="0.5"
                          min="0"
                          required
                          data-testid="log-hours-input"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <Input
                        id="date"
                        name="date"
                        type="date"
                        required
                        data-testid="log-date-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="What did you work on?"
                        required
                        data-testid="log-description-input"
                      />
                    </div>
                    <Button type="submit" disabled={loading} data-testid="submit-hours-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Log Hours
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>My Hour Logs</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {hourLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                        data-testid={`volunteer-hour-log-${log.id}`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-slate-900">{log.hours} hours</span>
                            <Badge
                              variant={
                                log.status === "approved"
                                  ? "default"
                                  : log.status === "rejected"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {log.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600 mt-1">{log.description}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {new Date(log.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    {hourLogs.length === 0 && (
                      <p className="text-center text-slate-600 py-8">No hours logged yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Messages Tab */}
          <TabsContent value="messages" data-testid="messages-content">
            <Card>
              <CardHeader>
                <CardTitle>Messages & Announcements</CardTitle>
                <CardDescription>Updates from the organization</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {communications.map((comm) => (
                    <div
                      key={comm.id}
                      className="p-4 border rounded-lg hover:bg-slate-50 transition-colors"
                      data-testid={`volunteer-message-${comm.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-slate-900">{comm.subject}</h3>
                            <Badge variant="outline">{comm.type}</Badge>
                          </div>
                          <p className="text-sm text-slate-600 mt-2">{comm.message}</p>
                          <p className="text-xs text-slate-500 mt-2">
                            {new Date(comm.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {communications.length === 0 && (
                    <p className="text-center text-slate-600 py-8">No messages yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default VolunteerDashboard;