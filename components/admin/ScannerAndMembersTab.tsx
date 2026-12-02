"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  UserPlus,
  Search,
  Printer,
  CheckCircle2,
  XCircle,
  Snowflake,
  RefreshCw,
  Trash2,
  Camera,
  User,
  Clock,
  Upload,
  X,
} from "lucide-react";

interface ScannerAndMembersProps {
  mode: "SCANNER" | "MEMBERS";
  staffUser: any;
  plans: any[];
  coaches: any[];
}

export default function ScannerAndMembersTab({
  mode,
  staffUser,
  plans,
  coaches,
}: ScannerAndMembersProps) {
  // Scanner State
  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanLoading, setScanLoading] = useState(false);
  const [todayCheckIns, setTodayCheckIns] = useState<any[]>([]);

  // Members State
  const [members, setMembers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [showAddModal, setShowAddModal] = useState(false);
  const [cardPreviewMember, setCardPreviewMember] = useState<any>(null);
  const [cardQrImg, setCardQrImg] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // New member form
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    gender: "MALE",
    allowedSchedule: "",
    photoUrl: "",
    lockerNumber: "",
    assignedCoachId: "",
    planId: "",
    paidAmount: "",
    notes: "",
  });

  const loadAttendance = async () => {
    try {
      const res = await fetch("/api/attendance?limit=25");
      const data = await res.json();
      if (data.success) setTodayCheckIns(data.checkIns || []);
    } catch {}
  };

  const loadMembers = async () => {
    try {
      const qs = new URLSearchParams();
      if (searchTerm) qs.set("search", searchTerm);
      if (genderFilter !== "ALL") qs.set("gender", genderFilter);
      const res = await fetch(`/api/members?${qs.toString()}`);
      const data = await res.json();
      if (data.success) setMembers(data.members || []);
    } catch {}
  };

  useEffect(() => {
    loadAttendance();
    loadMembers();
  }, [searchTerm, genderFilter]);

  const handleScanCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    setScanLoading(true);
    try {
      const val = scanInput.trim();
      const payload =
        val.startsWith("{")
          ? { qrData: val, checkedByName: staffUser.name }
          : val.toUpperCase().startsWith("ZEE-")
          ? { memberCode: val.toUpperCase(), checkedByName: staffUser.name }
          : { phone: val, checkedByName: staffUser.name };

      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setScanResult(data);
      if (data.valid) {
        setScanInput("");
        loadAttendance();
      }
    } catch {
      setScanResult({ valid: false, message: "خطأ في الاتصال بالخادم" });
    } finally {
      setScanLoading(false);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.success && data.url) {
        setForm((prev) => ({ ...prev, photoUrl: data.url }));
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          paidAmount: form.paidAmount ? Number(form.paidAmount) : undefined,
          createdBy: staffUser.username,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setForm({
          name: "",
          phone: "",
          email: "",
          gender: "MALE",
          allowedSchedule: "",
          photoUrl: "",
          lockerNumber: "",
          assignedCoachId: "",
          planId: "",
          paidAmount: "",
          notes: "",
        });
        loadMembers();
      } else {
        alert(data.error || "تعذر إضافة المشترك");
      }
    } catch {
      alert("حدث خطأ أثناء الحفظ");
    }
  };

  const handleMemberAction = async (id: string, action: string, extra?: any) => {
    const res = await fetch("/api/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, createdBy: staffUser.username, ...extra }),
    });
    const data = await res.json();
    if (data.success) loadMembers();
    else alert(data.error || "فشل التنفيذ");
  };

  const handleDeleteMember = async (id: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف المشترك (${name}) نهائياً؟`)) return;
    const res = await fetch(`/api/members?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) loadMembers();
  };

  const openQrCardPreview = async (m: any) => {
    setCardPreviewMember(m);
    const payload = JSON.stringify({
      code: m.memberCode,
      phone: m.phone,
      name: m.name,
      gender: m.gender,
    });
    const qr = await QRCode.toDataURL(payload, {
      width: 300,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    });
    setCardQrImg(qr);
  };

  if (mode === "SCANNER") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                <QrCode size={22} />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">مسح كارت العضو والـ QR وتسجيل الدخول</h2>
                <p className="text-xs text-slate-500">
                  امسح بـ Barcode Scanner أو اكتب كود العضو (مثل ZEE-1001) أو رقم الهاتف
                </p>
              </div>
            </div>

            <form onSubmit={handleScanCheckIn} className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="امسح QR أو اكتب ZEE-1001 أو 010..."
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-300 text-sm font-bold focus:outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={scanLoading}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer transition"
              >
                {scanLoading ? "فحص..." : "تحقق ودخول"}
              </button>
            </form>

            {scanResult && (
              <div
                className={`rounded-3xl p-5 border-2 space-y-4 ${
                  scanResult.valid
                    ? "bg-emerald-50/70 border-emerald-300"
                    : "bg-rose-50/80 border-rose-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  {scanResult.valid ? (
                    <CheckCircle2 size={28} className="text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle size={28} className="text-rose-600 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-black text-slate-900">{scanResult.message}</div>
                    {scanResult.plan && (
                      <div className="text-xs text-slate-700 font-bold">
                        الباقة: {scanResult.plan.name} • متبقي{" "}
                        <span className="text-emerald-700">{scanResult.plan.daysRemaining} يوم</span>
                      </div>
                    )}
                  </div>
                </div>

                {scanResult.member && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                      {scanResult.member.photoUrl ? (
                        <img
                          src={scanResult.member.photoUrl}
                          alt={scanResult.member.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={30} className="text-slate-400" />
                      )}
                    </div>
                    <div className="space-y-1 flex-1 min-w-[180px]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-black">
                          {scanResult.member.memberCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                            scanResult.member.gender === "FEMALE"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {scanResult.member.gender === "FEMALE" ? "سيدات" : "رجال"}
                        </span>
                      </div>
                      <div className="text-base font-black text-slate-900">{scanResult.member.name}</div>
                      <div className="text-xs text-slate-500">
                        الكابتن: {scanResult.member.assignedCoach} • الدولاب:{" "}
                        {scanResult.member.lockerNumber || "—"}
                      </div>
                      {scanResult.member.allowedSchedule && (
                        <div className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                          موعد خاص: {scanResult.member.allowedSchedule}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {scanResult.genderScheduleList?.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
                    <div className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                      <Clock size={13} className="text-emerald-600" />
                      <span>المواعيد الرسمية لهذا القسم:</span>
                    </div>
                    {scanResult.genderScheduleList.map((s: any, i: number) => (
                      <div key={i} className="flex justify-between text-[11px] text-slate-600">
                        <span className="font-bold">{s.days}</span>
                        <span dir="ltr" className="font-mono font-bold text-slate-900">{s.hours}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Today's Attendance Feed */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">سجل دخول اليوم ({todayCheckIns.length})</h3>
            <button
              type="button"
              onClick={loadAttendance}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <RefreshCw size={14} />
            </button>
          </div>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {todayCheckIns.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">لم يسجل حضور اليوم بعد.</p>
            ) : (
              todayCheckIns.map((ci) => (
                <div
                  key={ci.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center">
                      {ci.member?.photoUrl ? (
                        <img src={ci.member.photoUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User size={18} className="text-slate-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">
                        {ci.member?.name}{" "}
                        <span className="font-mono text-[10px] text-emerald-700">({ci.member?.memberCode})</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{ci.notes}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {new Date(ci.checkInTime).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // MEMBERS MODE
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute right-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم أو الكود ZEE-1001 أو رقم الهاتف..."
              className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold focus:outline-none focus:border-emerald-600"
            />
          </div>
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold"
          >
            <option value="ALL">الكل (رجال وسيدات)</option>
            <option value="MALE">الرجال فقط</option>
            <option value="FEMALE">السيدات فقط</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <UserPlus size={15} />
          <span>إضافة مشترك جديد + QR</span>
        </button>
      </div>

      {/* Members Table / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {members.map((m) => {
          const sub = m.subscriptions?.[0];
          const isLadies = m.gender === "FEMALE";
          return (
            <div
              key={m.id}
              className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 hover:border-emerald-300 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-14 h-14 rounded-2xl border-2 overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 ${
                      isLadies ? "border-rose-300" : "border-emerald-300"
                    }`}
                  >
                    {m.photoUrl ? (
                      <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                    ) : (
                      <User size={24} className="text-slate-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-black px-2 py-0.5 rounded bg-slate-900 text-white">
                        {m.memberCode}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded ${
                          isLadies ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {isLadies ? "سيدات" : "رجال"}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 mt-1">{m.name}</h4>
                    <p className="text-[11px] text-slate-500 font-mono" dir="ltr">
                      {m.phone}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    m.status === "ACTIVE"
                      ? "bg-emerald-100 text-emerald-800"
                      : m.status === "FROZEN"
                      ? "bg-sky-100 text-sky-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {m.status === "ACTIVE" ? "نشط" : m.status === "FROZEN" ? "مجمد" : "منتهي"}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">الباقة:</span>
                  <span className="font-black text-slate-900">{sub?.plan?.name || "بدون اشتراك"}</span>
                </div>
                {sub?.endDate && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">ينتهي في:</span>
                    <span className="font-bold text-slate-800">
                      {new Date(sub.endDate).toLocaleDateString("ar-EG")}
                    </span>
                  </div>
                )}
                {m.allowedSchedule && (
                  <div className="text-amber-800 font-bold pt-1 border-t border-slate-200">
                    📅 {m.allowedSchedule}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => openQrCardPreview(m)}
                  className="flex-1 py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <QrCode size={13} />
                  <span>كارت QR</span>
                </button>
                {m.status === "FROZEN" ? (
                  <button
                    type="button"
                    onClick={() => handleMemberAction(m.id, "UNFREEZE")}
                    className="py-2 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-black cursor-pointer"
                  >
                    فك تجميد
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleMemberAction(m.id, "FREEZE", { freezeDays: 7 })}
                    className="py-2 px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-black cursor-pointer"
                    title="تجميد 7 أيام"
                  >
                    <Snowflake size={13} />
                  </button>
                )}
                {plans[0] && (
                  <button
                    type="button"
                    onClick={() => {
                      const plan = plans[0];
                      handleMemberAction(m.id, "RENEW", { planId: plan.id, paidAmount: plan.price });
                    }}
                    className="py-2 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-black cursor-pointer"
                    title="تجديد فوري"
                  >
                    تجديد
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteMember(m.id, m.name)}
                  className="py-2 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">تسجيل مشترك جديد وإصدار كود QR</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="الاسم الكامل *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                />
                <input
                  required
                  dir="ltr"
                  placeholder="رقم الهاتف * (010...)"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-right font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="MALE">قسم الرجال (MEN)</option>
                  <option value="FEMALE">قسم السيدات (LADIES)</option>
                </select>
                <input
                  placeholder="أيام ومواعيد الحضور المخصصة للعضو"
                  value={form.allowedSchedule}
                  onChange={(e) => setForm({ ...form, allowedSchedule: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={form.planId}
                  onChange={(e) => {
                    const p = plans.find((pl) => pl.id === e.target.value);
                    setForm({ ...form, planId: e.target.value, paidAmount: p ? String(p.price) : "" });
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="">اختر باقة الاشتراك</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.price} ج.م)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="المبلغ المدفوع (ج.م)"
                  value={form.paidAmount}
                  onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={form.assignedCoachId}
                  onChange={(e) => setForm({ ...form, assignedCoachId: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="">اختر المدرب المسؤول</option>
                  {coaches.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="رقم الخزينة / الدولاب"
                  value={form.lockerNumber}
                  onChange={(e) => setForm({ ...form, lockerNumber: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                />
              </div>

              {/* Member Photo URL or Upload */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Camera size={14} className="text-emerald-600" />
                  <span>صورة المشترك (تظهر على كارت الـ QR وعند الدخول)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="رابط الصورة أو ارفع ملف صورة"
                    value={form.photoUrl}
                    onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300"
                  />
                  <label className="px-3 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer inline-flex items-center gap-1">
                    <Upload size={13} />
                    <span>{uploadingPhoto ? "رفع..." : "رفع صورة"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm cursor-pointer"
              >
                حفظ المشترك وإصدار الكارت الرقمي
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Printable Member QR Card Modal */}
      {cardPreviewMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
              <h3 className="text-sm font-black text-slate-900">كارت العضوية الشخصي والـ QR</h3>
              <button
                type="button"
                onClick={() => setCardPreviewMember(null)}
                className="p-1.5 rounded-xl bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-3xl border-2 border-slate-200 bg-slate-50 p-5 space-y-4 text-center">
              <div className="flex items-center justify-between">
                <img src="/zee-logo.jpg" alt="ZEE GYM" className="w-10 h-10 rounded-xl border border-slate-200" />
                <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                  {cardPreviewMember.memberCode}
                </span>
              </div>

              <div className="flex items-center gap-3 text-right bg-white p-3 rounded-2xl border border-slate-200">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                  {cardPreviewMember.photoUrl ? (
                    <img src={cardPreviewMember.photoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User size={28} className="text-slate-400" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-black text-slate-900">{cardPreviewMember.name}</div>
                  <div className="text-xs text-slate-500">
                    {cardPreviewMember.gender === "FEMALE" ? "قسم السيدات" : "قسم الرجال"} •{" "}
                    {cardPreviewMember.subscriptions?.[0]?.plan?.name || "عضوية نشطة"}
                  </div>
                  {cardPreviewMember.allowedSchedule && (
                    <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                      {cardPreviewMember.allowedSchedule}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-slate-200 inline-block mx-auto">
                {cardQrImg && <img src={cardQrImg} alt="QR" className="w-40 h-40 object-contain" />}
              </div>

              <div className="text-[10px] text-slate-500 font-bold">
                ZEE GYM VIP Card • تطوير Orca Tech (01018671000)
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer print:hidden"
            >
              <Printer size={15} />
              <span>طباعة كارت المشترك الآن</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
