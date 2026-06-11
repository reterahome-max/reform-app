"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Camera, Columns2,
  Grid, Plus, Trash2, X,
} from "lucide-react";
import { getPhotos, uploadPhoto, updatePhoto, deletePhoto } from "@/lib/firebase/photos";
import { getProperty } from "@/lib/firebase/firestore";
import type { PropertyPhoto, Property } from "@/types";

type ViewMode = "grid" | "compare";

export default function PhotosPage() {
  const { id: propertyId } = useParams<{ id: string }>();
  const [property, setProperty]     = useState<Property | null>(null);
  const [photos, setPhotos]         = useState<PropertyPhoto[]>([]);
  const [loading, setLoading]       = useState(true);
  const [viewMode, setViewMode]     = useState<ViewMode>("grid");
  const [uploading, setUploading]   = useState(false);
  const [uploadType, setUploadType] = useState<"before" | "after">("before");
  const [lightbox, setLightbox]     = useState<PropertyPhoto | null>(null);
  const [editCaption, setEditCaption] = useState<{ id: string; caption: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<PropertyPhoto | null>(null);
  const beforeInput = useRef<HTMLInputElement>(null);
  const afterInput  = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const [prop, photoList] = await Promise.all([
      getProperty(propertyId),
      getPhotos(propertyId),
    ]);
    setProperty(prop);
    setPhotos(photoList);
    setLoading(false);
  };
  useEffect(() => { if (propertyId) load(); }, [propertyId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "before" | "after") => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        await uploadPhoto(propertyId, file, type);
      }
      await load();
    } catch {
      alert("写真のアップロードに失敗しました。Firebase Storageのルールを確認してください。");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveCaption = async () => {
    if (!editCaption) return;
    await updatePhoto(propertyId, editCaption.id, { caption: editCaption.caption });
    setPhotos((prev) => prev.map((p) => p.id === editCaption.id ? { ...p, caption: editCaption.caption } : p));
    setEditCaption(null);
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    await deletePhoto(propertyId, deleteConfirm.id);
    setPhotos((prev) => prev.filter((p) => p.id !== deleteConfirm.id));
    if (lightbox?.id === deleteConfirm.id) setLightbox(null);
    setDeleteConfirm(null);
  };

  const beforePhotos = photos.filter((p) => p.type === "before");
  const afterPhotos  = photos.filter((p) => p.type === "after");

  // Pairs for comparison view
  const maxPairs = Math.max(beforePhotos.length, afterPhotos.length);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href={`/properties/${propertyId}`} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-slate-900">施工前後写真</h2>
            <p className="text-sm text-slate-400 mt-0.5">{property?.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition-colors ${viewMode === "grid" ? "bg-white shadow-sm" : "text-slate-500"}`}
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => setViewMode("compare")}
              className={`p-1.5 rounded-md transition-colors ${viewMode === "compare" ? "bg-white shadow-sm" : "text-slate-500"}`}
            >
              <Columns2 size={16} />
            </button>
          </div>
          {/* Upload buttons */}
          <input ref={beforeInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpload(e, "before")} />
          <input ref={afterInput}  type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpload(e, "after")} />
          <button
            onClick={() => beforeInput.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <Camera size={14} className="text-slate-500" />
            施工前
          </button>
          <button
            onClick={() => afterInput.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
          >
            <Camera size={14} />
            施工後
          </button>
        </div>
      </div>

      {uploading && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-700 flex items-center gap-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
          写真をアップロード中...
        </div>
      )}

      {photos.length === 0 && !uploading && (
        <div className="bg-white rounded-xl border border-dashed border-slate-200 py-16 text-center">
          <Camera size={36} className="text-slate-300 mx-auto mb-3" />
          <p className="font-medium text-slate-600 mb-1">写真がまだ登録されていません</p>
          <p className="text-sm text-slate-400">「施工前」「施工後」ボタンから写真を追加してください</p>
        </div>
      )}

      {/* ── Grid view ──────────────────────────────────────────────────── */}
      {viewMode === "grid" && photos.length > 0 && (
        <div className="space-y-6">
          {(["before", "after"] as const).map((type) => {
            const group = type === "before" ? beforePhotos : afterPhotos;
            if (group.length === 0) return null;
            return (
              <div key={type}>
                <div className="flex items-center gap-2 mb-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    type === "before" ? "bg-orange-100 text-orange-700" : "bg-green-100 text-green-700"
                  }`}>
                    {type === "before" ? "施工前" : "施工後"}
                  </span>
                  <span className="text-sm text-slate-400">{group.length} 枚</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {group.map((photo) => (
                    <div key={photo.id} className="relative group rounded-xl overflow-hidden border border-slate-100 shadow-sm aspect-square bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.caption || type}
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() => setLightbox(photo)}
                      />
                      {photo.caption && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-1">
                          <p className="text-xs text-white truncate">{photo.caption}</p>
                        </div>
                      )}
                      {/* Actions */}
                      <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditCaption({ id: photo.id, caption: photo.caption })}
                          className="w-6 h-6 bg-white/90 hover:bg-white rounded-md flex items-center justify-center text-slate-600"
                        >
                          <span className="text-xs">T</span>
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(photo)}
                          className="w-6 h-6 bg-white/90 hover:bg-red-50 rounded-md flex items-center justify-center text-red-500"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Compare view ───────────────────────────────────────────────── */}
      {viewMode === "compare" && photos.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 mb-2">
            <div className="text-center">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">施工前</span>
            </div>
            <div className="text-center">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">施工後</span>
            </div>
          </div>
          {Array.from({ length: maxPairs }, (_, i) => {
            const before = beforePhotos[i];
            const after  = afterPhotos[i];
            return (
              <div key={i} className="grid grid-cols-2 gap-4">
                <PhotoSlot photo={before} label="施工前" onClick={() => before && setLightbox(before)} />
                <PhotoSlot photo={after}  label="施工後" onClick={() => after  && setLightbox(after)} />
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
          onClick={() => setLightbox(null)}
        >
          <button className="absolute top-4 right-4 text-white/70 hover:text-white p-2">
            <X size={24} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox.url}
            alt={lightbox.caption}
            className="max-w-full max-h-[85vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          {lightbox.caption && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/60 text-white text-sm px-4 py-2 rounded-full">
              {lightbox.caption}
            </div>
          )}
        </div>
      )}

      {/* Caption edit modal */}
      {editCaption && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-slate-100">
            <h3 className="font-bold text-slate-900 mb-3">キャプション編集</h3>
            <input
              type="text"
              value={editCaption.caption}
              onChange={(e) => setEditCaption({ ...editCaption, caption: e.target.value })}
              placeholder="写真の説明を入力"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              autoFocus
            />
            <div className="flex gap-3">
              <button onClick={() => setEditCaption(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button>
              <button onClick={handleSaveCaption} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold">保存</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-slate-100">
            <h3 className="font-bold text-slate-900 mb-2">写真を削除</h3>
            <p className="text-sm text-slate-600 mb-6">この写真を削除しますか？取り消せません。</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">キャンセル</button>
              <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold">削除する</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PhotoSlot({ photo, label, onClick }: { photo?: PropertyPhoto; label: string; onClick: () => void }) {
  return (
    <div className="rounded-xl overflow-hidden border border-slate-100 shadow-sm aspect-video bg-slate-50 flex items-center justify-center">
      {photo ? (
        <div className="relative w-full h-full group cursor-pointer" onClick={onClick}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={photo.caption || label} className="w-full h-full object-cover" />
          {photo.caption && (
            <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-1">
              <p className="text-xs text-white truncate">{photo.caption}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center text-slate-300">
          <Camera size={28} className="mx-auto mb-1" />
          <p className="text-xs">{label}なし</p>
        </div>
      )}
    </div>
  );
}
