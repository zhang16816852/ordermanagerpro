import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface Correction {
  id: string;
  created_at: string;
  agent_id: string;
  user_input: string;
  agent_preview: any;
  human_final: any;
  diff: any;
  correction_type: string;
  corrected_by: string | null;
  skill_version: string | null;
  evolved: boolean;
  evolved_at: string | null;
  evolution_batch_id: string | null;
}

export default function AgentCorrectionsPage() {
  const qc = useQueryClient();
  const [showEvolved, setShowEvolved] = useState(false);

  const { data: corrections = [], isLoading } = useQuery<Correction[]>({
    queryKey: ["agent-corrections", showEvolved],
    queryFn: async () => {
      let q = (supabase as any)
        .from("agent_corrections")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!showEvolved) q = q.eq("evolved", false);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Correction[];
    },
  });

  const markEvolved = useMutation({
    mutationFn: async (ids: string[]) => {
      const { data, error } = await (supabase as any).rpc("mark_corrections_evolved", { p_ids: ids });
      if (error) throw error;
      if (data?.ok === false) throw new Error(data.reason);
      return data;
    },
    onSuccess: (d) => {
      toast.success(`已標記 ${d.updated} 筆為已演化`);
      qc.invalidateQueries({ queryKey: ["agent-corrections"] });
    },
    onError: (e: any) => toast.error(e.message ?? "標記失敗"),
  });

  const unprocessed = corrections.filter((c) => !c.evolved);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">助手校正紀錄</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowEvolved((v) => !v)}>
            {showEvolved ? "隱藏已演化" : "顯示已演化"}
          </Button>
          {unprocessed.length >= 5 && (
            <Button
              onClick={() => markEvolved.mutate(unprocessed.map((c) => c.id))}
              disabled={markEvolved.isPending}
            >
              標記全部為已演化 ({unprocessed.length})
            </Button>
          )}
        </div>
      </div>

      {isLoading && <p className="text-muted-foreground">載入中…</p>}

      <div className="space-y-4">
        {corrections.map((c) => (
          <Card key={c.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  {new Date(c.created_at).toLocaleString("zh-TW")}
                </CardTitle>
                <div className="flex gap-2">
                  <Badge variant="secondary">{c.correction_type}</Badge>
                  {c.evolved && <Badge variant="outline">已演化</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>
                <span className="font-semibold">使用者輸入：</span>
                <span className="text-muted-foreground">{c.user_input}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="font-semibold mb-1">Agent 預覽</div>
                  <pre className="bg-muted rounded p-2 text-xs overflow-auto max-h-40">
                    {JSON.stringify(c.agent_preview, null, 2)}
                  </pre>
                </div>
                <div>
                  <div className="font-semibold mb-1">人類修正</div>
                  <pre className="bg-muted rounded p-2 text-xs overflow-auto max-h-40">
                    {JSON.stringify(c.human_final, null, 2)}
                  </pre>
                </div>
              </div>
              {c.diff && Object.keys(c.diff).length > 0 && (
                <div>
                  <div className="font-semibold mb-1">差異</div>
                  <pre className="bg-muted rounded p-2 text-xs overflow-auto max-h-32">
                    {JSON.stringify(c.diff, null, 2)}
                  </pre>
                </div>
              )}
              {c.skill_version && (
                <div className="text-xs text-muted-foreground">Skill 版本：{c.skill_version}</div>
              )}
            </CardContent>
          </Card>
        ))}
        {!isLoading && corrections.length === 0 && (
          <p className="text-muted-foreground">尚無校正紀錄。</p>
        )}
      </div>
    </div>
  );
}