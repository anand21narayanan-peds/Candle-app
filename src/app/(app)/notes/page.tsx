import { requireSession } from "@/lib/auth";
import { deleteNoteAction, sendNoteAction } from "@/lib/actions";
import { timeAgo } from "@/lib/date";
import { photosFor, recentNotes, unreadNotesFor } from "@/lib/queries";
import { Card, Empty, PageTitle } from "@/components/ui";
import { MarkRead } from "@/components/MarkRead";
import { SubmitButton } from "@/components/SubmitButton";
import { PhotoGrid } from "@/components/PhotoGrid";
import { PhotoPicker } from "@/components/PhotoPicker";
import { MAX_PHOTOS_PER_NOTE } from "@/lib/photos";

export default async function NotesPage() {
  const { me, partner } = await requireSession();
  const notes = recentNotes(200);
  const unread = unreadNotesFor(me.id);
  const photos = photosFor(notes.map((note) => note.id));

  return (
    <div className="space-y-4">
      <MarkRead unread={unread} />
      <PageTitle
        title="Love notes"
        subtitle={`Little things you want ${partner.name} to find later.`}
      />

      <Card>
        <form action={sendNoteAction} className="space-y-3">
          <textarea
            name="body"
            rows={3}
            maxLength={4000}
            placeholder={`Something for ${partner.name}…`}
            className="field resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PhotoPicker max={MAX_PHOTOS_PER_NOTE} />
            <SubmitButton pendingLabel="Sending…">Send note 💌</SubmitButton>
          </div>
        </form>
      </Card>

      {notes.length === 0 ? (
        <Empty>No notes yet. Be the one who starts.</Empty>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => {
            const isMine = note.author_id === me.id;
            const author = isMine ? me : partner;
            return (
              <li
                key={note.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl border px-4 py-3 ${
                    isMine
                      ? "border-flame/25 bg-flame/10"
                      : "border-rose/25 bg-rose/10"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2 text-xs text-faint">
                    <span>
                      {author.emoji} {isMine ? "You" : author.name}
                    </span>
                    <span>·</span>
                    <span>{timeAgo(note.created_at)}</span>
                    {!isMine && !note.read_at && (
                      <span className="rounded-full bg-rose px-1.5 text-[0.65rem] font-bold text-bg">
                        new
                      </span>
                    )}
                  </div>
                  {note.body && (
                    <p className="leading-relaxed whitespace-pre-wrap">{note.body}</p>
                  )}
                  <PhotoGrid
                    photos={photos.get(note.id) ?? []}
                    alt={`Photo from ${author.name}`}
                  />
                  {isMine && (
                    <form action={deleteNoteAction} className="mt-1 text-right">
                      <input type="hidden" name="id" value={note.id} />
                      <button
                        type="submit"
                        className="text-xs text-faint hover:text-ember"
                      >
                        delete
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
