"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Camera, Check, Eye, EyeOff, Lock, Mail, MapPin, Phone, Save, Wrench } from "lucide-react";
import { getSettings, saveSettings, uploadLogo } from "@/lib/firebase/settings";
import type { CompanySettings } from "@/types";

type Tab = "company" | "estimate" | "security";

const TEMPLATES = [
  { id: 1, name: "シンプル",        color: "#64748b", accent: "#e2e8f0", desc: "シンプルな白ベース" },
  { id: 2, name: "プロフェッショナル", color: "#1e40af", accent: "#dbeafe", desc: "青系フォーマル（デフォルト）" },
  { id: 3, name: "モダン",          color: "#0f172a", accent: "#1e293b", desc: "ダークヘッダー" },
  { id: 4, name: "ビジネス",        color: "#c2410c", accent: "#ffedd5", desc: "オレンジ・コーポレート" },
  { id: 5, name: "ナチュラル",      color: "#15803d", accent: "#dcfce7", desc: "グリーン・ナチュラル" },
] as const;

const DEFAULT: CompanySettings = {
  name: "", address: "", phone: "", email: "", logoUrl: "",
  estimateTemplate: 1, validityDays: 30,
  paymentTerms: "工事完了後30日以内", defaultNotes: "", customerPin: "1234",
};

export default function SettingsPage() {
  const [tab, setTab]                 = useState<Tab>("company");
  const [settings, setSettings]       = useState<CompanySettings>(DEFAULT);
  const [loading, setLoading]         = useState(true);
  const [saving, setSaving]           = useState(false);
  const [saved, setSaved]             = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);

  // security tab
  const [currentPin, setCurrentPin]   = useState("");
  const [newPin, setNewPin]           = useState("");
  const [confirmPin, setConfirmPin]   = useState("");
  const [pinError, setPinError]       = useState("");
  const [pinSaved, setPinSaved]       = useState(false);
  const [showPins, setShowPins]       = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getSettings().then((s) => { setSettings(s); setLoading(false); });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    setSaving(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const url = await uploadLogo(file);
      setSettings((prev) => ({ ...prev, logoUrl: url }));
      await saveSettings({ ...settings, logoUrl: url });
    } catch (err) {
      alert("ロゴのアップロードに失敗しました");
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  };

  const handlePinChange = async () => {
    setPinError("");
    if (currentPin !== settings.customerPin) {
      setPinError("現在のPINが正しくありません");
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinError("新しいPINは4桁の数字で入力してください");
      return;
    }
    if (newPin !== confirmPin) {
      setPinError("新しいPINと確認用PINが一致しません");
      return;
    }
    const updated = { ...settings, customerPin: newPin };
    await saveSettings(updated);
    setSettings(updated);
    setCurrentPin(""); setNewPin(""); setConfirmPin("");
    setPinSaved(true);
    setTimeout(() => setPinSaved(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const TabBtn = ({ id, label }: { id: Tab; label: string }) => (
    <button
      onClick={() => setTab(id)}
      className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        tab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6 gap-3">
        <h2 className="text-xl md:text-2xl font-bold text-slate-900">設定</h2>
        {tab !== "security" && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]"
          >
            {saved ? <Check size={14} /> : <Save size={14} />}
            {saved ? "保存しました" : saving ? "保存中..." : "保存する"}
          </button>
        )}
      </div>

      {/* Tab selector */}
      <div className="flex gap-1 mb-6 p-1 bg-slate-100 rounded-xl overflow-x-auto flex-nowrap scrollbar-none">
        <TabBtn id="company"  label="会社情報" />
        <TabBtn id="estimate" label="見積書設定" />
        <TabBtn id="security" label="セキュリティ" />
      </div>

      {/* ── Company info ──────────────────────────────────────────────── */}
      {tab === "company" && (
        <div className="space-y-5">
          {/* Logo */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-semibold text-slate-900 mb-4">会社ロゴ</h3>
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden bg-slate-50">
                {settings.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={settings.logoUrl} alt="logo" className="w-full h-full object-contain" />
                ) : (
                  <Wrench size={28} className="text-slate-300" />
                )}
              </div>
              <div>
                <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                <button
                  onClick={() => logoInputRef.current?.click()}
                  disabled={logoUploading}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Camera size={14} />
                  {logoUploading ? "アップロード中..." : "ロゴを変更"}
                </button>
                <p className="text-xs text-slate-400 mt-1.5">PNG/JPG推奨・最大2MB</p>
              </div>
            </div>
          </div>

          {/* Company details */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-semibold text-slate-900">基本情報</h3>
            {[
              { label: "会社名", key: "name", placeholder: "株式会社リフォームプロ", icon: <Building2 size={15} /> },
              { label: "住所", key: "address", placeholder: "東京都渋谷区〇〇 1-2-3", icon: <MapPin size={15} /> },
              { label: "電話番号", key: "phone", placeholder: "03-0000-0000", icon: <Phone size={15} /> },
              { label: "メールアドレス", key: "email", placeholder: "info@example.com", icon: <Mail size={15} /> },
            ].map(({ label, key, placeholder, icon }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                  {icon} {label}
                </label>
                <input
                  type="text"
                  value={(settings as unknown as Record<string, string>)[key] ?? ""}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                  placeholder={placeholder}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Estimate settings ──────────────────────────────────────────── */}
      {tab === "estimate" && (
        <div className="space-y-5">
          {/* Template selector */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-semibold text-slate-900 mb-4">見積書テンプレート</h3>
            <div className="grid grid-cols-5 gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => setSettings({ ...settings, estimateTemplate: tpl.id })}
                  className={`relative flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all text-center ${
                    settings.estimateTemplate === tpl.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {settings.estimateTemplate === tpl.id && (
                    <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                      <Check size={10} className="text-white" />
                    </div>
                  )}
                  {/* Template preview */}
                  <div className="w-full aspect-[3/4] rounded-lg overflow-hidden border border-slate-100" style={{ background: tpl.accent }}>
                    <div className="h-3 rounded-t-lg" style={{ background: tpl.color }} />
                    <div className="p-1 space-y-0.5">
                      {[60, 80, 50, 80, 60].map((w, i) => (
                        <div key={i} className="h-0.5 rounded-full bg-slate-300" style={{ width: `${w}%` }} />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-700 leading-tight">{tpl.name}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-3">
              {TEMPLATES.find((t) => t.id === settings.estimateTemplate)?.desc}
            </p>
          </div>

          {/* Estimate config */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-semibold text-slate-900">見積書の既定値</h3>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">有効期限（日数）</label>
              <input
                type="number" min={1} max={365}
                value={settings.validityDays}
                onChange={(e) => setSettings({ ...settings, validityDays: parseInt(e.target.value) || 30 })}
                className="w-28 px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-slate-500">日間</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">支払条件</label>
              <input
                type="text"
                value={settings.paymentTerms}
                onChange={(e) => setSettings({ ...settings, paymentTerms: e.target.value })}
                placeholder="工事完了後30日以内"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">既定の備考文</label>
              <textarea
                rows={3}
                value={settings.defaultNotes}
                onChange={(e) => setSettings({ ...settings, defaultNotes: e.target.value })}
                placeholder="見積書に毎回記載したい文章"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Security ──────────────────────────────────────────────────── */}
      {tab === "security" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock size={18} className="text-slate-600" />
              <h3 className="font-semibold text-slate-900">お客様提示モード PINコード変更</h3>
            </div>
            <p className="text-sm text-slate-500 mb-5">
              現在のPIN: <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                {showPins ? settings.customerPin : "••••"}
              </span>
              <button onClick={() => setShowPins((v) => !v)} className="ml-2 text-slate-400 hover:text-slate-600">
                {showPins ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </p>
            <div className="space-y-3 max-w-xs">
              {[
                { label: "現在のPIN", value: currentPin, setter: setCurrentPin },
                { label: "新しいPIN（4桁）", value: newPin, setter: setNewPin },
                { label: "新しいPIN（確認）", value: confirmPin, setter: setConfirmPin },
              ].map(({ label, value, setter }) => (
                <div key={label}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
                  <input
                    type={showPins ? "text" : "password"}
                    value={value}
                    onChange={(e) => { setter(e.target.value.replace(/\D/g, "").slice(0, 4)); setPinError(""); }}
                    maxLength={4}
                    placeholder="••••"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-mono text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
              {pinError && <p className="text-red-500 text-xs">{pinError}</p>}
              {pinSaved && <p className="text-green-600 text-xs font-medium flex items-center gap-1"><Check size={12} /> PINを変更しました</p>}
              <button
                onClick={handlePinChange}
                disabled={!currentPin || !newPin || !confirmPin}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-colors mt-2"
              >
                PINを変更する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
