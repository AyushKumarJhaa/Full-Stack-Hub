import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardHeader, CardTitle, CardContent, Badge } from "@/components/ui/core";
import { CheckCircle2, CircleDashed, GitCommit, PlayCircle, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function CICD() {
  const stages = [
    { name: "Code Checkout", status: "success", time: "12s" },
    { name: "Build Dependencies", status: "success", time: "45s" },
    { name: "Unit Tests", status: "success", time: "1m 20s" },
    { name: "CodeAnalyzer AI Gate", status: "running", time: "Running..." },
    { name: "Deploy to Staging", status: "pending", time: "-" },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-4xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-display font-bold flex items-center gap-3">
              <GitCommit className="w-8 h-8 text-primary" /> CI/CD Pipeline
            </h1>
            <p className="text-muted-foreground mt-2">Live view of integration with your repository workflows.</p>
          </header>

          <Card className="border-primary/20 shadow-[0_0_30px_rgba(139,92,246,0.1)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-success via-primary to-background" />
            <CardHeader className="border-b border-white/5 bg-black/40">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-lg">PR #142: Authentication Refactor</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">Triggered by @hacker_one • 5 minutes ago</p>
                </div>
                <Badge variant="outline" className="border-primary/50 text-primary bg-primary/10 animate-pulse">
                  IN PROGRESS
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-8">
              <div className="relative">
                {/* Connecting Line */}
                <div className="absolute left-6 top-8 bottom-8 w-px bg-white/10" />
                
                <div className="space-y-8 relative z-10">
                  {stages.map((stage, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.2 }}
                      className="flex items-center gap-6"
                    >
                      <div className="w-12 h-12 rounded-full bg-background border-2 border-white/5 flex items-center justify-center shrink-0 z-10 shadow-lg">
                        {stage.status === 'success' && <CheckCircle2 className="w-6 h-6 text-success" />}
                        {stage.status === 'running' && <Loader2 className="w-6 h-6 text-primary animate-spin" />}
                        {stage.status === 'pending' && <CircleDashed className="w-6 h-6 text-muted-foreground" />}
                      </div>
                      
                      <Card className={`flex-1 p-4 flex justify-between items-center ${stage.status === 'running' ? 'border-primary/50 bg-primary/5 shadow-[0_0_15px_rgba(139,92,246,0.2)]' : 'border-white/5'}`}>
                        <div>
                          <h4 className={`font-semibold ${stage.status === 'pending' ? 'text-muted-foreground' : 'text-foreground'}`}>
                            {stage.name}
                          </h4>
                          {stage.status === 'running' && (
                            <p className="text-xs text-primary mt-1 flex items-center gap-1">
                              <PlayCircle className="w-3 h-3" /> Scanning for vulnerabilities...
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-mono text-muted-foreground">{stage.time}</span>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
