import { useListProjects, useDeleteProject } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, Button, Badge } from "@/components/ui/core";
import { formatScore, getScoreColor } from "@/lib/utils";
import { Link } from "wouter";
import { FolderGit2, Trash2, ExternalLink, Plus } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Projects() {
  const { apiConfig } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: projects, isLoading } = useListProjects({ request: apiConfig.request });
  const deleteMutation = useDeleteProject({ 
    request: apiConfig.request,
    mutation: {
      onSuccess: () => {
        toast({ title: "Project deleted" });
        queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      }
    }
  });

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    if(confirm("Are you sure you want to delete this project?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <header className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-display font-bold">My Projects</h1>
              <p className="text-muted-foreground mt-1">Manage your scanned repositories</p>
            </div>
            <Link href="/analyze">
              <Button className="gap-2"><Plus className="w-4 h-4"/> Add Project</Button>
            </Link>
          </header>

          {isLoading ? (
            <div className="flex justify-center p-12"><div className="animate-pulse w-8 h-8 bg-primary rounded-full" /></div>
          ) : projects?.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-white/10">
              <FolderGit2 className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">No projects found</h3>
              <p className="text-muted-foreground mb-6">You haven't analyzed any code yet.</p>
              <Link href="/analyze"><Button>Start First Analysis</Button></Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects?.map(project => (
                <Link key={project.id} href={`/results/${project.id}`}>
                  <Card className="h-full hover:-translate-y-1 transition-transform duration-300 cursor-pointer group">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                          <FolderGit2 className="w-5 h-5 text-primary" />
                        </div>
                        <Badge variant="outline" className={project.status === 'completed' ? 'border-success/30 text-success' : 'border-warning/30 text-warning'}>
                          {project.status}
                        </Badge>
                      </div>
                      
                      <h3 className="text-lg font-bold mb-1 group-hover:text-primary transition-colors truncate" title={project.name}>{project.name}</h3>
                      <p className="text-sm text-muted-foreground mb-4">{project.language || 'Multiple'} • {project.sourceType}</p>
                      
                      <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground">Quality Score</p>
                          <p className={`text-xl font-bold ${getScoreColor(project.qualityScore || 0)}`}>{formatScore(project.qualityScore)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{format(new Date(project.updatedAt), 'MMM d, yyyy')}</span>
                          <button 
                            onClick={(e) => handleDelete(project.id, e)}
                            className="p-2 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors ml-2"
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
