"""Hermes Evolution Service — 以「人工校正」為觸發點的技能演化服務。

端點：
  POST /evolve  {agent_id, trigger}  -> 排入背景演化任務
  GET  /drafts/{agent_id}            -> 列出待審核的 SKILL 草稿
  POST /drafts/{agent_id}/adopt      -> 採用草稿（覆寫正式 SKILL.md）
  POST /drafts/{agent_id}/reject     -> 拒絕草稿

演化只寫草稿，不自動部署；人工審核後才覆寫正式 SKILL.md。
"""
import os
import uuid
import json
import logging
from typing import List, Optional

from fastapi import FastAPI, BackgroundTasks, HTTPException
from pydantic import BaseModel
import httpx

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("hermes-evolve")

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_SERVICE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
MIN_CORRECTIONS = int(os.getenv("MIN_CORRECTIONS", "5"))
HERMES_HOME = os.getenv("HERMES_HOME", os.path.expanduser("~/.openbot/workspace/order-assistant"))

app = FastAPI(title="Hermes Evolution Service", version="0.1.0")

# ---------- Supabase helpers ----------
def sb_headers():
    return {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
        "Content-Type": "application/json",
    }

def fetch_unprocessed_corrections(agent_id: str) -> List[dict]:
    url = f"{SUPABASE_URL}/rest/v1/agent_corrections"
    params = {
        "agent_id": f"eq.{agent_id}",
        "evolved": "eq.false",
        "select": "id,user_input,agent_preview,human_final,diff,correction_type,skill_version",
        "order": "created_at.asc",
        "limit": "50",
    }
    r = httpx.get(url, headers=sb_headers(), params=params, timeout=30)
    r.raise_for_status()
    return r.json()

def mark_evolved(ids: List[str], batch_id: str):
    url = f"{SUPABASE_URL}/rest/v1/rpc/mark_corrections_evolved"
    r = httpx.post(url, headers=sb_headers(),
                   json={"p_ids": ids, "p_batch_id": batch_id}, timeout=30)
    r.raise_for_status()
    return r.json()

# ---------- Eval metric ----------
def order_accuracy_metric(example: dict, prediction: dict) -> float:
    """比對品項 SKU、數量、單價、店家；全部一致回 1.0，否則 0.0。"""
    if prediction.get("store") != example.get("expected", {}).get("store"):
        return 0.0
    p_items = prediction.get("items", [])
    e_items = example.get("expected", {}).get("items", [])
    if len(p_items) != len(e_items):
        return 0.0
    for p, e in zip(p_items, e_items):
        if p.get("sku") != e.get("sku"):
            return 0.0
        if p.get("qty") != e.get("qty"):
            return 0.0
        if p.get("price") != e.get("price"):
            return 0.0
    return 1.0

# ---------- DSPy module for order parsing ----------
import dspy

class OrderParseSignature(dspy.Signature):
    """Parse a natural-language order request into structured JSON."""
    user_input: str = dspy.InputField(desc="使用者的自然語言訂單需求")
    store: str = dspy.OutputField(desc="店家代碼或名稱")
    items: str = dspy.OutputField(desc="JSON array of {sku, qty, price}")

class OrderParser(dspy.Module):
    def __init__(self):
        super().__init__()
        self.parse = dspy.ChainOfThought(OrderParseSignature)

    def forward(self, user_input):
        return self.parse(user_input=user_input)

def make_metric(corrections):
    """GEPA feedback metric: returns score + feedback text."""
    def metric(example, prediction, trace=None):
        try:
            pred_items = json.loads(prediction.items) if isinstance(prediction.items, str) else prediction.items
        except Exception:
            return dspy.Prediction(score=0.0, feedback="items 不是合法 JSON")
        # find matching correction
        gold = example.get("gold", {})
        if prediction.store != gold.get("store"):
            return dspy.Prediction(score=0.0, feedback=f"店家錯誤：預測 {prediction.store}，正確 {gold.get('store')}")
        p_items = pred_items if isinstance(pred_items, list) else []
        g_items = gold.get("items", [])
        if len(p_items) != len(g_items):
            return dspy.Prediction(score=0.0, feedback=f"品項數量不符：預測 {len(p_items)}，正確 {len(g_items)}")
        for p, g in zip(p_items, g_items):
            if p.get("sku") != g.get("sku"):
                return dspy.Prediction(score=0.0, feedback=f"SKU 不符：預測 {p.get('sku')}，正確 {g.get('sku')}")
            if p.get("qty") != g.get("qty"):
                return dspy.Prediction(score=0.0, feedback=f"數量不符：預測 {p.get('qty')}，正確 {g.get('qty')}")
            if p.get("price") != g.get("price"):
                return dspy.Prediction(score=0.0, feedback=f"單價不符：預測 {p.get('price')}，正確 {g.get('price')}")
        return dspy.Prediction(score=1.0, feedback="完全正確")
    return metric

# ---------- Evolution ----------
class EvolveRequest(BaseModel):
    agent_id: str = "order-assistant"
    trigger: str = "correction"

def run_evolution(agent_id: str):
    log.info("evolution started for %s", agent_id)
    corrections = fetch_unprocessed_corrections(agent_id)
    if len(corrections) < MIN_CORRECTIONS:
        log.info("not enough corrections (%d < %d), skip", len(corrections), MIN_CORRECTIONS)
        return

    # Configure LM (OpenAI-compatible; set OPENAI_API_KEY or LLM_API_KEY)
    lm_model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    api_key = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY")
    if not api_key:
        log.error("no LLM API key set (LLM_API_KEY / OPENAI_API_KEY), abort evolution")
        return

    lm = dspy.LM(f"openai/{lm_model}", api_key=api_key)
    dspy.configure(lm=lm)

    # Build training set from corrections
    trainset = []
    for c in corrections:
        final = c.get("human_final", {})
        trainset.append(dspy.Example(
            user_input=c["user_input"],
            gold=final,
        ).with_inputs("user_input"))

    # GEPA reflection LM
    reflection_lm = dspy.LM(f"openai/{lm_model}", api_key=api_key)

    parser = OrderParser()
    metric = make_metric(corrections)

    try:
        optimizer = dspy.GEPA(
            metric=metric,
            auto="light",
            reflection_lm=reflection_lm,
            max_metric_calls=50,
        )
        optimized = optimizer.compile(parser, trainset=trainset)
    except Exception as e:
        log.error("GEPA optimization failed: %s", e)
        return

    # Extract optimized instruction
    try:
        optimized_instruction = optimized.parse.signature.instructions
    except Exception:
        optimized_instruction = str(optimized)

    new_skill_md = (
        f"# SKILL draft (from {len(corrections)} corrections)\\n\\n"
        f"## Optimized instruction\\n\\n{optimized_instruction}\\n\\n"
        f"## Source corrections\\n\\n"
        + "\\n".join(f"- {c['id']}: {c['user_input'][:80]}" for c in corrections)
    )

    batch_id = str(uuid.uuid4())
    draft_path = os.path.join(HERMES_HOME, "skills", "order-creation", "SKILL.draft.md")
    os.makedirs(os.path.dirname(draft_path), exist_ok=True)
    with open(draft_path, "w", encoding="utf-8") as f:
        f.write(new_skill_md)

    mark_evolved([c["id"] for c in corrections], batch_id)
    log.info("draft written to %s (batch %s)", draft_path, batch_id)

@app.post("/evolve")
def evolve(req: EvolveRequest, bg: BackgroundTasks):
    bg.add_task(run_evolution, req.agent_id)
    return {"status": "queued", "agent_id": req.agent_id}

class EvalRequest(BaseModel):
    examples: List[dict]
    predictions: List[dict]

@app.post("/eval")
def eval_endpoint(req: EvalRequest):
    if len(req.examples) != len(req.predictions):
        raise HTTPException(status_code=400, detail="examples and predictions length mismatch")
    scores = [order_accuracy_metric(e, p) for e, p in zip(req.examples, req.predictions)]
    avg = sum(scores) / len(scores) if scores else 0.0
    return {"scores": scores, "accuracy": avg, "count": len(scores)}

@app.get("/drafts/{agent_id}")
def list_drafts(agent_id: str):
    draft_path = os.path.join(HERMES_HOME, "skills", "order-creation", "SKILL.draft.md")
    if not os.path.exists(draft_path):
        return {"agent_id": agent_id, "draft": None}
    with open(draft_path, "r", encoding="utf-8") as f:
        return {"agent_id": agent_id, "draft": f.read()}

class AdoptRequest(BaseModel):
    agent_id: str = "order-assistant"

@app.post("/drafts/{agent_id}/adopt")
def adopt_draft(agent_id: str, req: AdoptRequest):
    draft_path = os.path.join(HERMES_HOME, "skills", "order-creation", "SKILL.draft.md")
    skill_path = os.path.join(HERMES_HOME, "skills", "order-creation", "SKILL.md")
    if not os.path.exists(draft_path):
        raise HTTPException(status_code=404, detail="no draft found")
    with open(draft_path, "r", encoding="utf-8") as f:
        content = f.read()
    os.makedirs(os.path.dirname(skill_path), exist_ok=True)
    with open(skill_path, "w", encoding="utf-8") as f:
        f.write(content)
    os.remove(draft_path)
    return {"status": "adopted", "path": skill_path}

@app.post("/drafts/{agent_id}/reject")
def reject_draft(agent_id: str):
    draft_path = os.path.join(HERMES_HOME, "skills", "order-creation", "SKILL.draft.md")
    if os.path.exists(draft_path):
        os.remove(draft_path)
    return {"status": "rejected"}

@app.get("/health")
def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)