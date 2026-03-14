import { useListProjects, useListReports } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from "@/components/ui/core";
import { formatScore, getScoreColor } from "@/lib/utils";
import { Link } from "wouter";
import { Plus, UploadCloud, FileText, ShieldAlert, Activity, Code2, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function Dashboard() {
  const { apiConfig, user } = useAuth();
  
  const { data: projects, isLoading: projectsLoading } = useListProjects({ request: apiConfig.request });
  const { data: reports, isLoading: reportsLoading } = useListReports({ request: apiConfig.request });

  const totalProjects = projects?.length || 0;
  const avgScore = projects?.length 
    ? Math.round(projects.reduce((acc, p) => acc + (p.qualityScore || 0), 0) / projects.length)
    : 0;
  const totalIssues = reports?.reduce((acc, r) => acc + (r.issueCount || 0), 0) || 0;

  if (projectsLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div></div>;

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <header className="flex justify-between items-center mb-10">
            <div>
              <h1 className="text-3xl font-display font-bold">Welcome back, {user?.username}</h1>
              <p className="text-muted-foreground mt-1">Here's the status of your repositories</p>
            </div>
            <div className="flex gap-3">
              <Link href="/analyze">
                <Button className="gap-2">
                  <Plus className="w-4 h-4" /> New Analysis
                </Button>
              </Link>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                    <Code2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Total Projects</p>
                    <p className="text-2xl font-bold">{totalProjects}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
            
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-500">
                    <Activity className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Avg Quality Score</p>
                    <p className={`text-2xl font-bold ${getScoreColor(avgScore)}`}>{avgScore || 'N/A'}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-destructive/20 flex items-center justify-center text-destructive">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Issues Found</p>
                    <p className="text-2xl font-bold">{totalIssues}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center text-accent">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Reports Generated</p>
                    <p className="text-2xl font-bold">{reports?.length || 0}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Recent Projects</CardTitle>
              </CardHeader>
              <CardContent>
                {projects?.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-white/10 rounded-xl">
                    <FolderGit2 className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium">No projects yet</h3>
                    <p className="text-muted-foreground mb-4">Upload some code to get started.</p>
                    <Link href="/analyze">
                      <Button variant="outline">Analyze Code</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {projects?.slice(0, 5).map((project) => (
                      <Link key={project.id} href={`/results/${project.id}`}>
                        <div className="flex items-center justify-between p-4 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-colors cursor-pointer group">
                          <div>
                            <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">{project.name}</h4>
                            <p className="text-sm text-muted-foreground">{project.language || 'Unknown'} • {format(new Date(project.updatedAt), 'MMM d, yyyy')}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <Badge variant="outline" className={
                              project.status === 'completed' ? 'text-success border-success/30' : 
                              project.status === 'analyzing' ? 'text-warning border-warning/30 animate-pulse' : 'text-muted-foreground'
                            }>
                              {project.status.toUpperCase()}
                            </Badge>
                            <div className={`text-lg font-bold w-12 text-right ${getScoreColor(project.qualityScore || 0)}`}>
                              {formatScore(project.qualityScore)}
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-b from-card to-card/50">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/analyze">
                  <Button variant="glass" className="w-full justify-start h-14 px-4">
                    <UploadCloud className="w-5 h-5 mr-3 text-primary" />
                    Upload Local Code
                  </Button>
                </Link>
                <Link href="/analyze">
                  <Button variant="glass" className="w-full justify-start h-14 px-4">
                    <FolderGit2 className="w-5 h-5 mr-3 text-accent" />
                    Import GitHub Repo
                  </Button>
                </Link>
                <Link href="/reports">
                  <Button variant="glass" className="w-full justify-start h-14 px-4">
                    <FileText className="w-5 h-5 mr-3 text-blue-400" />
                    View All Reports
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

import { FolderGit2 } from "lucide-react";
