import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { FolderGit2 } from "lucide-react";
import { mockRepositories, type Repository } from "@/lib/mock-data";

export default function Repositories() {
  const [repos, setRepos] = useState<Repository[]>(mockRepositories);

  const toggleRepo = (id: string) => {
    setRepos((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Repositories</h1>
        <p className="text-muted-foreground mt-1">Manage which repositories are monitored.</p>
      </div>

      <div className="grid gap-4">
        {repos.map((repo, i) => (
          <motion.div key={repo.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className={repo.enabled ? "" : "opacity-60"}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FolderGit2 className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-foreground">{repo.fullName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs">{repo.language}</Badge>
                        {repo.lastReviewDate && (
                          <span className="text-xs text-muted-foreground">
                            Last reviewed {new Date(repo.lastReviewDate).toLocaleDateString()}
                          </span>
                        )}
                        {repo.issueCount > 0 && (
                          <span className="text-xs text-muted-foreground">· {repo.issueCount} issues</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Switch checked={repo.enabled} onCheckedChange={() => toggleRepo(repo.id)} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
