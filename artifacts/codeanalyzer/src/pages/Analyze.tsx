import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateProject, useAnalyzeCode } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, Button, Input, Textarea, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/core";
import { useToast } from "@/hooks/use-toast";
import { TerminalSquare, Github, Globe, UploadCloud, Loader2 } from "lucide-react";

export default function Analyze() {
  const [tab, setTab] = useState("paste");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [url, setUrl] = useState("");
  
  const [, setLocation] = useLocation();
  const { apiConfig } = useAuth();
  const { toast } = useToast();

  const createProject = useCreateProject({ request: apiConfig.request });
  const analyzeCode = useAnalyzeCode({ request: apiConfig.request });

  const [isProcessing, setIsProcessing] = useState(false);

  const handleAnalyze = async () => {
    if (!name) {
      toast({ title: "Validation Error", description: "Project name is required", variant: "destructive" });
      return;
    }

    if (tab === "paste" && !code) {
      toast({ title: "Validation Error", description: "Code content is required", variant: "destructive" });
      return;
    }

    setIsProcessing(true);
    try {
      // 1. Create Project
      const sourceType = tab === "github" ? "github" : tab === "url" ? "url" : "text";
      const projectData = {
        name,
        language,
        sourceType: sourceType as any,
        codeContent: tab === "paste" ? code : undefined,
        sourceUrl: tab !== "paste" ? url : undefined,
      };

      const project = await createProject.mutateAsync({ data: projectData });

      // 2. Trigger Analysis
      await analyzeCode.mutateAsync({
        data: {
          projectId: project.id,
          code: tab === "paste" ? code : `// Fetching from ${url}...`,
          language,
          filename: `main.${language === 'javascript' ? 'js' : language === 'typescript' ? 'ts' : 'txt'}`
        }
      });

      toast({ title: "Analysis Started", description: "Redirecting to results..." });
      setLocation(`/results/${project.id}`);
      
    } catch (error: any) {
      toast({ 
        title: "Analysis Failed", 
        description: error.message || "An error occurred", 
        variant: "destructive" 
      });
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-4xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-display font-bold">New Analysis</h1>
            <p className="text-muted-foreground mt-1">Submit your code for AI-powered security and quality scanning.</p>
          </header>

          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Project Name</label>
                <Input 
                  placeholder="e.g., Auth Service Refactor" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="mb-6 w-full grid grid-cols-4 bg-black/40">
                  <TabsTrigger value="paste"><TerminalSquare className="w-4 h-4 mr-2"/> Paste Code</TabsTrigger>
                  <TabsTrigger value="github"><Github className="w-4 h-4 mr-2"/> GitHub URL</TabsTrigger>
                  <TabsTrigger value="url"><Globe className="w-4 h-4 mr-2"/> Website URL</TabsTrigger>
                  <TabsTrigger value="upload"><UploadCloud className="w-4 h-4 mr-2"/> Upload File</TabsTrigger>
                </TabsList>

                <TabsContent value="paste">
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <label className="block text-sm font-medium mb-2">Language</label>
                        <select 
                          className="flex h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/50"
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                        >
                          <option value="javascript">JavaScript</option>
                          <option value="typescript">TypeScript</option>
                          <option value="python">Python</option>
                          <option value="java">Python</option>
                          <option value="go">Java</option>
                          <option value="rust">Go</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Source Code</label>
                      <Textarea 
                        placeholder="Paste your code here..." 
                        className="h-96 font-mono text-sm"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="github">
                  <div className="space-y-4 py-8">
                    <label className="block text-sm font-medium mb-2">Repository or File URL</label>
                    <Input 
                      placeholder="https://github.com/user/repo" 
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Public repositories only for this demo.</p>
                  </div>
                </TabsContent>

                <TabsContent value="url">
                  <div className="space-y-4 py-8">
                    <label className="block text-sm font-medium mb-2">Public File URL</label>
                    <Input 
                      placeholder="https://example.com/script.js" 
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="upload">
                  <div className="border-2 border-dashed border-white/20 rounded-2xl p-16 text-center hover:border-primary/50 transition-colors bg-black/20 cursor-pointer">
                    <UploadCloud className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium">Drag & drop your files here</p>
                    <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-8 flex justify-end">
                <Button size="lg" onClick={handleAnalyze} isLoading={isProcessing} className="w-full sm:w-auto">
                  {isProcessing ? "Analyzing..." : "Run Analysis"}
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  );
}
