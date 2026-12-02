"use client";

import React, { useEffect, useState } from "react";
import { Download, Monitor, Smartphone, CheckCircle, Sparkles, X, Share2 } from "lucide-react";

interface PwaInstallButtonProps {
  className?: string;
  variant?: "button" | "compact" | "banner";
  target?: "admin" | "member" | "card" | "landing";
  customLabel?: string;
}

export default function PwaInstallButton({
  className = "",
  variant = "button",
  target = "landing",
  customLabel,
}: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isWindows, setIsWindows] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [installSuccess, setInstallSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandalone) {
      setIsInstalled(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsWindows(ua.includes("win"));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallSuccess(true);
      setDeferredPrompt(null);
      setTimeout(() => setInstallSuccess(false), 5000);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setIsInstalled(true);
          setInstallSuccess(true);
        }
        setDeferredPrompt(null);
      } catch {
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  if (isInstalled && !installSuccess) {
    return null;
  }

  const installerUrl = `/api/desktop-installer?target=${target}`;
  const defaultLabel =
    target === "admin"
      ? "تثبيت أيقونة الإدارة"
      : target === "member"
      ? "تثبيت كارت العضو"
      : isWindows
      ? "تثبيت للكمبيوتر والموبايل"
      : "تثبيت تطبيق ZEE GYM";

  return (
    <>
      {variant === "compact" ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer shadow-xs ${className}`}
          title="تثبيت تطبيق ZEE GYM كأيقونة مستقلة"
        >
          {isWindows ? <Monitor size={14} className="text-emerald-600" /> : <Smartphone size={14} className="text-emerald-600" />}
          <span>{customLabel || (isWindows ? "تثبيت التطبيق" : "تثبيت التطبيق")}</span>
        </button>
      ) : variant === "banner" ? (
        <div
          className={`p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm flex flex-wrap items-center justify-between gap-3 ${className}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <Smartphone size={20} />
            </div>
            <div className="text-right">
              <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <span>تطبيق ZEE GYM على الموبايل والكمبيوتر</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[10px] text-emerald-800 font-bold">
                  PWA سريع
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                افتح كارت الـ QR والمواعيد فوراً من الشاشة الرئيسية بضغطة واحدة.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleInstallClick}
            className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs transition flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Download size={14} />
            <span>{customLabel || "تثبيت التطبيق الآن"}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs transition flex items-center gap-2 shadow-sm cursor-pointer ${className}`}
        >
          {isWindows ? <Monitor size={15} /> : <Smartphone size={15} />}
          <span>{customLabel || defaultLabel}</span>
        </button>
      )}

      {installSuccess && (
        <div
          className="fixed bottom-5 left-5 z-50 p-4 rounded-2xl bg-white border border-emerald-300 text-slate-900 flex items-center gap-3 shadow-xl"
          dir="rtl"
        >
          <CheckCircle className="text-emerald-600" size={20} />
          <div>
            <div className="text-xs font-black text-slate-900">تم تثبيت تطبيق ZEE GYM بنجاح!</div>
            <div className="text-[11px] text-slate-500">
              أصبح التطبيق متاحاً الآن على شاشتك الرئيسية لفتحه مباشرة.
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl text-slate-900 relative space-y-4 text-right">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">تثبيت تطبيق ZEE GYM • زي جيم</h3>
                  <p className="text-[11px] text-slate-500">على الكمبيوتر المكتبي والهاتف المحمول</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              {isWindows && (
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <div className="font-black text-emerald-900 text-xs flex items-center gap-2">
                    <Monitor size={16} className="text-emerald-600" />
                    <span>لأجهزة الكمبيوتر والديسكتوب (Windows):</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    حمل أداة التثبيت الفوري لإنشاء أيقونة <strong>ZEE GYM</strong> على سطح المكتب وقائمة Start، وتشغيل المنظومة كبرنامج مستقل.
                  </p>
                  <div className="pt-1">
                    <a
                      href={installerUrl}
                      download={`Install-ZeeGym-${target}.bat`}
                      className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm text-center cursor-pointer transition"
                    >
                      <Download size={14} />
                      <span>تحميل وتثبيت أيقونة الديسكتوب (.bat)</span>
                    </a>
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Smartphone size={15} className="text-emerald-600" />
                  <span>لهواتف الأندرويد (Android Chrome):</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 pr-2 leading-relaxed">
                  <li>اضغط على القائمة (⋮) أعلى المتصفح.</li>
                  <li>اختر <strong>«تثبيت التطبيق» (Install App)</strong> أو «إضافة إلى الشاشة الرئيسية».</li>
                  <li>سيتحول إلى تطبيق كامل بأيقونة ZEE GYM على هاتفك.</li>
                </ol>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Share2 size={15} className="text-sky-600" />
                  <span>لهواتف الآيفون (iPhone Safari):</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 pr-2 leading-relaxed">
                  <li>اضغط على زر المشاركة <strong>(Share)</strong> أسفل Safari.</li>
                  <li>اختر <strong>«إضافة إلى الصفحة الرئيسية» (Add to Home Screen)</strong>.</li>
                  <li>اضغط <strong>إضافة (Add)</strong> ليظهر مع تطبيقاتك فوراً.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </>
  );
}
