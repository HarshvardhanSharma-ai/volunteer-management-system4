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
  Users, 
  FolderKanban, 
  Clock, 
  MessageSquare, 
  BarChart3, 
  LogOut, 
  Plus,
  Check,
  X,
  Send
} from "lucide-react";

const AdminDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState("overview");
  const [volunteers, setVolunteers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [hourLogs, setHourLogs] = useState([]);
  const [communications, setCommunications] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");
  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      if (activeTab === "overview" || activeTab === "reports") {
        const [reportsRes] = await Promise.all([
          axios.get(`${API}/reports/overview`, axiosConfig)
        ]);
        setReports(reportsRes.data);
      }
      
      if (activeTab === "volunteers") {
        const res = await axios.get(`${API}/volunteers`, axiosConfig);
        setVolunteers(res.data);
      }
      
      if (activeTab === "projects") {
        const res = await axios.get(`${API}/projects`, axiosConfig);
        setProjects(res.data);
      }
      
      if (activeTab === "hours") {
        const res = await axios.get(`${API}/hours`, axiosConfig);
        setHourLogs(res.data);
      }
      
      if (activeTab === "communication") {
        const res = await axios.get(`${API}/communications`, axiosConfig);
        setCommunications(res.data);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target);
    try {
      await axios.post(`${API}/projects`, {
        name: formData.get("name"),
        description: formData.get("description"),
        start_date: new Date(formData.get("start_date")).toISOString(),
        end_date: formData.get("end_date") ? new Date(formData.get("end_date")).toISOString() : null,
      }, axiosConfig);
      
      toast.success("Project created successfully!");
      fetchData();
      e.target.reset();
    } catch (error) {
      toast.error("Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveHour = async (hourId, status) => {
    try {
      await axios.put(`${API}/hours/${hourId}/approve`, { status }, axiosConfig);
      toast.success(`Hour log ${status}!`);
      fetchData();
    } catch (error) {
      toast.error("Failed to update hour log");
    }
  };

  const handleSendCommunication = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target);
    try {
      await axios.post(`${API}/communications`, {
        type: formData.get("type"),
        subject: formData.get("subject"),
        message: formData.get("message"),
        recipients: [],
      }, axiosConfig);
      
      toast.success("Communication sent successfully!");
      fetchData();
      e.target.reset();
    } catch (error) {
      toast.error("Failed to send communication");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100" data-testid="admin-dashboard">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
                <p className="text-sm text-slate-600">Manage your volunteer program</p>
              </div>
            </div>
            <Button variant="outline" onClick={onLogout} data-testid="admin-logout-button">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="inline-flex h-12 items-center justify-start rounded-xl bg-white p-1 shadow-md">
            <TabsTrigger value="overview" className="data-[state=active]:bg-purple-100" data-testid="overview-tab">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="volunteers" className="data-[state=active]:bg-purple-100" data-testid="volunteers-tab">
              <Users className="w-4 h-4 mr-2" />
              Volunteers
            </TabsTrigger>
            <TabsTrigger value="projects" className="data-[state=active]:bg-purple-100" data-testid="projects-tab">
              <FolderKanban className="w-4 h-4 mr-2" />
              Projects
            </TabsTrigger>
            <TabsTrigger value="hours" className="data-[state=active]:bg-purple-100" data-testid="hours-tab">
              <Clock className="w-4 h-4 mr-2" />
              Hours
            </TabsTrigger>
            <TabsTrigger value="communication" className="data-[state=active]:bg-purple-100" data-testid="communication-tab">
              <MessageSquare className="w-4 h-4 mr-2" />
              Communication
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" data-testid="overview-content">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="border-l-4 border-l-blue-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600">Total Volunteers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900" data-testid="total-volunteers">{reports?.total_volunteers || 0}</div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-green-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600">Active Projects</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900" data-testid="active-projects">{reports?.active_projects || 0}</div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-purple-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600">Total Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900" data-testid="total-hours">{reports?.total_hours || 0}</div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-orange-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600">Pending Approvals</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900" data-testid="pending-approvals">{reports?.pending_approvals || 0}</div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Volunteers Tab */}
          <TabsContent value="volunteers" data-testid="volunteers-content">
            <Card>
              <CardHeader>
                <CardTitle>Volunteer Profiles</CardTitle>
                <CardDescription>Manage volunteer information and assignments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {volunteers.map((volunteer) => (
                    <div
                      key={volunteer.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors"
                      data-testid={`volunteer-${volunteer.id}`}
                    >
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{volunteer.full_name || "Unnamed"}</h3>
                        <p className="text-sm text-slate-600">{volunteer.email}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {volunteer.skills?.map((skill, idx) => (
                            <Badge key={idx} variant="secondary">{skill}</Badge>
                          ))}
                        </div>
                      </div>
                      <div className="text-sm text-slate-600">
                        {volunteer.past_projects?.length || 0} projects
                      </div>
                    </div>
                  ))}
                  {volunteers.length === 0 && (
                    <p className="text-center text-slate-600 py-8">No volunteers yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" data-testid="projects-content">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Project</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateProject} className="space-y-4" data-testid="create-project-form">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Project Name</Label>
                        <Input id="name" name="name" required data-testid="project-name-input" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="start_date">Start Date</Label>
                        <Input id="start_date" name="start_date" type="date" required data-testid="project-start-date-input" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea id="description" name="description" required data-testid="project-description-input" />
                    </div>
                    <Button type="submit" disabled={loading} data-testid="create-project-button">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Project
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>All Projects</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {projects.map((project) => (
                      <div
                        key={project.id}
                        className="p-4 border rounded-lg hover:bg-slate-50 transition-colors"
                        data-testid={`project-${project.id}`}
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
                                {project.assigned_volunteers?.length || 0} volunteers
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {projects.length === 0 && (
                      <p className="text-center text-slate-600 py-8">No projects yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Hours Tab */}
          <TabsContent value="hours" data-testid="hours-content">
            <Card>
              <CardHeader>
                <CardTitle>Hour Logs</CardTitle>
                <CardDescription>Review and approve volunteer hours</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {hourLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`hour-log-${log.id}`}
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
                      {log.status === "pending" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600"
                            onClick={() => handleApproveHour(log.id, "approved")}
                            data-testid={`approve-hour-${log.id}`}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600"
                            onClick={() => handleApproveHour(log.id, "rejected")}
                            data-testid={`reject-hour-${log.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                  {hourLogs.length === 0 && (
                    <p className="text-center text-slate-600 py-8">No hour logs yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Communication Tab */}
          <TabsContent value="communication" data-testid="communication-content">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Send Communication</CardTitle>
                  <CardDescription>Send announcements or messages to all volunteers</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSendCommunication} className="space-y-4" data-testid="send-communication-form">
                    <div className="space-y-2">
                      <Label htmlFor="type">Type</Label>
                      <select
                        id="type"
                        name="type"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        required
                        data-testid="communication-type-select"
                      >
                        <option value="announcement">Announcement</option>
                        <option value="update">Project Update</option>
                        <option value="thankyou">Thank You</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject</Label>
                      <Input id="subject" name="subject" required data-testid="communication-subject-input" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Message</Label>
                      <Textarea id="message" name="message" rows={4} required data-testid="communication-message-input" />
                    </div>
                    <Button type="submit" disabled={loading} data-testid="send-communication-button">
                      <Send className="w-4 h-4 mr-2" />
                      Send to All Volunteers
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Communication History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {communications.map((comm) => (
                      <div
                        key={comm.id}
                        className="p-4 border rounded-lg"
                        data-testid={`communication-${comm.id}`}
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
                      <p className="text-center text-slate-600 py-8">No communications sent yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;