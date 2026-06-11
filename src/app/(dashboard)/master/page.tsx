"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, X, Upload, Check, Download } from "lucide-react";
import {
  getMasterPrices, createMasterPrice, updateMasterPrice, deleteMasterPrice,
} from "@/lib/firebase/master";
import { WORK_TYPE_LABELS, MASTER_CATEGORY_LABELS, WORK_TYPE_CATEGORY } from "@/constants";
import { formatCurrency } from "@/lib/utils";
import type { MasterPriceItem, MasterCategory, WorkType } from "@/types";

const CATEGORY_TABS: Array<{ value: MasterCategory | "all"; label: string }> = [
  { value: "all",        label: "すべて" },
  { value: "interior",   label: "内装" },
  { value: "equipment",  label: "設備" },
  { value: "exterior",   label: "外装" },
  { value: "electrical", label: "電気" },
  { value: "other",      label: "その他" },
];

const EMPTY_FORM = {
  name: "", category: "interior" as MasterCategory,
  workType: "wall_painting" as WorkType, unit: "㎡",
  unitPrice: 0, lossRate: 10,
};

type InlineTarget = { id: string; field: "unitPrice" | "lossRate" };

export default function MasterPage() {
  const [items, setItems]           = useState<MasterPriceItem[]>([]);
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState<MasterCategory | "all">("all");

  // Add modal (create only)
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [saving, setSaving]         = useState(false);

  // Inline editing
  const [inlineEdit, setInlineEdit] = useState<InlineTarget | null>(null);
  const [editVal, setEditVal]       = useState("");
  const [saved, setSaved]           = useState<InlineTarget | null>(null);
  const savedTimer                  = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Delete confirm
  const [deleting, setDeleting]     = useState<MasterPriceItem | null>(null);

  // CSV import
  const [showCSV, setShowCSV]       = useState(false);
  const [csvText, setCsvText]       = useState("");
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvError, setCsvError]     = useState("");

  const load = async () => {
    setLoading(true);
    setItems(await getMasterPrices());
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const filtered = activeTab === "all"
    ? items
    : items.filter((i) => i.category === activeTab);

  // ── Inline edit ─────────────────────────────────────────────────────────────
  const startEdit = (item: MasterPriceItem, field: "unitPrice" | "lossRate") => {
    setInlineEdit({ id: item.id, field });
    setEditVal(String(item[field]));
  };

  const cancelEdit = () => { setInlineEdit(null); setEditVal(""); };

  const commitEdit = async () => {
    if (!inlineEdit) return;
    const num = parseFloat(editVal);
    if (isNaN(num) || num < 0) { cancelEdit(); return; }
    const value = inlineEdit.field === "unitPrice" ? Math.round(num) : Math.round(num * 10) / 10;

    // Optimistic UI update
    setItems((prev) =>
      prev.map((i) => i.id === inlineEdit.id ? { ...i, [inlineEdit.field]: value } : i)
    );
    const target = { ...inlineEdit };
    setInlineEdit(null);
    setEditVal("");

    // Show checkmark
    if (savedTimer.current) clearTimeout(savedTimer.current);
    setSaved(target);
    savedTimer.current = setTimeout(() => setSaved(null), 1400);

    // Persist
    await updateMasterPrice(target.id, { [target.field]: value });
  };

  // ── Add modal ────────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!form.name.trim() || form.unitPrice <= 0) return;
    setSaving(true);
    await createMasterPrice(form);
    setSaving(false);
    setShowModal(false);
    setForm(EMPTY_FORM);
    await load();
  };

  // ── Delete ───────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleting) return;
    await deleteMasterPrice(deleting.id);
    setDeleting(null);
    await load();
  };

  // ── CSV import ───────────────────────────────────────────────────────────────
  const handleCSVImport = async () => {
    setCsvError("");
    const lines = csvText.trim().split("\n").filter(Boolean);
    if (lines.length === 0) { setCsvError("CSVが空です"); return; }

    setCsvImporting(true);
    let count = 0;
    for (const line of lines) {
      const parts = line.split(",").map((p) => p.trim().replace(/^"(.*)"$/, "$1"));
      if (parts.length < 4) continue;
      const [name, workTypeOrUnit, unit, unitPriceStr, lossStr] = parts;
      const workType = (Object.keys(WORK_TYPE_LABELS) as WorkType[]).find(
        (k) => k === workTypeOrUnit || WORK_TYPE_LABELS[k] === workTypeOrUnit
      ) ?? "other";
      const unitPrice = parseFloat(unitPriceStr ?? unit);
      const lossRate  = parseFloat(lossStr ?? "10");
      if (!name || isNaN(unitPrice)) continue;
      await createMasterPrice({
        name, category: WORK_TYPE_CATEGORY[workType] ?? "other",
        workType, unit: parts.length >= 5 ? unit : "㎡",
        unitPrice, lossRate: isNaN(lossRate) ? 10 : lossRate,
      });
      count++;
    }
    setCsvImporting(false);
    setShowCSV(false);
    setCsvText("");
    await load();
    if (count === 0) setCsvError("インポートできる行がありませんでした");
  };

  const downloadTemplate = () => {
    const rows = [
      "名称,工種キー,単位,単価,ロス率(%)",
      "壁塗装（サンプル）,wall_painting,㎡,2500,10",
      "フローリング張り替え,floor_replacement,㎡,8000,5",
    ].join("\n");
    const blob = new Blob(["﻿" + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "master_template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">単価マスタ</h2>
          <p className="text-sm text-slate-500 mt-0.5 hidden sm:block">
            単価・ロス率の数字をクリックしてその場で編集できます
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCSV(true)}
            className="flex items-center gap-2 px-3 py-2.5 border border-slate-200 bg-white text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px]"
          >
            <Upload size={15} /> <span className="hidden sm:inline">CSV登録</span><span className="sm:hidden">CSV</span>
          </button>
          <button
            onClick={() => { setForm(EMPTY_FORM); setShowModal(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]"
          >
            <Plus size={15} /> 単価追加
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1 mb-5 p-1 bg-slate-100 rounded-xl overflow-x-auto flex-nowrap scrollbar-none">
        {CATEGORY_TABS.map((tab) => {
          const count = tab.value === "all"
            ? items.length
            : items.filter((i) => i.category === tab.value).length;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.value
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
              <span className="ml-1.5 text-xs text-slate-400">({count})</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left font-medium text-slate-500 px-5 py-3">項目名</th>
                <th className="text-left font-medium text-slate-500 px-3 py-3">工種</th>
                <th className="text-left font-medium text-slate-500 px-3 py-3">カテゴリ</th>
                <th className="text-right font-medium text-slate-500 px-3 py-3">単位</th>
                <th className="text-right font-medium text-slate-500 px-3 py-3">
                  単価
                  <span className="ml-1 text-[10px] font-normal text-slate-300">クリックで編集</span>
                </th>
                <th className="text-right font-medium text-slate-500 px-3 py-3">
                  ロス率
                  <span className="ml-1 text-[10px] font-normal text-slate-300">クリックで編集</span>
                </th>
                <th className="px-3 py-3 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((item) => (
                <tr key={item.id} className="group hover:bg-slate-50/70">
                  {/* 項目名 */}
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">{item.name}</span>
                      {item.isDefault && (
                        <span className="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">標準</span>
                      )}
                    </div>
                  </td>

                  {/* 工種 */}
                  <td className="px-3 py-3 text-slate-500 text-xs">
                    {WORK_TYPE_LABELS[item.workType]}
                  </td>

                  {/* カテゴリ */}
                  <td className="px-3 py-3">
                    <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                      {MASTER_CATEGORY_LABELS[item.category]}
                    </span>
                  </td>

                  {/* 単位 */}
                  <td className="px-3 py-3 text-right text-slate-600">{item.unit}</td>

                  {/* 単価 — インライン編集 */}
                  <td className="px-3 py-2 text-right">
                    <InlineNumberCell
                      value={item.unitPrice}
                      isEditing={inlineEdit?.id === item.id && inlineEdit.field === "unitPrice"}
                      isSaved={saved?.id === item.id && saved.field === "unitPrice"}
                      editVal={editVal}
                      display={formatCurrency(item.unitPrice)}
                      onStart={() => startEdit(item, "unitPrice")}
                      onChange={setEditVal}
                      onCommit={commitEdit}
                      onCancel={cancelEdit}
                    />
                  </td>

                  {/* ロス率 — インライン編集 */}
                  <td className="px-3 py-2 text-right">
                    <InlineNumberCell
                      value={item.lossRate}
                      isEditing={inlineEdit?.id === item.id && inlineEdit.field === "lossRate"}
                      isSaved={saved?.id === item.id && saved.field === "lossRate"}
                      editVal={editVal}
                      display={`${item.lossRate}%`}
                      onStart={() => startEdit(item, "lossRate")}
                      onChange={setEditVal}
                      onCommit={commitEdit}
                      onCancel={cancelEdit}
                      suffix="%"
                      step={1}
                      max={100}
                    />
                  </td>

                  {/* 削除ボタン */}
                  <td className="px-3 py-3">
                    <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setDeleting(item)}
                        className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-slate-400 text-sm">
              このカテゴリの項目がありません
            </div>
          )}
          </div>{/* /overflow-x-auto */}
        </div>
      )}

      {/* Add modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">単価を追加</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">項目名 <span className="text-red-500">*</span></label>
                <input
                  type="text" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="例: 壁塗装（標準）"
                  autoFocus
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">カテゴリ</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as MasterCategory })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {(Object.keys(MASTER_CATEGORY_LABELS) as MasterCategory[]).map((k) => (
                      <option key={k} value={k}>{MASTER_CATEGORY_LABELS[k]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">工種</label>
                  <select
                    value={form.workType}
                    onChange={(e) => setForm({ ...form, workType: e.target.value as WorkType })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {(Object.keys(WORK_TYPE_LABELS) as WorkType[]).map((k) => (
                      <option key={k} value={k}>{WORK_TYPE_LABELS[k]}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">単位</label>
                  <input
                    type="text" value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">単価（円） <span className="text-red-500">*</span></label>
                  <input
                    type="number" min={0} step={100} value={form.unitPrice}
                    onChange={(e) => setForm({ ...form, unitPrice: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">ロス率（%）</label>
                  <input
                    type="number" min={0} max={100} step={1} value={form.lossRate}
                    onChange={(e) => setForm({ ...form, lossRate: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleAdd}
                  disabled={saving || !form.name.trim() || form.unitPrice <= 0}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-sm font-semibold"
                >
                  {saving ? "保存中..." : "追加する"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleting && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-slate-100">
            <h3 className="font-bold text-slate-900 mb-2">単価を削除</h3>
            <p className="text-sm text-slate-600 mb-1">「{deleting.name}」を削除しますか？</p>
            {deleting.isDefault && (
              <p className="text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg mb-4">
                標準マスタを削除するとこの項目が一覧から非表示になります。
              </p>
            )}
            {!deleting.isDefault && <div className="mb-4" />}
            <div className="flex gap-3">
              <button onClick={() => setDeleting(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button>
              <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold">削除する</button>
            </div>
          </div>
        </div>
      )}

      {/* CSV import modal */}
      {showCSV && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowCSV(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">CSVで一括登録</h3>
              <button onClick={() => setShowCSV(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  形式: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">名称,工種キー,単位,単価,ロス率</code>
                </p>
                <button onClick={downloadTemplate} className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800">
                  <Download size={12} /> テンプレートDL
                </button>
              </div>
              <textarea
                rows={8}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={"壁塗装（一般）,wall_painting,㎡,2500,10\nフローリング張り替え,floor_replacement,㎡,8000,5"}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              {csvError && <p className="text-red-500 text-xs">{csvError}</p>}
              <div className="flex gap-3">
                <button onClick={() => setShowCSV(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50">
                  キャンセル
                </button>
                <button
                  onClick={handleCSVImport}
                  disabled={csvImporting || !csvText.trim()}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-sm font-semibold"
                >
                  {csvImporting ? "登録中..." : "一括登録"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Inline editable number cell ──────────────────────────────────────────────

interface InlineCellProps {
  value: number;
  isEditing: boolean;
  isSaved: boolean;
  editVal: string;
  display: string;
  onStart: () => void;
  onChange: (v: string) => void;
  onCommit: () => void;
  onCancel: () => void;
  suffix?: string;
  step?: number;
  max?: number;
}

function InlineNumberCell({
  isEditing, isSaved, editVal, display,
  onStart, onChange, onCommit, onCancel,
  step = 100, max,
}: InlineCellProps) {
  if (isEditing) {
    return (
      <input
        type="number"
        value={editVal}
        step={step}
        min={0}
        max={max}
        autoFocus
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === "Enter")  { e.preventDefault(); e.currentTarget.blur(); }
          if (e.key === "Escape") { e.preventDefault(); onCancel(); }
        }}
        className="w-24 px-2 py-1 border-2 border-blue-400 rounded-lg text-sm text-right focus:outline-none bg-blue-50 font-semibold"
      />
    );
  }

  if (isSaved) {
    return (
      <span className="inline-flex items-center justify-end gap-1 text-green-600 font-semibold text-sm">
        <Check size={12} className="shrink-0" />
        {display}
      </span>
    );
  }

  return (
    <button
      onClick={onStart}
      className="group/num inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
      title="クリックして編集"
    >
      <span className="border-b border-dashed border-transparent group-hover/num:border-blue-400 transition-colors">
        {display}
      </span>
    </button>
  );
}
