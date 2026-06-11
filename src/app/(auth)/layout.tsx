export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">ReformPro</h1>
          <p className="text-blue-200 mt-2">現地調査・自動見積システム</p>
        </div>
        {children}
      </div>
    </div>
  );
}
