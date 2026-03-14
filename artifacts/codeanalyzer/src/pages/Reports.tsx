import { useListReports } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, Button, Badge } from "@/components/ui/core";
import { getScoreColor } from "@/lib/utils";
import { FileText, Download, ShieldAlert, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";

export default function Reports() {
  const { apiConfig } = useAuth();
  const { data: reports, isLoading } = useListReports({ request: apiConfig.request });

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-5xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-display font-bold">Analysis Reports</h1>
            <p className="text-muted-foreground mt-1">Generated compliance and security summaries</p>
          </header>

          <Card className="bg-card/50">
            <div className="p-6">
              {isLoading ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <div key={i} className="h-20 bg-white/5 animate-pulse rounded-xl" />)}
                </div>
              ) : reports?.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No reports generated yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-6 py-4 rounded-tl-xl">Project</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4 text-center">Quality</th>
                        <th className="px-6 py-4 text-center">Issues</th>
                        <th className="px-6 py-4 text-center">Vulns</th>
                        <th className="px-6 py-4 rounded-tr-xl text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports?.map((report) => (
                        <tr key={report.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4 font-medium text-foreground">
                            {report.projectName}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {format(new Date(report.generatedAt), 'MMM d, yyyy HH:mm')}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`font-bold ${getScoreColor(report.qualityScore)}`}>
                              {report.qualityScore}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <Badge variant="outline" className="border-warning/30 text-warning gap-1">
                              <AlertCircle className="w-3 h-3" /> {report.issueCount}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <Badge variant="outline" className={report.vulnerabilityCount > 0 ? "border-destructive/30 text-destructive gap-1" : "border-success/30 text-success gap-1"}>
                              <ShieldAlert className="w-3 h-3" /> {report.vulnerabilityCount}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <Link href={`/results/${report.projectId}`}>
                                <Button variant="ghost" size="sm">View</Button>
                              </Link>
                              <Button variant="outline" size="sm" className="gap-2 text-primary border-primary/20 hover:bg-primary/10">
                                <Download className="w-4 h-4" /> PDF
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
