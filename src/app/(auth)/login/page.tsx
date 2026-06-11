"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, UserRound } from "lucide-react";
import { signIn, signInAsGuest } from "@/lib/firebase/auth";
import { loginSchema, type LoginFormData } from "@/lib/validations";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true);
    setError("");
    try {
      await signIn(data.email, data.password);
      router.push("/mode-select");
    } catch {
      setError("メールアドレスまたはパスワードが正しくありません");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setGuestLoading(true);
    setError("");
    try {
      await signInAsGuest();
      router.push("/mode-select");
    } catch {
      setError("ゲストログインに失敗しました。しばらくしてから再試行してください。");
    } finally {
      setGuestLoading(false);
    }
  };

  const busy = loading || guestLoading;

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <h2 className="text-2xl font-bold text-slate-900 mb-6">ログイン</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            メールアドレス
          </label>
          <input
            {...register("email")}
            type="email"
            className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="example@company.com"
          />
          {errors.email && (
            <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            パスワード
          </label>
          <input
            {...register("password")}
            type="password"
            className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="••••••••"
          />
          {errors.password && (
            <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2.5 rounded-lg transition-colors"
        >
          <LogIn size={16} />
          {loading ? "ログイン中..." : "ログイン"}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-slate-200" />
        <span className="text-xs text-slate-400 font-medium">または</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>

      {/* Guest login */}
      <button
        onClick={handleGuest}
        disabled={busy}
        className="w-full flex items-center justify-center gap-2 border border-slate-300 hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-medium py-2.5 rounded-lg transition-colors"
      >
        <UserRound size={16} className="text-slate-500" />
        {guestLoading ? "ログイン中..." : "ゲストとして試す"}
      </button>
      <p className="text-center text-xs text-slate-400 mt-2">
        登録不要・データは端末に保存されません
      </p>

      <p className="text-center text-sm text-slate-500 mt-6">
        アカウントをお持ちでない方は{" "}
        <Link href="/register" className="text-blue-600 hover:underline">
          新規登録
        </Link>
      </p>
    </div>
  );
}
