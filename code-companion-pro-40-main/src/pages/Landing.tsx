import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { GitBranch, Shield, Zap, Brain, ArrowRight, Github, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

const features = [
  { icon: Brain, title: "AI-Powered Analysis", description: "Deep code understanding with contextual suggestions, not just linting rules." },
  { icon: Shield, title: "Security Scanning", description: "Detect SQL injection, XSS, hardcoded secrets, and insecure API patterns." },
  { icon: Zap, title: "Instant Feedback", description: "Automated inline comments on every PR within minutes, not hours." },
  { icon: GitBranch, title: "GitHub Native", description: "Seamless integration — just install and go. Works with your existing workflow." },
];

const stats = [
  { value: "10K+", label: "PRs Reviewed" },
  { value: "50K+", label: "Issues Caught" },
  { value: "98%", label: "Accuracy" },
  { value: "<2min", label: "Avg Response" },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <GitBranch className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-lg text-foreground">CodePilot</span>
          </div>
          <Button onClick={() => navigate("/dashboard")} className="gap-2">
            <Github className="h-4 w-4" />
            Connect GitHub
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto px-4 pt-24 pb-20 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-1.5 text-sm text-muted-foreground mb-6">
            <Zap className="h-3.5 w-3.5 text-severity-warning" />
            AI-powered code reviews for every pull request
          </div>
          <h1 className="font-heading text-5xl md:text-6xl font-bold tracking-tight text-foreground max-w-3xl mx-auto leading-tight">
            Your AI Code Review
            <span className="text-primary"> Co-Pilot</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Catch bugs, security vulnerabilities, and code smells before they reach production. 
            Automated, intelligent reviews on every pull request.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" onClick={() => navigate("/dashboard")} className="gap-2 h-12 px-8 text-base">
              <Github className="h-5 w-5" />
              Get Started with GitHub
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="border-y border-border bg-muted/50">
        <div className="container mx-auto px-4 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="text-center">
              <div className="text-3xl font-bold text-foreground">{stat.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-24">
        <h2 className="font-heading text-3xl font-bold text-center text-foreground mb-4">Everything you need for better code</h2>
        <p className="text-center text-muted-foreground mb-16 max-w-xl mx-auto">Comprehensive analysis that goes beyond simple linting.</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
              className="rounded-xl border border-border bg-card p-6 hover:shadow-md transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border bg-muted/30 py-24">
        <div className="container mx-auto px-4">
          <h2 className="font-heading text-3xl font-bold text-center text-foreground mb-16">How it works</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-3xl mx-auto">
            {[
              { step: "1", title: "Connect", desc: "Link your GitHub repos with one click." },
              { step: "2", title: "Push", desc: "Open a PR as usual. We detect it automatically." },
              { step: "3", title: "Review", desc: "Get AI-powered inline comments in minutes." },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="h-12 w-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto text-lg font-bold mb-4">
                  {item.step}
                </div>
                <h3 className="font-heading font-semibold text-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-24 text-center">
        <h2 className="font-heading text-3xl font-bold text-foreground mb-4">Ready to ship better code?</h2>
        <p className="text-muted-foreground mb-8">Start catching issues before your reviewers do.</p>
        <Button size="lg" onClick={() => navigate("/dashboard")} className="gap-2 h-12 px-8">
          <CheckCircle className="h-5 w-5" /> Start Free
        </Button>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-primary flex items-center justify-center">
              <GitBranch className="h-3 w-3 text-primary-foreground" />
            </div>
            CodePilot
          </div>
          <span>© 2024 CodePilot. Ship with confidence.</span>
        </div>
      </footer>
    </div>
  );
}
