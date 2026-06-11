import Link from "next/link";
import { Plus } from "lucide-react";

export default function SurveysPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900">現地調査</h2>
        <Link
          href="/surveys/new"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          新規調査作成
        </Link>
      </div>
      <div className="bg-white rounded-xl shadow-sm p-6">
        <p className="text-slate-500">調査一覧がここに表示されます</p>
      </div>
    </div>
  );
}
