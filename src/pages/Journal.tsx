import { useMemo, useRef, useState } from "react";
import { BookOpen, Download, ImagePlus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAppStore } from "@/lib/store";
import { JOURNAL_PROMPTS } from "@/lib/defaults";
import { compressImageFile } from "@/lib/imageUtils";
import { downloadFile, exportJournalCsv } from "@/lib/storage";
import type { JournalEntry, JournalPhoto } from "@/types";
import { toast } from "sonner";

const MOODS: { value: JournalEntry["mood"]; label: string }[] = [
  { value: "great", label: "Great" },
  { value: "good", label: "Good" },
  { value: "neutral", label: "Neutral" },
  { value: "low", label: "Low" },
  { value: "stressed", label: "Stressed" },
];

export const Journal = () => {
  const { state, todayKey, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useAppStore();
  const [search, setSearch] = useState("");
  const [moodFilter, setMoodFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [dateKey, setDateKey] = useState(todayKey);
  const [mood, setMood] = useState<JournalEntry["mood"]>("good");
  const [energy, setEnergy] = useState(3);
  const [productivity, setProductivity] = useState(3);
  const [tagsText, setTagsText] = useState("");
  const [photos, setPhotos] = useState<JournalPhoto[]>([]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setContent("");
    setDateKey(todayKey);
    setMood("good");
    setEnergy(3);
    setProductivity(3);
    setTagsText("");
    setPhotos([]);
    setDialogOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setDateKey(entry.dateKey);
    setMood(entry.mood);
    setEnergy(entry.energy);
    setProductivity(entry.productivity);
    setTagsText(entry.tags.join(", "));
    setPhotos(entry.photos || []);
    setDialogOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await compressImageFile(file, 720, 0.7);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setPhotos((prev) => [...prev, { id: `photo-${Date.now()}`, dataUrl: res.dataUrl }]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = () => {
    if (!content.trim() && !title.trim()) {
      toast.error("Write a title or reflection before saving.");
      return;
    }
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      title: title.trim() || "Daily Reflection",
      content: content.trim(),
      dateKey: dateKey || todayKey,
      mood,
      energy,
      productivity,
      tags,
      photos,
    };
    if (editing) {
      updateJournalEntry(editing.id, payload);
      toast.success("Journal entry updated");
    } else {
      addJournalEntry(payload);
      toast.success("Journal entry saved");
    }
    setDialogOpen(false);
  };

  const filtered = useMemo(() => {
    return state.journalEntries
      .filter((e) => {
        if (moodFilter !== "all" && e.mood !== moodFilter) return false;
        if (dateFilter && e.dateKey !== dateFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            e.title.toLowerCase().includes(q) ||
            e.content.toLowerCase().includes(q) ||
            e.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.createdAt.localeCompare(a.createdAt));
  }, [state.journalEntries, moodFilter, dateFilter, search]);

  return (
    <Layout>
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Journal & Mood
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Private reflections stored locally in your browser · {state.journalEntries.length} entries
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadFile(
                `my-progress-journal-${todayKey}.csv`,
                exportJournalCsv(state),
                "text/csv;charset=utf-8;"
              )
            }
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export
          </Button>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-1.5" /> New Entry
          </Button>
        </div>
      </header>

      {/* Filters */}
      <div className="soft-card p-3 mb-5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search entries or tags..."
            className="pl-9 h-9"
          />
        </div>
        <Select value={moodFilter} onValueChange={setMoodFilter}>
          <SelectTrigger className="sm:w-36 h-9 text-xs">
            <SelectValue placeholder="Mood" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All moods</SelectItem>
            {MOODS.map((m) => (
              <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="sm:w-40 h-9 text-xs"
        />
        {dateFilter && (
          <Button variant="ghost" size="sm" className="h-9" onClick={() => setDateFilter("")}>
            Clear
          </Button>
        )}
      </div>

      {/* Entries */}
      {filtered.length === 0 ? (
        <div className="soft-card p-10 text-center">
          <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground mb-3">
            No journal entries yet. Take a quiet moment to capture your thoughts.
          </p>
          <Button variant="outline" size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-1.5" /> Write First Entry
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <article key={entry.id} className="soft-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-foreground">{entry.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    <span>{entry.dateKey}</span>
                    <span className="capitalize px-2 py-0.5 rounded-full bg-muted text-foreground/80">
                      Mood: {entry.mood}
                    </span>
                    <span>Energy: {entry.energy}/5</span>
                    <span>Productivity: {entry.productivity}/5</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(entry)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteTarget(entry)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {entry.content}
              </p>

              {entry.photos?.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {entry.photos.map((p) => (
                    <img
                      key={p.id}
                      src={p.dataUrl}
                      alt="Journal attachment"
                      className="w-24 h-24 object-cover rounded-lg border border-border"
                    />
                  ))}
                </div>
              )}

              {entry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {entry.tags.map((t) => (
                    <span key={t} className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing ? "Edit Journal Entry" : "New Journal Entry"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium">Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Entry title..."
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Date</label>
                <Input
                  type="date"
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <p className="text-[11px] text-muted-foreground mb-1.5">Insert reflection prompt:</p>
              <div className="flex flex-wrap gap-1.5">
                {JOURNAL_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setContent((prev) => `${prev ? `${prev}\n\n` : ""}**${p}**\n`)}
                    className="text-[11px] px-2.5 py-1 rounded-full border border-border bg-muted/40 hover:border-primary/40"
                  >
                    + {p}
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              placeholder="Write freely..."
              className="resize-y"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium">Mood</label>
                <Select value={mood} onValueChange={(v) => setMood(v as JournalEntry["mood"])}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MOODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Energy ({energy}/5)</label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={energy}
                  onChange={(e) => setEnergy(Number(e.target.value))}
                  className="w-full mt-2 accent-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Productivity ({productivity}/5)</label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={productivity}
                  onChange={(e) => setProductivity(Number(e.target.value))}
                  className="w-full mt-2 accent-primary"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Tags (comma-separated)</label>
              <Input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="gratitude, work, reflection"
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus className="w-4 h-4 mr-1.5" /> Add Photo (optional)
                </Button>
              </div>
              {photos.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {photos.map((p) => (
                    <div key={p.id} className="relative">
                      <img src={p.dataUrl} alt="" className="w-16 h-16 object-cover rounded-lg border border-border" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== p.id))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave}>{editing ? "Save Changes" : "Save Entry"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete journal entry?"
        description="This entry will be permanently removed from your journal."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) deleteJournalEntry(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </Layout>
  );
};
