import { motion } from "framer-motion";
import { Link } from "wouter";
import { Navbar } from "@/components/layout/Navbar";
import { Button, Card } from "@/components/ui/core";
import { ShieldAlert, Zap, Bot, GitBranch, ChevronRight } from "lucide-react";

export default function Landing() {
  const features = [
    {
      icon: Zap,
      title: "Deep Code Analysis",
      description: "Instantly detect bugs, code smells, and anti-patterns with our advanced static analysis engine."
    },
    {
      icon: ShieldAlert,
      title: "Security Scanner",
      description: "Find vulnerabilities before they hit production. Maps to CWE and OWASP Top 10."
    },
    {
      icon: Bot,
      title: "AI Assistant",
      description: "Chat with an AI that understands your entire codebase context to help refactor and explain logic."
    },
    {
      icon: GitBranch,
      title: "CI/CD Ready",
      description: "Integrate seamlessly into your pipeline to block bad code from ever being merged."
    }
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <Navbar />
      
      {/* Background Image injected via CSS in real app or absolute positioned img */}
      <div className="absolute inset-0 z-0 opacity-40 mix-blend-screen pointer-events-none">
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
          alt="Cyber background" 
          className="w-full h-full object-cover"
        />
      </div>

      <main className="relative z-10 pt-32 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-3xl mx-auto mt-12 sm:mt-24"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-8 backdrop-blur-md">
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
            <span className="text-sm font-medium text-muted-foreground">CodeAnalyzer AI v2.0 is live</span>
          </div>
          
          <h1 className="text-5xl sm:text-7xl font-display font-extrabold tracking-tight mb-8">
            Secure Your Code With <br/>
            <span className="neon-text">Machine Intelligence</span>
          </h1>
          
          <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            Stop relying on basic linters. Our AI understands context, finds complex vulnerabilities, and helps you write cleaner, faster, more secure code.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <Button size="lg" className="w-full sm:w-auto gap-2 group">
                Analyze Your Code
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="glass" size="lg" className="w-full sm:w-auto">
                View Demo Dashboard
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-32 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature, i) => (
            <Card key={i} className="p-6 hover:-translate-y-2 transition-transform duration-300 group bg-black/40">
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-6 group-hover:border-primary/50 group-hover:shadow-[0_0_15px_rgba(139,92,246,0.2)] transition-all">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </Card>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
