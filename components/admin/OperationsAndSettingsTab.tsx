"use client";

import React, { useEffect, useState } from "react";
import {
  Wrench,
  Award,
  Activity,
  MessageSquare,
  Shield,
  Clock,
  Save,
  UserCheck,
  Send,
  Trash2,
  Plus,
  Lock,
  Unlock,
  PhoneCall,
} from "lucide-react";

interface OpsSettingsProps {
  mode: "EQUIPMENT" | "PLANS" | "TRAINING" | "CHAT" | "STAFF";
  staffUser: any;
  members: any[];
  plans: any[];
  onRefreshCore: () => void;
}

export default function OperationsAndSettingsTab({
  mode,
  staffUser,
  members,
  plans,
  onRefreshCore,
}: OpsSettingsProps) {
  const isMaestro = staffUser.username === "maestro" || staffUser.role === "OWNER";

  // Equipment State
  const [equipment, setEquipment] = useState<any[]>([]);
  const [eqSummary, setEqSummary] = useState<any>(null);
  const [eqForm, setEqForm] = useState({ name: "", category: "STRENGTH", purchasePrice: "", brand: "" });

  // Plans & Leads State
  const [leads, setLeads] = useState<any[]>([]);
  const [planForm, setPlanForm] = useState({
    name: "",
    category: "MEN",
    durationDays: "30",
    price: "",
    maxFreezeDays: "7",
    featuresText: "دخول غير محدود، كارت QR شخصي، متابعة الكابتن",
  });

  // Training (InBody & Workout Plan) State
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [inbodyForm, setInbodyForm] = useState({ weight: "", height: "", muscleMass: "", bodyFatPercent: "" });
  const [workoutForm, setWorkoutForm] = useState({ title: "", workoutDetails: "", dietDetails: "" });

  // Chat State
  const [threads, setThreads] = useState<any[]>([]);
  const [activeThreadId, setActiveThreadId] = useState("");
  const [threadMessages, setThreadMessages] = useState<any[]>([]);
  const [chatReply, setChatReply] = useState("");

  // Staff & Settings State
  const [staffList, setStaffList] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({
    name: "",
    username: "",
    password: "",
    pin: "",
    role: "COACH_MEN",
    gender: "MALE",
    phone: "",
  });
  const [settingsForm, setSettingsForm] = useState<any>(null);
  const [menSlots, setMenSlots] = useState<any[]>([]);
  const [womenSlots, setWomenSlots] = useState<any[]>([]);

  const loadEquipment = async () => {
    const res = await fetch("/api/equipment");
    const d = await res.json();
    if (d.success) {
      setEquipment(d.equipment || []);
      setEqSummary(d.summary);
    }
  };

  const loadLeads = async () => {
    const res = await fetch("/api/leads");
    const d = await res.json();
    if (d.success) setLeads(d.leads || []);
  };

  const loadThreads = async () => {
    const res = await fetch("/api/chat");
    const d = await res.json();
    if (d.success) setThreads(d.threads || []);
  };

  const loadStaffAndSettings = async () => {
    const [uRes, sRes] = await Promise.all([
      fetch(`/api/auth/users?requester=${encodeURIComponent(staffUser.username)}`),
      fetch("/api/settings"),
    ]);
    const uData = await uRes.json();
    const sData = await sRes.json();
    if (uData.success) setStaffList(uData.users || []);
    if (sData.success) {
      setSettingsForm(sData.settings);
      setMenSlots(sData.menScheduleList || []);
      setWomenSlots(sData.womenScheduleList || []);
    }
  };

  useEffect(() => {
    if (mode === "EQUIPMENT") loadEquipment();
    if (mode === "PLANS") loadLeads();
    if (mode === "CHAT") loadThreads();
    if (mode === "STAFF") loadStaffAndSettings();
  }, [mode]);

  useEffect(() => {
    if (mode === "CHAT" && activeThreadId) {
      fetch(`/api/chat?memberId=${activeThreadId}&readerType=STAFF`)
        .then((r) => r.json())
        .then((d) => d.success && setThreadMessages(d.messages || []));
    }
  }, [mode, activeThreadId]);

  if (mode === "EQUIPMENT") {
    return (
      <div className="space-y-6">
        {eqSummary && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500 font-bold">إجمالي قيمة الأجهزة</div>
              <div className="text-xl font-black text-slate-900 mt-1">{eqSummary.totalAssetValue} ج.م</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500 font-bold">الإهلاك المتراكم</div>
              <div className="text-xl font-black text-amber-600 mt-1">{eqSummary.totalAccumulatedDepreciation} ج.م</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500 font-bold">صافي القيمة الدفترية</div>
              <div className="text-xl font-black text-emerald-700 mt-1">{eqSummary.totalNetBookValue} ج.م</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await fetch("/api/equipment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(eqForm),
              });
              const d = await r.json();
              if (d.success) {
                setEqForm({ name: "", category: "STRENGTH", purchasePrice: "", brand: "" });
                loadEquipment();
              }
            }}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs h-fit"
          >
            <h3 className="text-sm font-black flex items-center gap-2">
              <Wrench size={16} className="text-emerald-600" />
              <span>إضافة جهاز رياضي للأصول</span>
            </h3>
            <input
              required
              placeholder="اسم الجهاز (مثال: جهاز سميث بريس)"
              value={eqForm.name}
              onChange={(e) => setEqForm({ ...eqForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <select
              value={eqForm.category}
              onChange={(e) => setEqForm({ ...eqForm, category: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            >
              <option value="CARDIO">كارديو ومشايات</option>
              <option value="STRENGTH">أجهزة قوة وحديد</option>
              <option value="FREE_WEIGHTS">أوزان حرة</option>
            </select>
            <input
              placeholder="الماركة / البراند"
              value={eqForm.brand}
              onChange={(e) => setEqForm({ ...eqForm, brand: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <input
              required
              type="number"
              placeholder="سعر الشراء (ج.م)"
              value={eqForm.purchasePrice}
              onChange={(e) => setEqForm({ ...eqForm, purchasePrice: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
              حفظ في سجل الأصول
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-black">قائمة أجهزة الصالة وحالة الصيانة ({equipment.length})</h3>
            <div className="space-y-2.5">
              {equipment.map((eq) => (
                <div key={eq.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-black text-slate-900">
                      {eq.name} <span className="font-mono text-[10px] text-slate-500">({eq.equipmentCode})</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      إهلاك شهري: {eq.financials?.monthlyDepreciation} ج.م • القيمة الدفترية: {eq.financials?.netBookValue} ج.م
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/equipment/maintenance", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          equipmentId: eq.id,
                          description: "صيانة وتزييت دوري",
                          performedByName: staffUser.name,
                        }),
                      });
                      loadEquipment();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-black cursor-pointer"
                  >
                    تسجيل صيانة سريعة
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "PLANS") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await fetch("/api/plans", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...planForm,
                  features: planForm.featuresText.split("،").map((s) => s.trim()).filter(Boolean),
                }),
              });
              const d = await r.json();
              if (d.success) {
                setPlanForm({
                  name: "",
                  category: "MEN",
                  durationDays: "30",
                  price: "",
                  maxFreezeDays: "7",
                  featuresText: "دخول غير محدود، كارت QR شخصي",
                });
                onRefreshCore();
              }
            }}
            className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-black flex items-center gap-2">
              <Award size={16} className="text-emerald-600" />
              <span>إنشاء باقة اشتراك جديدة</span>
            </h3>
            <input
              required
              placeholder="اسم الباقة (مثال: اشتراك شهري رجال)"
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={planForm.category}
                onChange={(e) => setPlanForm({ ...planForm, category: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              >
                <option value="MEN">رجال</option>
                <option value="WOMEN">سيدات</option>
                <option value="UNISEX">شاملة</option>
                <option value="VIP_PT">VIP PT</option>
              </select>
              <input
                required
                type="number"
                placeholder="الأيام"
                value={planForm.durationDays}
                onChange={(e) => setPlanForm({ ...planForm, durationDays: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              />
              <input
                required
                type="number"
                placeholder="السعر"
                value={planForm.price}
                onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              />
            </div>
            <input
              placeholder="المميزات مفصولة بفاصلة"
              value={planForm.featuresText}
              onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
              إضافة الباقة
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5">
            <h3 className="text-sm font-black">الباقات الفعالة ({plans.length})</h3>
            {plans.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                <div>
                  <span className="font-black text-slate-900">{p.name}</span>
                  <span className="text-slate-500 mr-2">({p.price} ج.م / {p.durationDays} يوم)</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/plans?id=${p.id}`, { method: "DELETE" });
                    onRefreshCore();
                  }}
                  className="text-rose-600 p-1 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-black flex items-center gap-2">
            <PhoneCall size={16} className="text-emerald-600" />
            <span>طلبات التجربة المجانية من الموقع ({leads.length})</span>
          </h3>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {leads.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">لا توجد طلبات واردة بعد.</p>
            ) : (
              leads.map((l) => (
                <div key={l.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <div className="font-black text-slate-900">
                      {l.name}{" "}
                      <span className={l.gender === "FEMALE" ? "text-rose-600" : "text-emerald-700"}>
                        ({l.gender === "FEMALE" ? "سيدات" : "رجال"})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{l.interest}</div>
                  </div>
                  <a dir="ltr" href={`tel:${l.phone}`} className="font-mono font-black text-emerald-700 hover:underline">
                    {l.phone}
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (mode === "TRAINING") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-12 bg-white border border-slate-200 rounded-3xl p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-black text-slate-700">اختر المتدرب لتسجيل القياس أو الخطة:</span>
          <select
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            className="flex-1 min-w-[240px] px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold"
          >
            <option value="">-- اختر عضو --</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.memberCode} — {m.gender === "FEMALE" ? "سيدات" : "رجال"})
              </option>
            ))}
          </select>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedMemberId) return alert("اختر العضو أولاً");
            const r = await fetch("/api/inbody", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ memberId: selectedMemberId, ...inbodyForm }),
            });
            const d = await r.json();
            if (d.success) {
              setInbodyForm({ weight: "", height: "", muscleMass: "", bodyFatPercent: "" });
              alert("✅ تم حفظ قياس InBody بنجاح");
            }
          }}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-black flex items-center gap-2">
            <Activity size={16} className="text-emerald-600" />
            <span>تسجيل قياس InBody جديد</span>
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="number"
              step="0.1"
              placeholder="الوزن (كجم) *"
              value={inbodyForm.weight}
              onChange={(e) => setInbodyForm({ ...inbodyForm, weight: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <input
              type="number"
              placeholder="الطول (سم)"
              value={inbodyForm.height}
              onChange={(e) => setInbodyForm({ ...inbodyForm, height: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <input
              type="number"
              step="0.1"
              placeholder="كتلة العضلات (كجم)"
              value={inbodyForm.muscleMass}
              onChange={(e) => setInbodyForm({ ...inbodyForm, muscleMass: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <input
              type="number"
              step="0.1"
              placeholder="نسبة الدهون %"
              value={inbodyForm.bodyFatPercent}
              onChange={(e) => setInbodyForm({ ...inbodyForm, bodyFatPercent: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 text-white font-black cursor-pointer">
            حفظ القياس للمشترك
          </button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedMemberId) return alert("اختر العضو أولاً");
            const r = await fetch("/api/workout-plans", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ memberId: selectedMemberId, coachId: staffUser.id, ...workoutForm }),
            });
            const d = await r.json();
            if (d.success) {
              setWorkoutForm({ title: "", workoutDetails: "", dietDetails: "" });
              alert("✅ تم إرسال الخطة التدريبية والغذائية لحساب المشترك");
            }
          }}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-black">كتابة برنامج تمرين وتغذية للعضو</h3>
          <input
            required
            placeholder="عنوان الخطة (مثال: برنامج تضخيم Push Pull Legs)"
            value={workoutForm.title}
            onChange={(e) => setWorkoutForm({ ...workoutForm, title: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          />
          <textarea
            rows={3}
            placeholder="تفاصيل جدول التمرين..."
            value={workoutForm.workoutDetails}
            onChange={(e) => setWorkoutForm({ ...workoutForm, workoutDetails: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
          />
          <textarea
            rows={2}
            placeholder="تفاصيل النظام الغذائي..."
            value={workoutForm.dietDetails}
            onChange={(e) => setWorkoutForm({ ...workoutForm, dietDetails: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
            نشر الخطة على كارت العضو
          </button>
        </form>
      </div>
    );
  }

  if (mode === "CHAT") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-slate-200 rounded-3xl p-5">
        <div className="lg:col-span-4 border-l border-slate-100 pl-4 space-y-2">
          <h3 className="text-sm font-black flex items-center gap-2 mb-3">
            <MessageSquare size={16} className="text-emerald-600" />
            <span>محادثات الأعضاء ({threads.length})</span>
          </h3>
          {threads.map((t) => (
            <button
              key={t.memberId}
              type="button"
              onClick={() => setActiveThreadId(t.memberId)}
              className={`w-full text-right p-3 rounded-2xl border text-xs cursor-pointer transition ${
                activeThreadId === t.memberId
                  ? "bg-emerald-50 border-emerald-300"
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="flex justify-between font-black">
                <span>{t.name}</span>
                {t.unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">{t.unreadCount}</span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">{t.lastMessage?.content}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 flex flex-col justify-between min-h-[340px]">
          <div className="space-y-2.5 max-h-72 overflow-y-auto p-3 bg-slate-50 rounded-2xl border border-slate-200">
            {!activeThreadId ? (
              <p className="text-xs text-slate-400 text-center py-12">اختر محادثة من القائمة الجانبية</p>
            ) : (
              threadMessages.map((m) => (
                <div key={m.id} className={`flex ${m.senderType === "STAFF" ? "justify-start" : "justify-end"}`}>
                  <div
                    className={`px-3.5 py-2 rounded-2xl text-xs max-w-[75%] ${
                      m.senderType === "STAFF"
                        ? "bg-slate-900 text-white"
                        : "bg-white border border-slate-200 text-slate-900"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
          </div>
          {activeThreadId && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatReply.trim()) return;
                const r = await fetch("/api/chat", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    senderType: "STAFF",
                    senderId: staffUser.id,
                    receiverType: "MEMBER",
                    memberId: activeThreadId,
                    staffId: staffUser.id,
                    content: chatReply.trim(),
                  }),
                });
                const d = await r.json();
                if (d.success) {
                  setThreadMessages((p) => [...p, d.message]);
                  setChatReply("");
                }
              }}
              className="flex gap-2 mt-3"
            >
              <input
                value={chatReply}
                onChange={(e) => setChatReply(e.target.value)}
                placeholder="اكتب ردك للمشترك..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center gap-1 cursor-pointer">
                <Send size={14} />
                <span>إرسال</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // STAFF & SCHEDULE SETTINGS MODE
  return (
    <div className="space-y-6">
      {/* Exclusive Sovereign Maestro Control Panel */}
      {isMaestro && (
        <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
              <Shield size={12} />
              <span>لوحة السيادة المطلقة (Maestro Exclusive)</span>
            </div>
            <h3 className="text-base font-black">التحكم الفوري في جميع حسابات الطاقم وقفل المنظومة</h3>
            <p className="text-xs text-slate-300">
              حسابك محصن ومخفي 100% عن جميع الموظفين والمديرين، ويمكنك تعطيل أو تفعيل جميع الحسابات بضغطة واحدة.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/users", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "TOGGLE_ALL_ACCOUNTS",
                    enableAll: false,
                    requesterRole: staffUser.role,
                    requesterUsername: staffUser.username,
                  }),
                });
                loadStaffAndSettings();
              }}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Lock size={14} />
              <span>تعطيل كل الحسابات</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/users", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "TOGGLE_ALL_ACCOUNTS",
                    enableAll: true,
                    requesterRole: staffUser.role,
                    requesterUsername: staffUser.username,
                  }),
                });
                loadStaffAndSettings();
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock size={14} />
              <span>تفعيل كل الحسابات</span>
            </button>
          </div>
        </div>
      )}

      {/* Men & Women Schedule & Gym Settings Editor */}
      {settingsForm && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock size={17} className="text-emerald-600" />
              <span>إدارة أيام ومواعيد الرجال والسيدات وبيانات الجيم</span>
            </h3>
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/settings", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    ...settingsForm,
                    menSchedule: menSlots,
                    womenSchedule: womenSlots,
                    requesterRole: staffUser.role,
                    requesterUsername: staffUser.username,
                  }),
                });
                const d = await res.json();
                if (d.success) alert("✅ تم حفظ المواعيد والإعدادات بنجاح وتحديث الموقع");
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              <span>حفظ وتحديث الموقع</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input
              placeholder="رقم الهاتف"
              value={settingsForm.phone || ""}
              onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <input
              placeholder="رقم الواتساب (مثال: 201041497911)"
              value={settingsForm.whatsapp || ""}
              onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <input
              placeholder="العنوان التفصيلي"
              value={settingsForm.address || ""}
              onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <input
              placeholder="رابط الخريطة (Maps URL)"
              value={settingsForm.googleMapsUrl || ""}
              onChange={(e) => setSettingsForm({ ...settingsForm, googleMapsUrl: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <input
              placeholder="رابط الفيسبوك"
              value={settingsForm.facebookUrl || ""}
              onChange={(e) => setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <input
              placeholder="رابط الإنستجرام"
              value={settingsForm.instagramUrl || ""}
              onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* MEN SCHEDULE SLOTS */}
            <div className="space-y-2.5 p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-900">جدول الرجال (MEN)</span>
                <button
                  type="button"
                  onClick={() => setMenSlots([...menSlots, { days: "أيام جديدة", hours: "10:00 ص – 10:00 م", note: "" }])}
                  className="text-[11px] font-black text-emerald-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} /> إضافة فترة
                </button>
              </div>
              {menSlots.map((s, idx) => (
                <div key={idx} className="space-y-2 bg-white p-3 rounded-xl border border-emerald-100 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      placeholder="الأيام"
                      value={s.days}
                      onChange={(e) => {
                        const next = [...menSlots];
                        next[idx] = { ...next[idx], days: e.target.value };
                        setMenSlots(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-bold"
                    />
                    <input
                      placeholder="الساعات"
                      value={s.hours}
                      onChange={(e) => {
                        const next = [...menSlots];
                        next[idx] = { ...next[idx], hours: e.target.value };
                        setMenSlots(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                    />
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      placeholder="ملاحظة (اختياري)"
                      value={s.note || ""}
                      onChange={(e) => {
                        const next = [...menSlots];
                        next[idx] = { ...next[idx], note: e.target.value };
                        setMenSlots(next);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => setMenSlots(menSlots.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="حذف الفترة"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* WOMEN SCHEDULE SLOTS */}
            <div className="space-y-2.5 p-4 rounded-2xl bg-rose-50/40 border border-rose-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-900">جدول السيدات (LADIES)</span>
                <button
                  type="button"
                  onClick={() => setWomenSlots([...womenSlots, { days: "أيام جديدة", hours: "9:00 ص – 5:00 م", note: "" }])}
                  className="text-[11px] font-black text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} /> إضافة فترة
                </button>
              </div>
              {womenSlots.map((s, idx) => (
                <div key={idx} className="space-y-2 bg-white p-3 rounded-xl border border-rose-100 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      placeholder="الأيام"
                      value={s.days}
                      onChange={(e) => {
                        const next = [...womenSlots];
                        next[idx] = { ...next[idx], days: e.target.value };
                        setWomenSlots(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-bold"
                    />
                    <input
                      placeholder="الساعات"
                      value={s.hours}
                      onChange={(e) => {
                        const next = [...womenSlots];
                        next[idx] = { ...next[idx], hours: e.target.value };
                        setWomenSlots(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                    />
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      placeholder="ملاحظة (اختياري)"
                      value={s.note || ""}
                      onChange={(e) => {
                        const next = [...womenSlots];
                        next[idx] = { ...next[idx], note: e.target.value };
                        setWomenSlots(next);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => setWomenSlots(womenSlots.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="حذف الفترة"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Staff Accounts Roster & Create */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await fetch("/api/auth/users", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(newStaff),
            });
            const d = await r.json();
            if (d.success) {
              setNewStaff({ name: "", username: "", password: "", pin: "", role: "COACH_MEN", gender: "MALE", phone: "" });
              loadStaffAndSettings();
            } else alert(d.error || "تعذر الإنشاء");
          }}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs h-fit"
        >
          <h3 className="text-sm font-black flex items-center gap-2">
            <UserCheck size={16} className="text-emerald-600" />
            <span>إضافة موظف أو مدرب (اسم مستخدم كلمة واحدة)</span>
          </h3>
          <input
            required
            placeholder="الاسم الكامل"
            value={newStaff.name}
            onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          />
          <input
            required
            placeholder="اسم المستخدم (كلمة واحدة بالإنجليزية)"
            value={newStaff.username}
            onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value.replace(/\s+/g, "").toLowerCase() })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              type="password"
              placeholder="كلمة المرور"
              value={newStaff.password}
              onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />
            <input
              required
              placeholder="PIN (6 أرقام)"
              value={newStaff.pin}
              onChange={(e) => setNewStaff({ ...newStaff, pin: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono"
            />
          </div>
          <select
            value={newStaff.role}
            onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          >
            <option value="MANAGER">مدير الصالة</option>
            <option value="RECEPTION">استقبال ومنسق</option>
            <option value="CASHIER">كاشير المكملات والكافيه</option>
            <option value="COACH_MEN">مدرب رجال</option>
            <option value="COACH_WOMEN">مدربة سيدات</option>
          </select>
          <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
            إنشاء الحساب
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-black">فريق العمل والصلاحيات ({staffList.length})</h3>
          <div className="space-y-2">
            {staffList.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <div className="font-black text-slate-900">
                    {u.name} <span className="font-mono text-emerald-700">@{u.username}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    الدور: {u.role} {isMaestro && `• PIN: ${u.pin}`}
                  </div>
                </div>
                {isMaestro && u.username !== "maestro" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/auth/users", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          id: u.id,
                          isActive: !u.isActive,
                          requesterRole: staffUser.role,
                          requesterUsername: staffUser.username,
                        }),
                      });
                      loadStaffAndSettings();
                    }}
                    className={`px-3 py-1.5 rounded-xl font-black text-[11px] cursor-pointer ${
                      u.isActive
                        ? "bg-emerald-100 text-emerald-800 hover:bg-rose-100 hover:text-rose-700"
                        : "bg-rose-100 text-rose-700 hover:bg-emerald-100 hover:text-emerald-800"
                    }`}
                  >
                    {u.isActive ? "نشط (اضغط للتعطيل)" : "معطل (اضغط للتفعيل)"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
