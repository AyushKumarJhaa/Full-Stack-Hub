import { useState, useRef, useEffect } from "react";
import { useListProjects, useAiChat } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, Button, Input } from "@/components/ui/core";
import { Bot, User as UserIcon, Send, Code2, Loader2 } from "lucide-react";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AIAssistant() {
  const { apiConfig } = useAuth();
  const { data: projects } = useListProjects({ request: apiConfig.request });
  const [selectedProjectId, setSelectedProjectId] = useState<number | "">("");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your CodeAnalyzer AI. Select a project context on the left or just ask me general coding questions." }
  ]);
  
  const chatMutation = useAiChat({ request: apiConfig.request });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);

    try {
      const response = await chatMutation.mutateAsync({
        data: {
          message: userMsg,
          projectId: selectedProjectId ? Number(selectedProjectId) : undefined
        }
      });
      setMessages(prev => [...prev, { role: 'assistant', content: response.message }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error analyzing that." }]);
    }
  };

  const renderContent = (content: string) => {
    // Simple parser to separate code blocks from text
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, index) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const language = match?.[1] || 'javascript';
        const code = match?.[2] || part.replace(/```/g, '');
        return (
          <div key={index} className="my-4 rounded-xl overflow-hidden border border-white/10 shadow-lg">
            <div className="bg-black/80 px-4 py-1 text-xs text-muted-foreground border-b border-white/5">{language}</div>
            <SyntaxHighlighter language={language} style={vscDarkPlus} customStyle={{ margin: 0, background: '#0a0a0f' }}>
              {code.trim()}
            </SyntaxHighlighter>
          </div>
        );
      }
      return <p key={index} className="whitespace-pre-wrap leading-relaxed">{part}</p>;
    });
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <main className="flex-1 ml-64 flex h-screen overflow-hidden">
        
        {/* Context Sidebar */}
        <div className="w-64 border-r border-white/5 bg-card/30 flex flex-col p-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Project Context</h3>
          <select 
            className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value as number | "")}
          >
            <option value="">General Chat (No Context)</option>
            {projects?.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          
          {selectedProjectId && (
            <div className="mt-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
              <Code2 className="w-5 h-5 text-primary mb-2" />
              <p className="text-xs text-primary/80">AI has access to the codebase and analysis results for this project.</p>
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col relative">
          {/* Background element */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/5 via-background to-background pointer-events-none opacity-50" />
          
          <div className="flex-1 overflow-y-auto p-6 space-y-6 relative z-10">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${
                  msg.role === 'user' ? 'bg-accent/20 text-accent border border-accent/30' : 'bg-primary/20 text-primary border border-primary/30'
                }`}>
                  {msg.role === 'user' ? <UserIcon className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                <Card className={`max-w-[80%] p-4 ${msg.role === 'user' ? 'bg-accent/10 border-accent/20' : 'bg-card border-white/5'}`}>
                  {renderContent(msg.content)}
                </Card>
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary border border-primary/30 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <Card className="p-4 bg-card border-white/5 flex items-center gap-3">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground animate-pulse">Analyzing codebase...</span>
                </Card>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-white/5 bg-background/80 backdrop-blur-xl relative z-10">
            <form onSubmit={handleSend} className="max-w-4xl mx-auto flex gap-3">
              <Input 
                className="flex-1 bg-black/60 border-white/10 text-base"
                placeholder="Ask about security flaws, refactoring, or code logic..."
                value={input}
                onChange={e => setInput(e.target.value)}
                disabled={chatMutation.isPending}
              />
              <Button type="submit" size="icon" disabled={!input.trim() || chatMutation.isPending}>
                <Send className="w-5 h-5" />
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
