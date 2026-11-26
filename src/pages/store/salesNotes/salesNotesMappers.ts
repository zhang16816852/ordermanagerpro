import type { SalesNoteWithItems, SalesNoteSummary } from './salesNotesTypes';

export function mapSalesNotes(notes: SalesNoteWithItems[] | undefined): SalesNoteSummary[] {
  if (!notes) return [];
  return notes.map((note) => ({
    id: note.id,
    code: note.code,
    status: note.status,
    payment_status: note.payment_status,
    itemCount: note.sales_note_items.length,
    created_at: note.created_at,
    shipped_at: note.shipped_at,
    received_at: note.received_at,
  }));
}