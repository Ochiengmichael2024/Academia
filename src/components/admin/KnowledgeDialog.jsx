import { useEffect, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SUPPORT_CATEGORIES } from "@/lib/format";

export function KnowledgeDialog({ entry, trigger, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    question: "",
    answer: "",
    category: "General support",
    keywords: "",
  });

  useEffect(() => {
    if (open) {
      setForm({
        question: entry?.question ?? "",
        answer: entry?.answer ?? "",
        category: entry?.category ?? "General support",
        keywords: entry?.keywords ?? "",
      });
    }
  }, [open, entry]);

  async function save() {
    if (!form.question.trim() || !form.answer.trim()) {
      toast.error("A question and an answer are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        question: form.question.trim(),
        answer: form.answer.trim(),
        category: form.category,
        keywords: form.keywords.trim(),
        active: entry?.active ?? true,
      };
      if (entry?.id) await base44.entities.SupportKnowledgeBase.update(entry.id, payload);
      else await base44.entities.SupportKnowledgeBase.create(payload);
      toast.success(entry ? "Answer updated" : "Answer added");
      setOpen(false);
      onSaved?.();
    } catch {
      toast.error("Could not save that answer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal">
            {entry ? "Edit answer" : "Add an answer"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Question</Label>
            <Input
              value={form.question}
              onChange={(event) => setForm({ ...form, question: event.target.value })}
              placeholder="How do I pay the KSh 100 subscription?"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Answer</Label>
            <Textarea
              value={form.answer}
              onChange={(event) => setForm({ ...form, answer: event.target.value })}
              placeholder="Open any paper or note, tap SUBSCRIBE, then CONTINUE WITH M-PESA and enter your M-Pesa PIN."
              rows={5}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Category</Label>
              <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUPPORT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Keywords</Label>
              <Input
                value={form.keywords}
                onChange={(event) => setForm({ ...form, keywords: event.target.value })}
                placeholder="mpesa, pay, subscribe"
              />
            </div>
          </div>
          <Button onClick={save} disabled={saving} className="h-11 w-full rounded-xl">
            {saving ? "Saving..." : entry ? "Save changes" : "Add answer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}