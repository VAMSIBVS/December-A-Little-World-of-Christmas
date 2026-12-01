import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Feather } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';
import type { NoteCategory } from '../../types/world';

export const NotesPanel: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote } = useWorld();
  const [tab, setTab] = useState<NoteCategory>('wishes');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = notes.filter((n) => n.category === tab);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    if (editingId) {
      updateNote(editingId, {
        title: title.trim() || 'Untitled Note',
        content: content.trim(),
      });
      setEditingId(null);
    } else {
      addNote({
        category: tab,
        title: title.trim() || (tab === 'wishlist' ? 'Gift Idea' : 'Winter Note'),
        content: content.trim(),
        checked: tab === 'wishlist' ? false : undefined,
      });
    }
    setTitle('');
    setContent('');
  };

  const startEdit = (id: string, curTitle: string, curContent: string) => {
    setEditingId(id);
    setTitle(curTitle);
    setContent(curContent);
  };

  return (
    <PanelShell
      title="Christmas Notes"
      subtitle="A quiet wooden desk for wishes, gift ideas, and winter thoughts"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Category Tabs */}
        <div className="flex gap-2">
          {([
            { id: 'wishes', label: 'Wishes' },
            { id: 'wishlist', label: 'Wishlist' },
            { id: 'notes', label: 'Journal' },
          ] as { id: NoteCategory; label: string }[]).map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setEditingId(null);
                setTitle('');
                setContent('');
              }}
              className={`px-4 py-1.5 rounded-full text-xs tracking-wider transition border ${
                tab === t.id
                  ? 'border-[#ffd384]/55 bg-[#ffd384]/15 text-[#ffd384]'
                  : 'border-[#f5efe6]/12 text-[#f5efe6]/65 hover:text-[#f5efe6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Cozy paper-and-wood composer */}
        <form
          onSubmit={handleSave}
          className="p-4 rounded-2xl border border-[#c89b54]/30 bg-[#22170f]/75 space-y-3"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              tab === 'wishlist' ? 'Wishlist item...' : tab === 'wishes' ? 'Wish title...' : 'Note heading...'
            }
            className="w-full bg-transparent border-b border-[#f5efe6]/15 pb-1.5 text-sm text-[#f5efe6] placeholder-[#f5efe6]/35 focus:outline-none focus:border-[#ffd384]/60"
          />
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write softly here..."
            className="w-full bg-transparent text-xs text-[#f5efe6]/85 placeholder-[#f5efe6]/35 resize-none focus:outline-none leading-relaxed"
          />
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[#f5efe6]/45 flex items-center gap-1.5">
              <Feather className="w-3.5 h-3.5 text-[#ffd384]/70" />
              Saved automatically on this device
            </span>
            <div className="flex gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTitle('');
                    setContent('');
                  }}
                  className="px-3 py-1.5 rounded-full text-xs text-[#f5efe6]/60 hover:text-[#f5efe6]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full border border-[#ffd384]/50 bg-[#ffd384]/18 text-xs text-[#ffd384] hover:bg-[#ffd384]/28 transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingId ? 'Update' : 'Keep Note'}
              </button>
            </div>
          </div>
        </form>

        {/* Entries List */}
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <p className="text-center py-8 text-xs text-[#f5efe6]/45 italic font-display text-base">
              Nothing written here yet. Leave your first winter thought above.
            </p>
          ) : (
            filtered.map((entry) => (
              <div
                key={entry.id}
                className="p-4 rounded-xl border border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] hover:border-[#ffd384]/30 transition flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {entry.category === 'wishlist' && (
                    <button
                      onClick={() => updateNote(entry.id, { checked: !entry.checked })}
                      className="mt-0.5 text-[#ffd384]/80 hover:text-[#ffd384]"
                      aria-label="Toggle wishlist item"
                    >
                      {entry.checked ? (
                        <CheckCircle2 className="w-4 h-4 text-[#ffd384]" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#f5efe6]/40" />
                      )}
                    </button>
                  )}
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => startEdit(entry.id, entry.title, entry.content)}
                  >
                    <h4
                      className={`font-display text-lg text-[#f5efe6] ${
                        entry.checked ? 'line-through opacity-50' : ''
                      }`}
                    >
                      {entry.title}
                    </h4>
                    {entry.content && (
                      <p className="text-xs text-[#f5efe6]/70 mt-1 whitespace-pre-wrap leading-relaxed">
                        {entry.content}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => deleteNote(entry.id)}
                  className="p-1.5 rounded-lg text-[#f5efe6]/40 hover:text-red-300 hover:bg-red-500/10 transition"
                  aria-label="Delete note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </PanelShell>
  );
};
