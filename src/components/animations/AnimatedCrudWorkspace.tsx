import React, { useEffect, useMemo, useState } from 'react';
import { formatDateTime } from '../../dateTime/localeDateTime';
import { AnimatedClearField } from './AnimatedClearField';
import { AnimatedSaveTransfer } from './AnimatedSaveTransfer';
import { PaperShredderTableRow } from './PaperShredder';
import { StrikeReplaceValue } from './StrikeReplaceValue';
import { ensureSayyehBanAnimations } from './styles';

export interface CrudColumn<T extends Record<string, any>> {
  key: keyof T & string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'number' | 'email';
  required?: boolean;
}

export interface AnimatedCrudWorkspaceProps<T extends { id: string | number } & Record<string, any>> {
  columns: CrudColumn<T>[];
  initialRows?: T[];
  languageCode?: string;
  dir?: 'rtl' | 'ltr';
  title?: string;
  labels?: {
    newButton?: string;
    saveButton?: string;
    updateButton?: string;
    editButton?: string;
    deleteButton?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    createdAt?: string;
    actions?: string;
    editingBanner?: string;
  };
  onRowsChange?: (rows: T[]) => void;
}

/**
 * All-in-one animated CRUD workspace featuring:
 * 1. "New": animated sweeping clear of all input boxes
 * 2. "Save": gathers boxes & transfers new record into the table with landing highlight
 * 3. "Edit": lifts record up from the table, strikes through old values & morphs in new values
 * 4. "Delete": shreds the row like a paper shredder and collapses it cleanly
 */
export function AnimatedCrudWorkspace<T extends { id: string | number } & Record<string, any>>({
  columns,
  initialRows = [],
  languageCode = 'fa',
  dir,
  title,
  labels = {},
  onRowsChange,
}: AnimatedCrudWorkspaceProps<T>) {
  const isFa = languageCode.toLowerCase().startsWith('fa');
  const resolvedDir = dir ?? (isFa ? 'rtl' : 'ltr');

  const text = {
    newButton: labels.newButton ?? (isFa ? 'جدید' : 'New'),
    saveButton: labels.saveButton ?? (isFa ? 'ذخیره' : 'Save'),
    updateButton: labels.updateButton ?? (isFa ? 'به‌روزرسانی' : 'Update'),
    editButton: labels.editButton ?? (isFa ? 'ویرایش' : 'Edit'),
    deleteButton: labels.deleteButton ?? (isFa ? 'حذف' : 'Delete'),
    searchPlaceholder: labels.searchPlaceholder ?? (isFa ? 'جستجو در جدول...' : 'Search records...'),
    emptyText: labels.emptyText ?? (isFa ? 'رکوردی ثبت نشده است.' : 'No records yet.'),
    createdAt: labels.createdAt ?? (isFa ? 'تاریخ ثبت' : 'Timestamp'),
    actions: labels.actions ?? (isFa ? 'عملیات' : 'Actions'),
    editingBanner: labels.editingBanner ?? (isFa ? 'در حال ویرایش رکورد انتخاب‌شده از جدول' : 'Editing lifted row'),
  };

  const emptyDraft = useMemo(() => {
    const obj: Record<string, string> = {};
    for (const c of columns) obj[c.key] = '';
    return obj;
  }, [columns]);

  const [rows, setRows] = useState<T[]>(initialRows);
  const [draft, setDraft] = useState<Record<string, string>>(emptyDraft);
  const [search, setSearch] = useState('');
  const [clearTick, setClearTick] = useState(0);
  const [saveTick, setSaveTick] = useState(0);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [previousById, setPreviousById] = useState<Record<string | number, Partial<T>>>({});
  const [newRowId, setNewRowId] = useState<string | number | null>(null);
  const [shreddingIds, setShreddingIds] = useState<Array<string | number>>([]);

  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  const updateRows = (next: T[]) => {
    setRows(next);
    onRowsChange?.(next);
  };

  const handleNew = () => {
    setEditingId(null);
    setClearTick((t) => t + 1);
    setTimeout(() => setDraft(emptyDraft), 220);
  };

  const handleEdit = (row: T) => {
    setEditingId(row.id);
    const nextDraft: Record<string, string> = {};
    for (const c of columns) {
      nextDraft[c.key] = row[c.key] !== undefined && row[c.key] !== null ? String(row[c.key]) : '';
    }
    setDraft(nextDraft);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasRequiredMissing = columns.some((c) => c.required && !String(draft[c.key] || '').trim());
    if (hasRequiredMissing) return;

    setSaveTick((t) => t + 1);

    if (editingId !== null) {
      const oldRow = rows.find((r) => r.id === editingId);
      if (oldRow) {
        setPreviousById((prev) => ({ ...prev, [editingId]: oldRow }));
      }
      const next = rows.map((r) =>
        r.id === editingId
          ? ({ ...r, ...draft, updatedAt: new Date().toISOString() } as T)
          : r
      );
      updateRows(next);
      const edited = editingId;
      setEditingId(null);
      setTimeout(() => setDraft(emptyDraft), 260);
      setTimeout(() => {
        setPreviousById((prev) => {
          const copy = { ...prev };
          delete copy[edited];
          return copy;
        });
      }, 2800);
    } else {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const created = {
        id,
        ...draft,
        createdAt: new Date().toISOString(),
      } as unknown as T;
      setTimeout(() => {
        updateRows([created, ...rows]);
        setNewRowId(id);
        setDraft(emptyDraft);
        setTimeout(() => setNewRowId(null), 1100);
      }, 280);
    }
  };

  const handleDelete = (id: string | number) => {
    setShreddingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const finishShred = (id: string | number) => {
    setShreddingIds((prev) => prev.filter((x) => x !== id));
    updateRows(rows.filter((r) => r.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(emptyDraft);
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      columns.some((c) => String(r[c.key] ?? '').toLowerCase().includes(q))
    );
  }, [rows, search, columns]);

  return (
    <div
      dir={resolvedDir}
      style={{
        fontFamily: 'inherit',
        borderRadius: 16,
        border: '1px solid rgba(148, 163, 184, 0.25)',
        padding: 20,
        background: 'rgba(15, 23, 42, 0.03)',
      }}
    >
      {title && <h3 style={{ margin: '0 0 14px', fontWeight: 800 }}>{title}</h3>}

      <AnimatedSaveTransfer
        saveTrigger={saveTick}
        transferLabel={isFa ? 'انتقال یکجا به جدول...' : 'Transferring to table...'}
      >
        <form onSubmit={handleSubmit}>
          {editingId !== null && (
            <div
              style={{
                marginBottom: 12,
                padding: '8px 12px',
                borderRadius: 10,
                background: 'rgba(99, 102, 241, 0.12)',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              ↑ {text.editingBanner}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
            }}
          >
            {columns.map((col) => (
              <AnimatedClearField key={col.key} clearTrigger={clearTick}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
                  {col.label}
                </label>
                <input
                  type={col.type ?? 'text'}
                  required={col.required}
                  placeholder={col.placeholder ?? col.label}
                  value={draft[col.key] ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, [col.key]: e.target.value }))}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid rgba(148, 163, 184, 0.45)',
                    background: 'transparent',
                    color: 'inherit',
                    outline: 'none',
                  }}
                />
              </AnimatedClearField>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={handleNew}
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  border: '1px solid rgba(56, 189, 248, 0.5)',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ✦ {text.newButton}
              </button>
              <button
                type="submit"
                style={{
                  padding: '8px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: editingId !== null
                    ? 'linear-gradient(135deg, #6366f1, #0ea5e9)'
                    : 'linear-gradient(135deg, #10b981, #059669)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                {editingId !== null ? text.updateButton : text.saveButton}
              </button>
            </div>

            <input
              type="search"
              placeholder={text.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                minWidth: 200,
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid rgba(148, 163, 184, 0.4)',
                background: 'transparent',
                color: 'inherit',
              }}
            />
          </div>
        </form>
      </AnimatedSaveTransfer>

      <div style={{ overflowX: 'auto', marginTop: 18 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid rgba(148, 163, 184, 0.25)' }}>
              {columns.map((c) => (
                <th key={c.key} style={{ padding: '10px 8px', textAlign: 'start', fontSize: '0.85rem' }}>
                  {c.label}
                </th>
              ))}
              <th style={{ padding: '10px 8px', textAlign: 'start', fontSize: '0.85rem' }}>
                {text.createdAt}
              </th>
              <th style={{ padding: '10px 8px', textAlign: 'end', fontSize: '0.85rem' }}>
                {text.actions}
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} style={{ padding: 24, textAlign: 'center', opacity: 0.65 }}>
                  {text.emptyText}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const prevRow = previousById[row.id];
                const isShredding = shreddingIds.includes(row.id);
                return (
                  <PaperShredderTableRow
                    key={row.id}
                    shredding={isShredding}
                    isEditing={editingId === row.id}
                    isNew={newRowId === row.id}
                    colSpan={columns.length + 2}
                    shredLabel={isFa ? 'در حال خرد کردن رکورد...' : 'Shredding record...'}
                    onShredComplete={() => finishShred(row.id)}
                    style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.16)' }}
                  >
                    {columns.map((c) => (
                      <td key={c.key} style={{ padding: '10px 8px', fontSize: '0.9rem' }}>
                        <StrikeReplaceValue
                          value={row[c.key] ?? '—'}
                          previousValue={prevRow ? prevRow[c.key] : undefined}
                        />
                      </td>
                    ))}
                    <td style={{ padding: '10px 8px', fontSize: '0.82rem', opacity: 0.85 }}>
                      {formatDateTime(row.updatedAt || row.createdAt, languageCode)}
                    </td>
                    <td style={{ padding: '10px 8px', textAlign: 'end', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => handleEdit(row)}
                        style={{
                          marginInlineEnd: 6,
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(99, 102, 241, 0.45)',
                          background: 'rgba(99, 102, 241, 0.12)',
                          color: 'inherit',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                        }}
                      >
                        {text.editButton}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(239, 68, 68, 0.45)',
                          background: 'rgba(239, 68, 68, 0.12)',
                          color: '#ef4444',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                        }}
                      >
                        {text.deleteButton}
                      </button>
                    </td>
                  </PaperShredderTableRow>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AnimatedCrudWorkspace;
