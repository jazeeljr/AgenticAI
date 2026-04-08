import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Check } from "lucide-react";

const categories = [
  { key: "bugs", label: "Bug Detection", desc: "Null refs, off-by-one, race conditions" },
  { key: "security", label: "Security Vulnerabilities", desc: "SQL injection, XSS, hardcoded secrets" },
  { key: "smells", label: "Code Smells", desc: "Long functions, deep nesting, duplication" },
  { key: "architecture", label: "Architecture", desc: "Design patterns, separation of concerns" },
];

export default function SettingsPage() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    bugs: true, security: true, smells: true, architecture: false,
  });
  const [threshold, setThreshold] = useState([75]);
  const [customRules, setCustomRules] = useState('{\n  "max_function_length": 50,\n  "require_error_handling": true\n}');
  const [copied, setCopied] = useState(false);
  const webhookUrl = "https://your-app.supabase.co/functions/v1/webhook-github";

  const copyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure your analysis preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Analysis Categories</CardTitle>
          <CardDescription>Toggle which types of issues to check for.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {categories.map((cat) => (
            <div key={cat.key} className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium text-foreground">{cat.label}</Label>
                <p className="text-xs text-muted-foreground">{cat.desc}</p>
              </div>
              <Switch checked={enabled[cat.key]} onCheckedChange={(v) => setEnabled((p) => ({ ...p, [cat.key]: v }))} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Confidence Threshold</CardTitle>
          <CardDescription>Only show issues above this confidence level.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Slider value={threshold} onValueChange={setThreshold} min={0} max={100} step={5} />
            <p className="text-sm text-muted-foreground text-right">{threshold[0]}%</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Custom Rules</CardTitle>
          <CardDescription>Add team-specific rules in JSON format.</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea value={customRules} onChange={(e) => setCustomRules(e.target.value)} className="font-mono text-sm min-h-[120px]" />
          <Button className="mt-3" size="sm">Save Rules</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Webhook URL</CardTitle>
          <CardDescription>Use this URL for manual GitHub webhook setup.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Input value={webhookUrl} readOnly className="font-mono text-sm" />
            <Button variant="outline" size="icon" onClick={copyWebhook}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
