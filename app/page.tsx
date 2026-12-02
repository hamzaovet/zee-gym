"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Dumbbell,
  QrCode,
  Clock,
  Calendar,
  Coffee,
  Pill,
  Sparkles,
  Shield,
  Users,
  CheckCircle2,
  Phone,
  MapPin,
  Send,
  ShoppingBag,
  Droplets,
  Utensils,
  ExternalLink,
  Award,
  ArrowLeft,
  Monitor,
} from "lucide-react";
import PwaInstallButton from "@/components/PwaInstallButton";
import OrcaSignature from "@/components/OrcaSignature";

interface ScheduleSlot {
  days: string;
  hours: string;
  note?: string;
}

interface PlanItem {
  id: string;
  name: string;
  category: string;
  durationDays: number;
  sessionsCount: number;
  price: number;
  features: string[];
  maxFreezeDays: number;
}

interface ProductItem {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number;
  stockQuantity: number;
  isActive: boolean;
}

export default function ZeeGymLandingPage() {
  const [activeGender, setActiveGender] = useState<"MEN" | "WOMEN">("MEN");
  const [productFilter, setProductFilter] = useState<string>("ALL");
  const [planFilter, setPlanFilter] = useState<string>("ALL");

  const [settings, setSettings] = useState<any>(null);
  const [menSchedule, setMenSchedule] = useState<ScheduleSlot[]>([]);
  const [womenSchedule, setWomenSchedule] = useState<ScheduleSlot[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);

  // Lead form
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadGender, setLeadGender] = useState<"MALE" | "FEMALE">("MALE");
  const [leadInterest, setLeadInterest] = useState("بناء الأجسام واللياقة");
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadFeedback, setLeadFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setSettings(d.settings);
          setMenSchedule(d.menScheduleList || []);
          setWomenSchedule(d.womenScheduleList || []);
        }
      })
      .catch(() => {});

    fetch("/api/plans")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setPlans(d.plans || []);
      })
      .catch(() => {});

    fetch("/api/pos")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setProducts(d.products || []);
      })
      .catch(() => {});
  }, []);

  const handleTrialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadLoading(true);
    setLeadFeedback(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName,
          phone: leadPhone,
          gender: leadGender,
          interest: leadInterest,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLeadFeedback({ ok: true, msg: data.message });
        setLeadName("");
        setLeadPhone("");
      } else {
        setLeadFeedback({ ok: false, msg: data.error || "تعذر إرسال الطلب" });
      }
    } catch {
      setLeadFeedback({ ok: false, msg: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setLeadLoading(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (productFilter === "ALL") return true;
    if (productFilter === "CAFE") return p.category === "DRINKS" || p.category === "SNACKS";
    return p.category === productFilter;
  });

  const filteredPlans = plans.filter((pl) => {
    if (planFilter === "ALL") return true;
    return pl.category === planFilter;
  });

  const categoryBadge = (cat: string) => {
    switch (cat) {
      case "SUPPLEMENTS":
        return { label: "مكملات رياضية", cls: "bg-sky-50 text-sky-700 border-sky-200", icon: <Pill size={13} /> };
      case "DRINKS":
        return { label: "كافيه ومشروبات", cls: "bg-amber-50 text-amber-800 border-amber-200", icon: <Coffee size={13} /> };
      case "SNACKS":
        return { label: "بسكوت وسناكس", cls: "bg-orange-50 text-orange-700 border-orange-200", icon: <Utensils size={13} /> };
      default:
        return { label: "إكسسوارات الجيم", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: <ShoppingBag size={13} /> };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      {/* Top White Architectural Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/zee-logo.jpg"
              alt="ZEE GYM"
              className="w-11 h-11 rounded-2xl border border-slate-200 object-cover shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">
                  ZEE GYM
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black">
                  VIP CLUB
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-semibold">
                للرجال والسيدات • مكملات غذائية • كافيه
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-600">
            <a href="#schedule" className="hover:text-emerald-700 transition">
              مواعيد الرجال والسيدات
            </a>
            <a href="#cafe-supplements" className="hover:text-emerald-700 transition">
              المكملات والكافيه
            </a>
            <a href="#plans" className="hover:text-emerald-700 transition">
              باقات الاشتراك
            </a>
            <a href="#trial" className="hover:text-emerald-700 transition">
              حجز تجربة مجانية
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <PwaInstallButton variant="compact" target="landing" />
            <Link
              href="/card"
              className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold transition"
            >
              <QrCode size={14} className="text-emerald-600" />
              <span className="hidden sm:inline">كارت الجيم</span>
            </Link>
            <Link
              href="/member"
              className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition"
            >
              <Users size={14} />
              <span>كارت العضو (QR)</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-xs transition"
            >
              <Shield size={14} />
              <span>الإدارة</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Architectural White Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-100/70 pt-10 pb-14 sm:pt-14 sm:pb-20 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Hero Left/Right Text Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-extrabold text-slate-700">
              <Sparkles size={14} className="text-emerald-600" />
              <span>أحدث منظومة نادي رياضي متكامل • للرجال والسيدات</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-tight">
              قوة التمرين الاحترافي في{" "}
              <span className="zee-gradient-text">ZEE GYM</span>
              <br />
              <span className="text-xl sm:text-3xl font-extrabold text-slate-600">
                مواعيد مخصصة للرجال والسيدات • كارت QR ذكي • مكملات وكافيه
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              استمتع بتجربة تدريب استثنائية بمواعيد منظمة ومفصولة تماماً بين أوقات الشباب وأوقات السيدات بخصوصية تامة، مع متابعة InBody وكابتن شخصي، كارت عضوية برقم وكود QR يحمل صورتك واشتراكك ومواعيدك، وركن متكامل للمكملات الغذائية والمشروبات الصحية.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#trial"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-600/20 transition"
              >
                <span>احجز حصة تجريبية مجاناً</span>
                <ArrowLeft size={16} />
              </a>
              <Link
                href="/member"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-black text-sm shadow-xs transition"
              >
                <QrCode size={16} className="text-emerald-600" />
                <span>افتح كارت العضوية والـ QR</span>
              </Link>
              <a
                href={`tel:${settings?.phone || "01041497911"}`}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs transition"
              >
                <Phone size={15} className="text-emerald-400" />
                <span dir="ltr">{settings?.phone || "01041497911"}</span>
              </a>
              <a
                href={
                  settings?.googleMapsUrl ||
                  "https://www.bing.com/maps/default.aspx?v=2&where1=8%20Wali%20El%20Ahd%20St.%2C%20Cairo%2C%20Egypt%2C%2011256"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
              >
                <MapPin size={15} className="text-rose-600" />
                <span>8 شارع ولي العهد - حدائق القبة</span>
              </a>
            </div>

            {/* Key Architectural Pillars */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
                <Clock size={18} className="text-emerald-600 mb-1.5" />
                <div className="text-xs font-black text-slate-900">مواعيد منفصلة</div>
                <div className="text-[11px] text-slate-500">أيام وساعات للرجال والسيدات</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
                <QrCode size={18} className="text-sky-600 mb-1.5" />
                <div className="text-xs font-black text-slate-900">كارت QR ذكي</div>
                <div className="text-[11px] text-slate-500">بالصورة والاشتراك والموعد</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
                <Pill size={18} className="text-indigo-600 mb-1.5" />
                <div className="text-xs font-black text-slate-900">ركن المكملات</div>
                <div className="text-[11px] text-slate-500">بروتين وكرياتين أصلي</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
                <Coffee size={18} className="text-amber-600 mb-1.5" />
                <div className="text-xs font-black text-slate-900">ZEE كافيه</div>
                <div className="text-[11px] text-slate-500">مياه وقهوة وبسكوت صحي</div>
              </div>
            </div>
          </div>

          {/* Interactive Live Men vs Women Schedule Widget */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/zee-logo.jpg"
                    alt="ZEE GYM"
                    className="w-10 h-10 rounded-xl border border-slate-200 object-cover"
                  />
                  <div>
                    <h2 className="text-sm font-black text-slate-900">جدول المواعيد الرسمي اليومي</h2>
                    <p className="text-[11px] text-slate-500">تنظيم دقيق يضمن الخصوصية والراحة</p>
                  </div>
                </div>
                <Calendar size={18} className="text-slate-400" />
              </div>

              {/* Gender Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveGender("MEN")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                    activeGender === "MEN"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  🏋️ قسم الرجال (MEN)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGender("WOMEN")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                    activeGender === "WOMEN"
                      ? "bg-rose-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  ✨ قسم السيدات (LADIES)
                </button>
              </div>

              {/* Active Gender Slots */}
              <div className="space-y-2.5">
                {(activeGender === "MEN" ? menSchedule : womenSchedule).map((slot, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl p-3.5 border transition ${
                      activeGender === "MEN"
                        ? "bg-emerald-50/60 border-emerald-200"
                        : "bg-rose-50/60 border-rose-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">{slot.days}</span>
                      <span
                        dir="ltr"
                        className={`text-xs font-mono font-black px-2.5 py-0.5 rounded-lg bg-white border ${
                          activeGender === "MEN"
                            ? "text-emerald-700 border-emerald-200"
                            : "text-rose-700 border-rose-200"
                        }`}
                      >
                        {slot.hours}
                      </span>
                    </div>
                    {slot.note && (
                      <p className="text-[11px] text-slate-600 mt-1.5 font-medium">{slot.note}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
                <span>يُحدث الموعد مباشرة من لوحة الإدارة</span>
                <Link href="/member" className="text-emerald-700 font-black hover:underline">
                  استعرض جدولك بكارت الـ QR ←
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dual Men & Women Full Schedule Comparison Section */}
      <section id="schedule" className="py-14 max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black">
            <Clock size={14} />
            تنظيم الأوقات والأيام
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            مواعيد مستقلة للرجال والسيدات على مدار الأسبوع
          </h2>
          <p className="text-sm text-slate-600">
            حرصنا في ZEE GYM على تخصيص فترات واضحة ومريحة للرجال وأخرى بخصوصية كاملة للسيدات مع طاقم تدريب مخصص لكل فترة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* MEN Card */}
          <div className="zee-card zee-card-hover rounded-3xl p-6 sm:p-8 space-y-5 border-t-4 border-t-emerald-600">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  MEN POWER ZONE
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-2">أيام ومواعيد الرجال والشباب</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <Dumbbell size={24} />
              </div>
            </div>

            <div className="space-y-3">
              {menSchedule.map((slot, idx) => (
                <div key={idx} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-sm text-slate-900">{slot.days}</span>
                    <span dir="ltr" className="font-mono text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      {slot.hours}
                    </span>
                  </div>
                  {slot.note && <p className="text-xs text-slate-500">{slot.note}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* WOMEN Card */}
          <div className="zee-card zee-card-hover rounded-3xl p-6 sm:p-8 space-y-5 border-t-4 border-t-rose-500">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-black text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                  LADIES PRIVATE ZONE
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-2">أيام ومواعيد السيدات والبنات</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <Sparkles size={24} />
              </div>
            </div>

            <div className="space-y-3">
              {womenSchedule.map((slot, idx) => (
                <div key={idx} className="rounded-2xl bg-rose-50/40 border border-rose-100 p-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-sm text-slate-900">{slot.days}</span>
                    <span dir="ltr" className="font-mono text-xs font-black text-rose-700 bg-white px-2.5 py-1 rounded-lg border border-rose-200">
                      {slot.hours}
                    </span>
                  </div>
                  {slot.note && <p className="text-xs text-slate-500">{slot.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Supplements Store & ZEE Cafe Corner Showcase */}
      <section id="cafe-supplements" className="py-14 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black">
                <Coffee size={14} />
                ركن المكملات وكافيه ZEE GYM
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                المكملات الغذائية الأصلية • مشروبات الطاقة • بسكوت وسناكس
              </h2>
              <p className="text-sm text-slate-600 max-w-2xl">
                كل ما تحتاجه قبل وبعد تمرينك داخل النادي مباشرة: مكملات معتمدة بالجرعة أو العبوة، مياه معدنية باردة، قهوة وإسبريسو، شيك بروتين فريش، وبسكوت شوفان وبروتين بار.
              </p>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: "ALL", label: "الكل" },
                { key: "SUPPLEMENTS", label: "💊 المكملات" },
                { key: "DRINKS", label: "☕ مشروبات ومياه" },
                { key: "SNACKS", label: "🍪 بسكوت وسناكس" },
                { key: "ACCESSORIES", label: "🧤 إكسسوارات" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setProductFilter(t.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    productFilter === t.key
                      ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => {
              const badge = categoryBadge(product.category);
              return (
                <div
                  key={product.id}
                  className="rounded-2xl bg-slate-50/70 border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:bg-white hover:border-emerald-300 hover:shadow-md transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${badge.cls}`}
                      >
                        {badge.icon}
                        <span>{badge.label}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{product.code}</span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900 leading-snug">{product.name}</h3>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/80">
                    <div>
                      <span className="text-lg font-black text-emerald-700">{product.price}</span>
                      <span className="text-[11px] font-bold text-slate-500 mr-1">ج.م</span>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        product.stockQuantity > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {product.stockQuantity > 0 ? "متوفر بالكافيه" : "نفذت الكمية"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Subscription Plans */}
      <section id="plans" className="py-14 max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-black">
              <Award size={14} />
              العضويات والباقات
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              اختر باقة اشتراكك في ZEE GYM
            </h2>
            <p className="text-sm text-slate-600">
              كل باقة تشمل كارت عضوية QR إلكتروني بالصورة والمواعيد، وتقييم لياقة مبدئي.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: "ALL", label: "كل الباقات" },
              { key: "MEN", label: "باقات الرجال" },
              { key: "WOMEN", label: "باقات السيدات" },
              { key: "VIP_PT", label: "تدريب شخصي VIP" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPlanFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  planFilter === tab.key
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredPlans.map((plan) => (
            <div
              key={plan.id}
              className={`zee-card zee-card-hover rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                plan.category === "WOMEN"
                  ? "border-t-4 border-t-rose-500"
                  : plan.category === "VIP_PT"
                  ? "border-t-4 border-t-amber-500"
                  : "border-t-4 border-t-emerald-600"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {plan.category === "WOMEN"
                      ? "سيدات فقط"
                      : plan.category === "MEN"
                      ? "رجال"
                      : plan.category === "VIP_PT"
                      ? "VIP PT"
                      : "عضوية شاملة"}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{plan.durationDays} يوم</span>
                </div>

                <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>

                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-900">{plan.price}</span>
                  <span className="text-xs font-bold text-slate-500">ج.م</span>
                </div>

                <ul className="space-y-2 pt-2 border-t border-slate-100">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 font-medium">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                  {plan.maxFreezeDays > 0 && (
                    <li className="flex items-start gap-2 text-xs text-sky-700 font-bold">
                      <Droplets size={14} className="shrink-0 mt-0.5" />
                      <span>إمكانية تجميد الاشتراك حتى {plan.maxFreezeDays} يوم</span>
                    </li>
                  )}
                </ul>
              </div>

              <a
                href="#trial"
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs text-center transition"
              >
                اشترك الآن أو احجز معاينة
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Free Trial Lead Section + PWA Desktop Install Banner */}
      <section id="trial" className="py-14 bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black">
              ابدأ اليوم مجاناً
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              احجز حصة تمرين تجريبية مجانية في ZEE GYM
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              سجل اسمك ورقم موبايلك واختر القسم المناسب (رجال أو سيدات)، وسيقوم فريق الاستقبال بالتواصل معك فوراً وتجهيز كارت الـ QR الخاص بك.
            </p>

            <PwaInstallButton variant="banner" target="landing" />

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={settings?.facebookUrl || "https://www.facebook.com/ZEEGYM1/"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-black hover:bg-blue-100 transition"
              >
                <ExternalLink size={14} />
                <span>صفحة الفيسبوك (ZEEGYM1)</span>
              </a>
              <a
                href={settings?.instagramUrl || "https://www.instagram.com/zeegym1"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black hover:bg-rose-100 transition"
              >
                <ExternalLink size={14} />
                <span>إنستجرام (@zeegym1)</span>
              </a>
              <a
                href="/api/desktop-installer?target=admin"
                download="Install-ZeeGym-Admin.bat"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black hover:bg-slate-200 transition"
              >
                <Monitor size={14} />
                <span>أيقونة الإدارة للديسكتوب</span>
              </a>
            </div>
          </div>

          <form
            onSubmit={handleTrialSubmit}
            className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
          >
            <h3 className="text-lg font-black text-slate-900">استمارة الحجز السريع</h3>

            {leadFeedback && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold border ${
                  leadFeedback.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {leadFeedback.msg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الاسم بالكامل</label>
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الموبايل / واتساب</label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-right focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">القسم المطلوب</label>
                <select
                  value={leadGender}
                  onChange={(e) => setLeadGender(e.target.value as "MALE" | "FEMALE")}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold focus:outline-none focus:border-emerald-600"
                >
                  <option value="MALE">قسم الرجال (مواعيد الرجال)</option>
                  <option value="FEMALE">قسم السيدات (مواعيد السيدات)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الهدف التدريبي</label>
                <select
                  value={leadInterest}
                  onChange={(e) => setLeadInterest(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold focus:outline-none focus:border-emerald-600"
                >
                  <option value="بناء الأجسام واللياقة">بناء الأجسام واللياقة</option>
                  <option value="تخسيس ونحت قوام">تخسيس ونحت قوام</option>
                  <option value="تدريب شخصي VIP PT">تدريب شخصي VIP PT</option>
                  <option value="اشتراك سيدات شامل">اشتراك سيدات شامل</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={leadLoading}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              <Send size={16} />
              <span>{leadLoading ? "جاري تسجيل طلبك..." : "تأكيد حجز اليوم التجريبي"}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Architectural White Footer + Official Orca Signature */}
      <footer className="bg-slate-100 border-t border-slate-200 py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <img src="/zee-logo.jpg" alt="ZEE GYM" className="w-9 h-9 rounded-xl border border-slate-300" />
              <div>
                <div className="font-black text-slate-900">ZEE GYM • زي جيم الرياضي</div>
                <div className="text-[11px] text-slate-500">
                  {settings?.address || "8 شارع ولي العهد - حدائق القبة - القاهرة"} •{" "}
                  <span dir="ltr" className="font-bold text-emerald-700">
                    {settings?.phone || "01041497911"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 font-bold">
              <Link href="/member" className="hover:text-emerald-700">بوابة العضو وكارت QR</Link>
              <Link href="/card" className="hover:text-emerald-700">كارت وباركود الجيم</Link>
              <Link href="/admin" className="hover:text-emerald-700">لوحة تحكم الإدارة</Link>
            </div>
          </div>

          <OrcaSignature />
        </div>
      </footer>
    </div>
  );
}
