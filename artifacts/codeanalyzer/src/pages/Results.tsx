import { useRoute } from "wouter";
import { useGetProject, useGetAnalysisResults } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from "@/components/ui/core";
import { getScoreColor, getSeverityColor } from "@/lib/utils";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { ShieldAlert, AlertCircle, CheckCircle2, MessageSquare, Download, Code2, Info, Activity } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Results() {
  const [, params] = useRoute("/results/:id");
  const projectId = parseInt(params?.id || "0");
  const { apiConfig } = useAuth();

  const { data: project, isLoading: projectLoading } = useGetProject(projectId, { request: apiConfig.request });
  const { data: analysis, isLoading: analysisLoading } = useGetAnalysisResults(projectId, { 
    request: apiConfig.request,
    query: {
      refetchInterval: project?.status === 'analyzing' ? 2000 : false // Poll if analyzing
    }
  });

  if (projectLoading || analysisLoading || project?.status === 'analyzing') {
    return (
      <div className="min-h-screen bg-background flex">
        <Sidebar />
        <main className="flex-1 ml-64 p-8 flex flex-col items-center justify-center">
          <div className="w-24 h-24 relative mb-6">
            <div className="absolute inset-0 border-4 border-white/10 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <div className="absolute inset-0 border-4 border-accent border-l-transparent rounded-full animate-[spin_1.5s_reverse_infinite] opacity-50"></div>
          </div>
          <h2 className="text-2xl font-display font-bold neon-text animate-pulse">Analyzing Code...</h2>
          <p className="text-muted-foreground mt-2">Running deep security and quality scans</p>
        </main>
      </div>
    );
  }

  if (!analysis) return <div className="ml-64 p-8 text-center">Analysis not found.</div>;

  const scoreData = [
    { name: 'Score', value: analysis.qualityScore },
    { name: 'Remaining', value: 100 - analysis.qualityScore }
  ];
  
  const scoreColorStr = analysis.qualityScore >= 80 ? '#10B981' : analysis.qualityScore >= 60 ? '#F59E0B' : '#EF4444';

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <header className="flex justify-between items-start mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-display font-bold">{project?.name}</h1>
                <Badge variant="outline" className="border-primary/50 text-primary bg-primary/10">
                  {project?.language || 'Unknown'}
                </Badge>
              </div>
              <p className="text-muted-foreground">Analysis completed • {analysis.linesOfCode} lines of code scanned</p>
            </div>
            <div className="flex gap-3">
              <Link href="/ai">
                <Button variant="outline" className="gap-2 border-primary/50 text-primary hover:bg-primary/10">
                  <MessageSquare className="w-4 h-4" /> Discuss with AI
                </Button>
              </Link>
              <Button variant="glass" className="gap-2">
                <Download className="w-4 h-4" /> PDF Report
              </Button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
            {/* Big Gauge */}
            <Card className="lg:col-span-1 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-card to-black">
              <div className="relative w-48 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={scoreData}
                      cx="50%"
                      cy="50%"
                      startAngle={180}
                      endAngle={0}
                      innerRadius={60}
                      outerRadius={80}
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell fill={scoreColorStr} style={{ filter: `drop-shadow(0px 0px 8px ${scoreColorStr})` }} />
                      <Cell fill="rgba(255,255,255,0.05)" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center -mt-8">
                  <span className={`text-5xl font-display font-bold ${getScoreColor(analysis.qualityScore)}`}>
                    {analysis.qualityScore}
                  </span>
                  <span className="text-xs text-muted-foreground uppercase tracking-widest mt-1">Quality</span>
                </div>
              </div>
            </Card>

            {/* Sub Scores */}
            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: "Security", score: analysis.securityScore, icon: ShieldAlert },
                { label: "Maintainability", score: analysis.maintainabilityScore, icon: Code2 },
                { label: "Performance", score: analysis.performanceScore, icon: Activity }
              ].map((metric, i) => (
                <Card key={i} className="flex flex-col justify-between p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center">
                      <metric.icon className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <span className={`text-2xl font-bold ${getScoreColor(metric.score)}`}>{metric.score}</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">{metric.label}</h4>
                    <div className="w-full h-1.5 bg-white/5 rounded-full mt-2 overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-1000" 
                        style={{ width: `${metric.score}%`, backgroundColor: metric.score >= 80 ? '#10B981' : metric.score >= 60 ? '#F59E0B' : '#EF4444' }} 
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <h3 className="text-xl font-display font-bold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-warning" /> Identified Issues
              </h3>
              
              {analysis.issues?.length === 0 ? (
                <Card className="p-8 text-center border-success/20 bg-success/5">
                  <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
                  <h4 className="text-lg font-medium text-success">Clean Code!</h4>
                  <p className="text-success/80 text-sm">No significant issues found in this analysis.</p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {analysis.issues?.map((issue, i) => (
                    <motion.div 
                      initial={{ opacity: 0, x: -20 }} 
                      animate={{ opacity: 1, x: 0 }} 
                      transition={{ delay: i * 0.1 }}
                      key={issue.id}
                    >
                      <Card className="overflow-hidden border-l-4" style={{ borderLeftColor: issue.severity === 'critical' ? '#EF4444' : issue.severity === 'high' ? '#F97316' : issue.severity === 'medium' ? '#F59E0B' : '#3B82F6' }}>
                        <div className="p-5">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-3">
                              <Badge className={getSeverityColor(issue.severity)}>{issue.severity.toUpperCase()}</Badge>
                              <span className="text-sm font-mono text-muted-foreground bg-black/50 px-2 py-0.5 rounded">Line {issue.line}</span>
                            </div>
                            <Badge variant="outline">{issue.type}</Badge>
                          </div>
                          <h4 className="text-lg font-semibold mt-3 mb-2">{issue.message}</h4>
                          <p className="text-sm text-muted-foreground mb-4">{issue.description}</p>
                          
                          {issue.code && (
                            <div className="bg-black/80 rounded-lg p-4 font-mono text-sm overflow-x-auto border border-white/5 mb-4">
                              <code className="text-red-400">{issue.code}</code>
                            </div>
                          )}
                          
                          {issue.suggestion && (
                            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex gap-3">
                              <Info className="w-5 h-5 text-primary shrink-0" />
                              <p className="text-sm text-primary-foreground/90">{issue.suggestion}</p>
                            </div>
                          )}
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-destructive" /> Security Vulnerabilities
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.securityVulnerabilities?.length === 0 ? (
                    <p className="text-sm text-success flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" /> No vulnerabilities detected
                    </p>
                  ) : (
                    analysis.securityVulnerabilities?.map(vuln => (
                      <div key={vuln.id} className="p-4 rounded-xl bg-destructive/10 border border-destructive/20">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="destructive">{vuln.severity}</Badge>
                          {vuln.cwe && <span className="text-xs font-mono text-destructive-foreground">{vuln.cwe}</span>}
                        </div>
                        <h5 className="font-semibold text-destructive-foreground mb-1">{vuln.title}</h5>
                        <p className="text-xs text-destructive-foreground/80">{vuln.description}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>AI Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {analysis.summary}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
