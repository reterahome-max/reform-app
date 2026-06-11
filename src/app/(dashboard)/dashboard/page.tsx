import { ClipboardList, FileText, Users, TrendingUp } from "lucide-react";

const stats = [
  { label: "今月の調査件数", value: "12", icon: ClipboardList, color: "bg-blue-500" },
  { label: "見積作成数", value: "8", icon: FileText, color: "bg-green-500" },
  { label: "顧客数", value: "45", icon: Users, color: "bg-purple-500" },
  { label: "成約率", value: "67%", icon: TrendingUp, color: "bg-orange-500" },
];

export default function DashboardPage() {
  return (
    <div>
      <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-6">ダッシュボード</h2>

      <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-6 mb-6 md:mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
              <div className={`${stat.color} p-3 rounded-lg`}>
                <Icon size={24} className="text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">最近の調査</h3>
          <p className="text-slate-500 text-sm">調査データがここに表示されます</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">最近の見積</h3>
          <p className="text-slate-500 text-sm">見積データがここに表示されます</p>
        </div>
      </div>
    </div>
  );
}
