import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LogOut, User, Mail, Briefcase, Target, Linkedin, Award, Rocket, ExternalLink, Shield, Plus, Pencil, Trash2, X, RefreshCw, MessageSquare, Globe, FlaskConical, Cpu } from 'lucide-react';
import { API_BASE_URL } from "@/lib/apiConfig";
import { teamMembers } from "@/data/teamData";

interface ContactMessage { id: number; created_at: string; name: string; email: string; message: string; }
interface AdminUser { name: string; email: string; role: string; image?: string; }
interface Blog { id: number; title: string; description: string; content: string; image: string; category: string; author: string; published_at: string; }
interface PendingRegistration { id: number; name: string; email: string; requested_at: string; }

const WEBSITE_MANAGER = 'sivagurunathan.v2v@gmail.com';
const PROJECT_HEAD = 'sivaramireddy.v2v@gmail.com';

interface Project { id: number; name: string; technicalName: string; description: string; image: string; status: string; completion: number; }

const emptyBlog = { title: '', description: '', content: '', image: '', category: 'V2V Insights', author: 'V2V Tech' };
const emptyProject = { name: '', technicalName: '', description: '', image: '', status: 'In Progress', completion: 0 };

const AdminDashboard = () => {
    const [messages, setMessages] = useState<ContactMessage[]>([]);
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [pendingUsers, setPendingUsers] = useState<PendingRegistration[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<AdminUser | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [showBlogForm, setShowBlogForm] = useState(false);
    const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
    const [blogForm, setBlogForm] = useState(emptyBlog);
    const [blogSaving, setBlogSaving] = useState(false);
    const [blogMsg, setBlogMsg] = useState('');
    const [showProfileEdit, setShowProfileEdit] = useState(false);
    const [profileForm, setProfileForm] = useState({ name: '', image: '' });
    const [profileSaving, setProfileSaving] = useState(false);
    const [projects, setProjects] = useState<Project[]>([]);
    const [showProjectForm, setShowProjectForm] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [projectForm, setProjectForm] = useState(emptyProject);
    const [projectSaving, setProjectSaving] = useState(false);
    const [projectMsg, setProjectMsg] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const storedUser = localStorage.getItem('admin_user');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            if (parsedUser.role === 'main_admin') fetchPendingUsers();
        }
        fetchMessages();
        fetchBlogs();
        fetchProjects();
    }, []);

    const fetchPendingUsers = async () => {
        if (!user) return;
        try {
            const r = await fetch(`${API_BASE_URL}/api/pending-registrations`, {
                headers: { 'Authorization': user.role }
            });
            const d = await r.json();
            if (d.data) setPendingUsers(d.data);
        } catch (e) { console.error(e); }
    };

    const approveUser = async (id: number, role: string = 'member') => {
        if (!user) return;
        try {
            const r = await fetch(`${API_BASE_URL}/api/approve-registration`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': user.role },
                body: JSON.stringify({ id, role })
            });
            const d = await r.json();
            if (d.message === 'success') fetchPendingUsers();
            else alert('Error: ' + d.error);
        } catch (e) { console.error(e); }
    };

    const rejectUser = async (id: number) => {
        if (!user) return;
        if (!confirm('Reject this registration request?')) return;
        try {
            const r = await fetch(`${API_BASE_URL}/api/reject-registration`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': user.role },
                body: JSON.stringify({ id })
            });
            const d = await r.json();
            if (d.message === 'success') fetchPendingUsers();
            else alert('Error: ' + d.error);
        } catch (e) { console.error(e); }
    };

    const fetchMessages = async () => {
        setRefreshing(true);
        try {
            const r = await fetch(`${API_BASE_URL}/api/messages`);
            const d = await r.json();
            if (d.data) setMessages(d.data);
        } catch (e) { console.error(e); }
        setLoading(false);
        setRefreshing(false);
    };

    const fetchBlogs = async () => {
        try {
            const r = await fetch(`${API_BASE_URL}/api/blogs`);
            const d = await r.json();
            if (d.data) setBlogs(d.data);
        } catch (e) { console.error(e); }
    };

    const openNewBlog = () => { setBlogForm(emptyBlog); setEditingBlog(null); setShowBlogForm(true); setBlogMsg(''); };
    const openEditBlog = (b: Blog) => { setBlogForm({ title: b.title, description: b.description, content: b.content, image: b.image, category: b.category, author: b.author }); setEditingBlog(b); setShowBlogForm(true); setBlogMsg(''); };

    const saveBlog = async () => {
        if (!blogForm.title || !blogForm.description) { setBlogMsg('Title and description are required.'); return; }
        setBlogSaving(true);
        try {
            const url = editingBlog ? `${API_BASE_URL}/api/blogs/${editingBlog.id}` : `${API_BASE_URL}/api/blogs`;
            const method = editingBlog ? 'PUT' : 'POST';
            const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(blogForm) });
            const d = await r.json();
            if (d.message === 'success') { setBlogMsg(editingBlog ? '✅ Blog updated!' : '✅ Blog published!'); fetchBlogs(); setTimeout(() => setShowBlogForm(false), 1200); }
            else setBlogMsg('❌ Error: ' + d.error);
        } catch (e) { setBlogMsg('❌ Server error'); }
        setBlogSaving(false);
    };

    const deleteBlog = async (id: number) => {
        if (!confirm('Delete this blog post?')) return;
        try {
            await fetch(`${API_BASE_URL}/api/blogs/${id}`, { method: 'DELETE' });
            fetchBlogs();
        } catch (e) { console.error(e); }
    };

    const fetchProjects = async () => {
        try {
            const r = await fetch(`${API_BASE_URL}/api/projects`);
            const d = await r.json();
            if (d.data) setProjects(d.data);
        } catch (e) { console.error(e); }
    };

    const openNewProject = () => { setProjectForm(emptyProject); setEditingProject(null); setShowProjectForm(true); setProjectMsg(''); };
    const openEditProject = (p: Project) => { setProjectForm({ name: p.name, technicalName: p.technicalName, description: p.description, image: p.image, status: p.status, completion: p.completion }); setEditingProject(p); setShowProjectForm(true); setProjectMsg(''); };

    const saveProject = async () => {
        if (!projectForm.name || !projectForm.description) { setProjectMsg('Name and description are required.'); return; }
        setProjectSaving(true);
        try {
            const url = editingProject ? `${API_BASE_URL}/api/projects/${editingProject.id}` : `${API_BASE_URL}/api/projects`;
            const method = editingProject ? 'PUT' : 'POST';
            const body = JSON.stringify({ ...projectForm, email: user?.email, id: editingProject?.id });
            const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body });


            const d = await r.json();
            if (d.message === 'success') { setProjectMsg(editingProject ? '✅ Project updated!' : '✅ Project created!'); fetchProjects(); setTimeout(() => setShowProjectForm(false), 1200); }
            else setProjectMsg('❌ Error: ' + d.error);
        } catch (e) { setProjectMsg('❌ Server error'); }
        setProjectSaving(false);
    };

    const deleteProject = async (id: number) => {
        if (!confirm('Delete this project?')) return;
        try {
            await fetch(`${API_BASE_URL}/api/projects/${id}`, { method: 'DELETE' });
            fetchProjects();
        } catch (e) { console.error(e); }
    };

    const updateProfile = async () => {
        if (!user) return;
        setProfileSaving(true);
        try {
            const r = await fetch(`${API_BASE_URL}/api/update-profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: user.email, name: profileForm.name, image: profileForm.image })
            });
            
            if (!r.ok) {
                const errorData = await r.json().catch(() => ({ error: 'Connection failed' }));
                throw new Error(errorData.error || `Server returned ${r.status}`);
            }

            const d = await r.json();
            if (d.message === 'success') {
                const newUser = { ...user, name: profileForm.name, image: profileForm.image };
                setUser(newUser);
                localStorage.setItem('admin_user', JSON.stringify(newUser));
                setShowProfileEdit(false);
                alert('✅ Profile updated!');
            } else alert('❌ Error: ' + d.error);
        } catch (e: any) { 
            console.error('Profile update failed:', e);
            alert(`❌ Error: ${e.message || 'Unknown error'}`); 
        }
        setProfileSaving(false);
    };

    const handleLogout = () => { localStorage.removeItem('admin_session'); localStorage.removeItem('admin_user'); navigate('/admin-login'); };

    const currentMember = user ? teamMembers.find(m => m.email === user.email) : null;
    const isMainAdmin = user?.role === 'main_admin';
    const isWebsiteManager = user?.role === 'website_manager' || user?.email === WEBSITE_MANAGER;
    const isProjectHead = user?.email === PROJECT_HEAD;
    // blogs only for Main Admin + default Website Manager
    const canManageBlogs = isMainAdmin || isWebsiteManager;
    const canManageProjects = isMainAdmin || isProjectHead;




    if (loading) return <div className="flex justify-center items-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

    return (
        <div className="min-h-screen bg-background p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Welcome Banner */}
                {user && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-gradient-to-r from-primary/20 via-primary/10 to-transparent border border-primary/30 rounded-xl p-6 md:p-8">
                        <div className="flex flex-col md:flex-row items-center gap-6">
                            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-primary/50 shrink-0 flex items-center justify-center bg-card">
                                {currentMember?.image || user.image ? (
                                    <img src={currentMember?.image || user.image} alt={user.name} className="w-full h-full object-cover" />
                                ) : (
                                    <User className="w-12 h-12 text-primary/40" />
                                )}
                            </div>
                            <div className="text-center md:text-left flex-1">
                                <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                                    <h2 className="text-2xl md:text-3xl font-bold text-primary">Welcome, {user.name}!</h2>
                                    {isMainAdmin && <Award className="w-6 h-6 text-yellow-500" />}
                                    {isWebsiteManager && <Shield className="w-6 h-6 text-blue-400" />}
                                </div>
                                <div className="flex items-center justify-center md:justify-start gap-3 mb-3 text-muted-foreground">
                                    <div className="flex items-center gap-2"><Mail className="w-4 h-4" /><span>{user.email}</span></div>
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={() => { setProfileForm({ name: user.name, image: user.image || '' }); setShowProfileEdit(true); }}
                                        className="h-7 px-2 text-[10px] uppercase tracking-wider border-primary/30 bg-primary/5 hover:bg-primary/20 text-primary transition-all"
                                    >
                                        <Pencil className="w-3 h-3 mr-1" /> Edit Profile
                                    </Button>
                                </div>
                                <div className="bg-card/50 rounded-lg p-4 inline-block">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Briefcase className="w-4 h-4 text-primary" />
                                        <span className="font-semibold text-primary">{currentMember?.role || user.role.replace('_', ' ').toUpperCase()}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Target className="w-4 h-4 text-green-500" />
                                        <span className="text-sm text-muted-foreground">{currentMember?.responsibility || 'Administrative Access'}</span>
                                    </div>
                                </div>
                            </div>
                            {currentMember?.linkedin && (
                                <a href={currentMember.linkedin} target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-2 bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded-lg transition-colors">
                                    <Linkedin className="w-5 h-5 text-primary" /><span className="text-sm font-medium">View LinkedIn</span>
                                </a>
                            )}
                        </div>
                        <div className="mt-6 pt-4 border-t border-primary/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <p className="text-muted-foreground max-w-2xl">{currentMember?.bio || 'You have authorized access to the V2V Tech administrative systems. Use the tools below to manage content and requests.'}</p>
                            <a href="https://v2v-orbit.vercel.app/" target="_blank" rel="noopener noreferrer"
                                className="group flex items-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-6 py-3 rounded-full font-bold shadow-lg shadow-purple-500/25 transition-all hover:scale-105 shrink-0">
                                <Rocket className="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
                                Launch V2V Orbit
                                <ExternalLink className="w-4 h-4 ml-1 opacity-70" />
                            </a>
                        </div>
                    </motion.div>
                )}

                {/* Profile Edit Modal */}
                {showProfileEdit && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm text-foreground">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                            className="bg-slate-900 border border-white/10 p-6 rounded-2xl w-full max-w-md shadow-2xl">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold flex items-center gap-2 text-primary">
                                    <User className="w-5 h-5" /> Edit Profile
                                </h3>
                                <button onClick={() => setShowProfileEdit(false)}><X className="w-5 h-5 text-muted-foreground hover:text-white" /></button>
                            </div>
                            
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs text-muted-foreground mb-1 block">Full Name</label>
                                    <input value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                                        className="w-full bg-slate-800 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                </div>
                                <div>
                                    <label className="text-xs text-muted-foreground mb-1 block">Profile Image URL</label>
                                    <input value={profileForm.image} onChange={e => setProfileForm(f => ({ ...f, image: e.target.value }))}
                                        placeholder="https://... or /team/photo.jpg"
                                        className="w-full bg-slate-800 border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                </div>
                                <div className="pt-2 flex gap-3">
                                    <Button variant="outline" className="flex-1" onClick={() => setShowProfileEdit(false)}>Cancel</Button>
                                    <Button className="flex-1 bg-primary hover:bg-primary/90 text-white" onClick={updateProfile} disabled={profileSaving}>
                                        {profileSaving ? 'Saving...' : 'Save Changes'}
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {/* Logout */}
                <div className="flex justify-end">
                    <Button variant="outline" onClick={handleLogout}><LogOut className="mr-2 h-4 w-4" />Logout</Button>
                </div>

                {/* Pending Registrations (Main Admin Only) */}
                {isMainAdmin && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                        <Card className="border-orange-500/30 bg-orange-950/10">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-orange-400">
                                            <Shield className="w-5 h-5" />
                                            Pending Access Requests
                                            <span className="text-xs bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded-full border border-orange-500/30 font-normal">{pendingUsers.length}</span>
                                        </CardTitle>
                                        <CardDescription>Review and approve new admin accounts</CardDescription>
                                    </div>
                                    <Button variant="ghost" size="sm" onClick={fetchPendingUsers} className="text-orange-400 hover:text-orange-300 hover:bg-orange-500/10">
                                        <RefreshCw className="w-4 h-4 mr-2" />Refresh
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {pendingUsers.length === 0 ? (
                                    <div className="text-center py-6 text-muted-foreground/60 italic text-sm">
                                        No pending access requests at the moment.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {pendingUsers.map(p => (
                                            <div key={p.id} className="flex items-center justify-between p-4 rounded-xl border border-orange-500/20 bg-card/50">
                                                <div>
                                                    <p className="font-semibold">{p.name}</p>
                                                    <p className="text-xs text-muted-foreground">{p.email} • Requested {new Date(p.requested_at).toLocaleDateString()}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button size="sm" variant="outline" onClick={() => rejectUser(p.id)} className="border-red-500/50 text-red-400 hover:bg-red-500/10 hover:text-red-300 h-8">
                                                        <X className="w-4 h-4 mr-1" />Reject
                                                    </Button>
                                                    <div className="flex items-center gap-1">
                                                        <select 
                                                            className="bg-background border border-orange-500/30 rounded px-2 py-1 text-xs focus:outline-none"
                                                            id={`role-${p.id}`}
                                                            defaultValue="member"
                                                        >
                                                            <option value="member">Member</option>
                                                            <option value="website_manager">Website Manager</option>
                                                            <option value="main_admin">Main Admin</option>
                                                        </select>
                                                        <Button size="sm" onClick={() => {
                                                            const role = (document.getElementById(`role-${p.id}`) as HTMLSelectElement).value;
                                                            approveUser(p.id, role);
                                                        }} className="bg-orange-600 hover:bg-orange-500 text-white h-8">
                                                            Approve
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {/* Blog Management */}
                {canManageBlogs && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <Card className="border border-blue-500/30 bg-blue-950/10">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-blue-400">
                                            <Globe className="w-5 h-5" />
                                            Blog Manager
                                            {isWebsiteManager && <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-500/30 font-normal">Website Manager</span>}
                                        </CardTitle>
                                        <CardDescription>Create, edit and delete posts for the "Stay Updated" section</CardDescription>
                                    </div>
                                    <Button onClick={openNewBlog} className="bg-blue-600 hover:bg-blue-500 text-white">
                                        <Plus className="w-4 h-4 mr-2" />New Post
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {/* Blog Form */}
                                {showBlogForm && (
                                    <div className="mb-6 p-5 rounded-xl border border-blue-500/30 bg-card/80 space-y-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="font-bold text-lg text-primary">{editingBlog ? 'Edit Post' : 'New Blog Post'}</h3>
                                            <button onClick={() => setShowBlogForm(false)} className="text-muted-foreground hover:text-white"><X className="w-5 h-5" /></button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="md:col-span-2">
                                                <label className="text-xs text-muted-foreground mb-1 block">Title *</label>
                                                <input value={blogForm.title} onChange={e => setBlogForm(f => ({ ...f, title: e.target.value }))}
                                                    placeholder="Post title..." className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="text-xs text-muted-foreground mb-1 block">Short Description *</label>
                                                <input value={blogForm.description} onChange={e => setBlogForm(f => ({ ...f, description: e.target.value }))}
                                                    placeholder="Brief summary shown on the blogs page..." className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div>
                                                <label className="text-xs text-muted-foreground mb-1 block">Category</label>
                                                <input value={blogForm.category} onChange={e => setBlogForm(f => ({ ...f, category: e.target.value }))}
                                                    placeholder="e.g. V2V Insights, Tech News..." className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div>
                                                <label className="text-xs text-muted-foreground mb-1 block">Author</label>
                                                <input value={blogForm.author} onChange={e => setBlogForm(f => ({ ...f, author: e.target.value }))}
                                                    placeholder="Author name..." className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="text-xs text-muted-foreground mb-1 block">Image URL</label>
                                                <input value={blogForm.image} onChange={e => setBlogForm(f => ({ ...f, image: e.target.value }))}
                                                    placeholder="https://... or /images/photo.jpg" className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="text-xs text-muted-foreground mb-1 block">Full Content (HTML supported)</label>
                                                <textarea value={blogForm.content} onChange={e => setBlogForm(f => ({ ...f, content: e.target.value }))}
                                                    placeholder="<p>Write your full article here...</p>" rows={8}
                                                    className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary font-mono resize-y" />
                                            </div>
                                        </div>

                                        {blogMsg && <p className={`text-sm font-medium ${blogMsg.startsWith('✅') ? 'text-green-400' : 'text-red-400'}`}>{blogMsg}</p>}

                                        <div className="flex gap-3 justify-end pt-2">
                                            <Button variant="outline" onClick={() => setShowBlogForm(false)}>Cancel</Button>
                                            <Button onClick={saveBlog} disabled={blogSaving} className="bg-blue-600 hover:bg-blue-500 text-white">
                                                {blogSaving ? 'Saving...' : (editingBlog ? 'Update Post' : 'Publish Post')}
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {/* Blog List */}
                                {blogs.length === 0 ? (
                                    <div className="text-center py-10 text-muted-foreground">
                                        <p className="mb-2 text-4xl">📝</p>
                                        <p>No blog posts yet. Click "New Post" to publish your first article!</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {blogs.map(b => (
                                            <div key={b.id} className="flex items-start gap-4 p-4 rounded-xl border border-border/50 bg-card/50 hover:border-blue-500/40 transition-all group">
                                                {b.image && <img src={b.image} alt={b.title} className="w-16 h-16 rounded-lg object-cover shrink-0 hidden sm:block" />}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">{b.category}</span>
                                                        <span className="text-xs text-muted-foreground">{new Date(b.published_at).toLocaleDateString()}</span>
                                                        <span className="text-xs text-muted-foreground">by {b.author}</span>
                                                    </div>
                                                    <p className="font-semibold text-sm truncate">{b.title}</p>
                                                    <p className="text-xs text-muted-foreground truncate">{b.description}</p>
                                                </div>
                                                <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => openEditBlog(b)} className="p-2 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"><Pencil className="w-4 h-4" /></button>
                                                    <button onClick={() => deleteBlog(b.id)} className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {/* Experiment/Project Management (Project Head & Main Admin) */}
                {canManageProjects && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                        <Card className="border border-purple-500/30 bg-purple-950/10">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-purple-400">
                                            <FlaskConical className="w-5 h-5" />
                                            Experiments Manager
                                            {isProjectHead && <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/30 font-normal">Project Head</span>}
                                        </CardTitle>
                                        <CardDescription>Manage ongoing research and development projects (Experiments section)</CardDescription>
                                    </div>
                                    <Button onClick={openNewProject} className="bg-purple-600 hover:bg-purple-500 text-white">
                                        <Plus className="w-4 h-4 mr-2" />Add Project
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {/* Project Form */}
                                {showProjectForm && (
                                    <div className="mb-6 p-5 rounded-xl border border-purple-500/30 bg-card/80 space-y-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="font-bold text-lg text-primary">{editingProject ? 'Edit Project' : 'New Project'}</h3>
                                            <button onClick={() => setShowProjectForm(false)} className="text-muted-foreground hover:text-white"><X className="w-5 h-5" /></button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-xs text-muted-foreground mb-1 block">Project Name *</label>
                                                <input value={projectForm.name} onChange={e => setProjectForm(f => ({ ...f, name: e.target.value }))}
                                                    placeholder="Public name..." className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div>
                                                <label className="text-xs text-muted-foreground mb-1 block">Technical Name/Version</label>
                                                <input value={projectForm.technicalName} onChange={e => setProjectForm(f => ({ ...f, technicalName: e.target.value }))}
                                                    placeholder="e.g. EdgeCompute v1.0..." className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="text-xs text-muted-foreground mb-1 block">Description *</label>
                                                <textarea value={projectForm.description} onChange={e => setProjectForm(f => ({ ...f, description: e.target.value }))}
                                                    placeholder="Detailed project overview..." rows={3}
                                                    className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary resize-y" />
                                            </div>
                                            <div>
                                                <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                                                <select value={projectForm.status} onChange={e => setProjectForm(f => ({ ...f, status: e.target.value }))}
                                                    className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary">
                                                    <option value="In Progress">In Progress</option>
                                                    <option value="Testing">Testing</option>
                                                    <option value="Completed">Completed</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-xs text-muted-foreground mb-1 block">Completion % (0-100)</label>
                                                <input type="number" value={projectForm.completion} onChange={e => setProjectForm(f => ({ ...f, completion: parseInt(e.target.value) || 0 }))}
                                                    min="0" max="100" className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="text-xs text-muted-foreground mb-1 block">Cover Image URL</label>
                                                <input value={projectForm.image} onChange={e => setProjectForm(f => ({ ...f, image: e.target.value }))}
                                                    placeholder="https://... or /images/project.png" className="w-full bg-background border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary" />
                                            </div>
                                        </div>

                                        {projectMsg && <p className={`text-sm font-medium ${projectMsg.startsWith('✅') ? 'text-green-400' : 'text-red-400'}`}>{projectMsg}</p>}

                                        <div className="flex gap-3 justify-end pt-2">
                                            <Button variant="outline" onClick={() => setShowProjectForm(false)}>Cancel</Button>
                                            <Button onClick={saveProject} disabled={projectSaving} className="bg-purple-600 hover:bg-purple-500 text-white">
                                                {projectSaving ? 'Saving...' : (editingProject ? 'Update Project' : 'Add Project')}
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {/* Projects List */}
                                {projects.length === 0 ? (
                                    <div className="text-center py-10 text-muted-foreground">
                                        <p className="mb-2 text-4xl">🧪</p>
                                        <p>No projects listed yet. Start by adding a new experiment.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {projects.map(p => (
                                            <div key={p.id} className="flex items-center gap-4 p-4 rounded-xl border border-border/50 bg-card/50 hover:border-purple-500/40 transition-all group">
                                                <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
                                                    <Cpu className="w-6 h-6 text-purple-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${p.status === 'Completed' ? 'bg-green-500/20 text-green-400' : p.status === 'Testing' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                            {p.status}
                                                        </span>
                                                        <span className="text-[10px] text-muted-foreground">{p.completion}% Done</span>
                                                    </div>
                                                    <p className="font-semibold text-sm truncate">{p.name}</p>
                                                    <p className="text-xs text-muted-foreground truncate">{p.technicalName}</p>
                                                </div>
                                                <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => openEditProject(p)} className="p-2 rounded-lg hover:bg-purple-500/20 text-purple-400 transition-colors"><Pencil className="w-4 h-4" /></button>
                                                    <button onClick={() => deleteProject(p.id)} className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {/* Contact Messages */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <MessageSquare className="w-5 h-5" />
                                        Contact Messages
                                        {messages.length > 0 && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">{messages.length}</span>}
                                    </CardTitle>
                                    <CardDescription>Messages received from the website contact form.</CardDescription>
                                </div>
                                <Button variant="ghost" size="sm" onClick={fetchMessages} disabled={refreshing}>
                                    <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />Refresh
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {messages.length === 0 ? (
                                <div className="text-center py-12"><User className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" /><p className="text-muted-foreground">No messages yet.</p></div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Message</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {messages.map((msg) => (
                                                <TableRow key={msg.id}>
                                                    <TableCell className="whitespace-nowrap">{new Date(msg.created_at).toLocaleDateString()}</TableCell>
                                                    <TableCell className="font-medium">{msg.name}</TableCell>
                                                    <TableCell className="text-muted-foreground">{msg.email}</TableCell>
                                                    <TableCell className="max-w-xs truncate" title={msg.message}>{msg.message}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>

            </div>
        </div>
    );
};

export default AdminDashboard;
