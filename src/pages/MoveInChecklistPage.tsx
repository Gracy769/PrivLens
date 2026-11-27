import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Plus, Printer, RotateCcw, Shield, X } from 'lucide-react';
import {
  calculateChecklistProgress,
  createCustomMoveInItem,
  exportMoveInReport,
  INITIAL_MOVE_IN_ITEMS,
  type MoveInItem,
  type MoveInRoom,
} from '../lib/renterTools';
import {
  clearMoveInChecklistState,
  loadMoveInChecklistState,
  saveMoveInChecklistState,
} from '../lib/storage';
import { ReactiveFloatObject } from '../components/ReactiveFloatObjects';

const ROOMS = [
  'All Rooms',
  'Entry & Safety',
  'Kitchen',
  'Bathroom',
  'Living & Bedroom',
  'Keys & Meters',
] as const;

export function MoveInChecklistPage() {
  const [items, setItems] = useState<MoveInItem[]>(() => {
    const saved = loadMoveInChecklistState();
    return saved?.items?.length ? saved.items : INITIAL_MOVE_IN_ITEMS;
  });
  const [activeRoom, setActiveRoom] = useState<(typeof ROOMS)[number]>('All Rooms');
  const [unitLabel, setUnitLabel] = useState(() => loadMoveInChecklistState()?.unitLabel ?? '');
  const [customLabel, setCustomLabel] = useState('');
  const [customRoom, setCustomRoom] = useState<MoveInRoom>('Living & Bedroom');

  useEffect(() => {
    saveMoveInChecklistState({ items, unitLabel });
  }, [items, unitLabel]);

  const progress = useMemo(() => calculateChecklistProgress(items), [items]);

  const filteredItems = useMemo(
    () => (activeRoom === 'All Rooms' ? items : items.filter((i) => i.room === activeRoom)),
    [items, activeRoom]
  );

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const updateNote = (id: string, note: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, note } : item)));
  };

  const handleReset = () => {
    clearMoveInChecklistState();
    setItems(INITIAL_MOVE_IN_ITEMS.map((i) => ({ ...i, checked: false, note: '' })));
    setUnitLabel('');
    setCustomLabel('');
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const roomToUse: MoveInRoom = activeRoom === 'All Rooms' ? customRoom : activeRoom;
    const created = createCustomMoveInItem(roomToUse, customLabel);
    if (!created) return;
    setItems((prev) => [...prev, created]);
    setCustomLabel('');
  };

  const handleRemoveCustomItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportTxt = () => {
    const content = exportMoveInReport(items, unitLabel);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'privlens-move-in-checklist.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative bg-[#F7F7F7] min-h-[calc(100vh-80px)] py-14 md:py-18 overflow-hidden">
      <div className="hidden xl:block absolute right-10 top-16 w-28 h-28 opacity-80 no-print">
        <ReactiveFloatObject kind="plant" direction="right" label="New apartment plant" />
      </div>

      <div className="mx-auto max-w-[1040px] px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B9E83]">
              Protect Your Security Deposit · Local Only
            </p>
            <h1 className="mt-2 font-editorial text-[32px] sm:text-[40px] font-bold text-[#4A4A4A] leading-tight">
              Day-1 Move-In Condition Checklist
            </h1>
            <p className="mt-2.5 text-[15px] text-[#636363]">
              Document pre-existing scuffs, appliances, and key counts on move-in day so you get
              your full security deposit back later.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            <button
              type="button"
              onClick={handleExportTxt}
              className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] bg-white px-4 py-2.5 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export .txt
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-magenta inline-flex items-center gap-1.5 cursor-pointer rounded-md px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="lemonade-card rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Progress + Label Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center border-b border-black/[0.06] pb-6">
            <div className="md:col-span-7 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#4A4A4A]">Move-In Inspection Progress</span>
                <span className="text-[#0B9E83] tabular-nums">
                  {progress.completed} of {progress.total} checked ({progress.percent}%)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#14D8B4] transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>

            <div className="md:col-span-5">
              <label htmlFor="unit-label" className="sr-only">
                Optional unit nickname
              </label>
              <input
                id="unit-label"
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="Optional label (e.g., Apt 4B Move-In)"
                className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2.5 text-sm text-[#4A4A4A] placeholder:text-[#9A9A9A] focus:border-[#FF0083] focus:outline-none"
              />
            </div>
          </div>

          {/* Room filter tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap gap-2">
              {ROOMS.map((room) => {
                const active = activeRoom === room;
                return (
                  <button
                    key={room}
                    type="button"
                    onClick={() => setActiveRoom(room)}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#4A4A4A] text-white'
                        : 'border border-black/[0.1] bg-white text-[#636363] hover:border-[#4A4A4A]'
                    }`}
                  >
                    {room}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 cursor-pointer text-xs font-semibold text-[#8C8C8C] hover:text-[#FF0083]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all
            </button>
          </div>

          {/* Checklist Items */}
          <div className="space-y-3.5">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-4 sm:p-5 transition-colors ${
                  item.checked
                    ? 'border-[#14D8B4]/50 bg-[#F6FEFC]'
                    : 'border-black/[0.08] bg-white'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-pressed={item.checked}
                    aria-label={`Mark ${item.label} complete`}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
                      item.checked
                        ? 'border-[#14D8B4] bg-[#14D8B4] text-white'
                        : 'border-[#CCCCCC] bg-white hover:border-[#FF0083]'
                    }`}
                  >
                    {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={`text-sm font-bold ${
                          item.checked ? 'line-through text-[#7A7A7A]' : 'text-[#4A4A4A]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C8C8C]">
                          {item.room}
                        </span>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomItem(item.id)}
                            aria-label={`Remove custom item ${item.label}`}
                            className="cursor-pointer rounded p-0.5 text-[#9A9A9A] hover:text-rose-600 no-print"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#6E6E6E]">{item.tip}</p>

                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) => updateNote(item.id, e.target.value)}
                      placeholder="Add condition note (e.g., 2 small paint chips on left wall, photo taken)..."
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#FAFAFA] px-3 py-2 text-xs text-[#4A4A4A] placeholder:text-[#A0A0A0] focus:border-[#14D8B4] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add Custom Unit-Specific Inspection Item */}
          <form
            onSubmit={handleAddCustomItem}
            className="rounded-xl border border-dashed border-black/[0.15] bg-[#FAFAFA] p-4 flex flex-col sm:flex-row gap-2.5 no-print"
          >
            <label htmlFor="custom-movein-item" className="sr-only">
              Add custom move-in inspection item
            </label>
            <input
              id="custom-movein-item"
              type="text"
              maxLength={120}
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="Add unit-specific check (e.g., Balcony sliding door, Assigned parking spot #14)..."
              className="flex-1 rounded-lg border border-black/[0.14] bg-white px-3.5 py-2 text-xs text-[#4A4A4A] placeholder:text-[#9A9A9A] focus:border-[#FF0083] focus:outline-none"
            />
            {activeRoom === 'All Rooms' && (
              <select
                aria-label="Room category for custom item"
                value={customRoom}
                onChange={(e) => setCustomRoom(e.target.value as MoveInRoom)}
                className="rounded-lg border border-black/[0.14] bg-white px-3 py-2 text-xs font-semibold text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
              >
                {ROOMS.filter((r): r is MoveInRoom => r !== 'All Rooms').map((room) => (
                  <option key={room} value={room}>
                    {room}
                  </option>
                ))}
              </select>
            )}
            <button
              type="submit"
              disabled={customLabel.trim().length < 3}
              className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md bg-[#4A4A4A] px-4 py-2 text-xs font-bold text-white hover:bg-[#333333] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </form>

          <p className="flex items-center gap-2 text-xs text-[#7A7A7A] pt-2">
            <Shield className="h-3.5 w-3.5 text-[#14D8B4] shrink-0" />
            Auto-saved locally on this device only (never uploaded). Use Reset all or sign out to
            clear anytime.
          </p>
        </div>
      </div>
    </div>
  );
}
