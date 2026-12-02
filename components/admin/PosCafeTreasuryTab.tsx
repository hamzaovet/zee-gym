"use client";

import React, { useEffect, useState } from "react";
import {
  Coffee,
  Pill,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Wallet,
  PackagePlus,
  Utensils,
  ShoppingBag,
  ArrowUpCircle,
  ArrowDownCircle,
  X,
} from "lucide-react";

interface PosCafeTreasuryProps {
  mode: "POS" | "TREASURY";
  staffUser: any;
  members: any[];
}

export default function PosCafeTreasuryTab({ mode, staffUser, members }: PosCafeTreasuryProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [cart, setCart] = useState<Array<{ product: any; quantity: number }>>([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    name: "",
    category: "DRINKS",
    price: "",
    cost: "",
    stockQuantity: "20",
  });

  // Treasury State
  const [txSummary, setTxSummary] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txForm, setTxForm] = useState({
    type: "OUT",
    category: "OTHER",
    amount: "",
    description: "",
    paymentMethod: "CASH",
  });

  const loadPos = async () => {
    const res = await fetch("/api/pos");
    const data = await res.json();
    if (data.success) {
      setProducts(data.products || []);
      setRecentSales(data.recentSales || []);
    }
  };

  const loadTreasury = async () => {
    const res = await fetch("/api/treasury?limit=60");
    const data = await res.json();
    if (data.success) {
      setTxSummary(data.summary);
      setTransactions(data.transactions || []);
    }
  };

  useEffect(() => {
    loadPos();
    loadTreasury();
  }, []);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const cartTotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const res = await fetch("/api/pos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((c) => ({
          productId: c.product.id,
          quantity: c.quantity,
          unitPrice: c.product.price,
        })),
        memberId: selectedMemberId || null,
        paymentMethod,
        paidAmount: cartTotal,
        cashierName: staffUser.name,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setCart([]);
      setSelectedMemberId("");
      loadPos();
      loadTreasury();
      alert(`✅ تم إتمام الفاتورة ${data.sale.saleNumber} بقيمة ${cartTotal} ج.م`);
    } else {
      alert(data.error || "تعذر إتمام البيع");
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProd),
    });
    const data = await res.json();
    if (data.success) {
      setShowAddProduct(false);
      setNewProd({ name: "", category: "DRINKS", price: "", cost: "", stockQuantity: "20" });
      loadPos();
    } else {
      alert(data.error || "خطأ في إضافة المنتج");
    }
  };

  const handleAddTreasuryTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/treasury", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...txForm, createdBy: staffUser.name }),
    });
    const data = await res.json();
    if (data.success) {
      setTxForm({ type: "OUT", category: "OTHER", amount: "", description: "", paymentMethod: "CASH" });
      loadTreasury();
    } else {
      alert(data.error || "فشل التسجيل");
    }
  };

  if (mode === "POS") {
    const filtered = products.filter((p) =>
      categoryFilter === "ALL" ? true : p.category === categoryFilter
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Catalog */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "ALL", label: "الكل" },
                { key: "SUPPLEMENTS", label: "💊 المكملات" },
                { key: "DRINKS", label: "☕ مشروبات ومياه" },
                { key: "SNACKS", label: "🍪 بسكوت وسناكس" },
                { key: "ACCESSORIES", label: "🧤 إكسسوارات" },
              ].map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategoryFilter(c.key)}
                  className={`px-3 py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                    categoryFilter === c.key
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddProduct(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <PackagePlus size={14} />
              <span>صنف جديد</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addToCart(p)}
                className="bg-white border border-slate-200 hover:border-emerald-500 rounded-2xl p-4 text-right space-y-2 shadow-xs transition cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
                    {p.category === "SUPPLEMENTS" ? (
                      <Pill size={14} className="text-sky-600" />
                    ) : p.category === "DRINKS" ? (
                      <Coffee size={14} className="text-amber-600" />
                    ) : p.category === "SNACKS" ? (
                      <Utensils size={14} className="text-orange-600" />
                    ) : (
                      <ShoppingBag size={14} className="text-emerald-600" />
                    )}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">مخزون: {p.stockQuantity}</span>
                </div>
                <div className="text-xs font-black text-slate-900 leading-snug">{p.name}</div>
                <div className="text-sm font-black text-emerald-700">{p.price} ج.م</div>
              </button>
            ))}
          </div>

          {/* Recent Sales */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-2">
              <Receipt size={15} className="text-emerald-600" />
              <span>أحدث فواتير الكافيه والمكملات ({recentSales.length})</span>
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {recentSales.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
                  <div>
                    <span className="font-mono font-black text-slate-900">{s.saleNumber}</span>
                    <span className="text-slate-500 mr-2">
                      ({s.items?.map((it: any) => `${it.product?.name}×${it.quantity}`).join("، ")})
                    </span>
                  </div>
                  <span className="font-black text-emerald-700">{s.paidAmount} ج.م</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Cart Column */}
        <div className="lg:col-span-4">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ShoppingCart size={16} className="text-emerald-600" />
                <span>فاتورة الكافيه والمكملات</span>
              </h3>
              <span className="text-xs font-bold text-slate-500">{cart.length} أصناف</span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">اضغط على أي منتج لإضافته للفاتورة</p>
              ) : (
                cart.map((c) => (
                  <div key={c.product.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
                    <div>
                      <div className="font-black text-slate-900">{c.product.name}</div>
                      <div className="text-[11px] text-emerald-700 font-bold">
                        {c.product.price * c.quantity} ج.م
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(c.product.id, -1)}
                        className="p-1 rounded-lg bg-white border border-slate-300 cursor-pointer"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="font-black w-5 text-center">{c.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(c.product.id, 1)}
                        className="p-1 rounded-lg bg-white border border-slate-300 cursor-pointer"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              >
                <option value="">عميل كاش (غير مسجل)</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.memberCode})
                  </option>
                ))}
              </select>

              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              >
                <option value="CASH">دفع نقدي (كاش)</option>
                <option value="CARD">فيزا / بطاقة بنكية</option>
                <option value="WALLET">محفظة إلكترونية / إنستاباي</option>
              </select>

              <div className="flex items-center justify-between text-base font-black pt-1">
                <span>الإجمالي المستحق:</span>
                <span className="text-emerald-700">{cartTotal} ج.م</span>
              </div>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleCheckout}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer disabled:opacity-50"
              >
                اعتماد البيع والترحيل للخزينة
              </button>
            </div>
          </div>
        </div>

        {/* Add Product Modal */}
        {showAddProduct && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" dir="rtl">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black">إضافة منتج (مكمل / مشروب / بسكوت)</h3>
                <button type="button" onClick={() => setShowAddProduct(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
                <input
                  required
                  placeholder="اسم الصنف *"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                />
                <select
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="SUPPLEMENTS">مكملات غذائية</option>
                  <option value="DRINKS">مشروبات ومياه وقهوة</option>
                  <option value="SNACKS">بسكوت وسناكس بروتين</option>
                  <option value="ACCESSORIES">إكسسوارات الجيم</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    type="number"
                    placeholder="سعر البيع"
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  />
                  <input
                    type="number"
                    placeholder="التكلفة"
                    value={newProd.cost}
                    onChange={(e) => setNewProd({ ...newProd, cost: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                  <input
                    type="number"
                    placeholder="الكمية"
                    value={newProd.stockQuantity}
                    onChange={(e) => setNewProd({ ...newProd, stockQuantity: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>
                <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
                  إضافة للمنيو والمخزون
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // TREASURY MODE
  return (
    <div className="space-y-6">
      {txSummary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500">إجمالي الإيرادات (الوارد)</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{txSummary.totalIn} ج.م</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500">إجمالي المصروفات (المنصرف)</div>
            <div className="text-2xl font-black text-rose-600 mt-1">{txSummary.totalOut} ج.م</div>
          </div>
          <div className="bg-white border border-emerald-200 rounded-3xl p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500">الرصيد الصافي بالخزينة</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{txSummary.currentBalance} ج.م</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddTreasuryTx}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3 text-xs h-fit"
        >
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Wallet size={16} className="text-emerald-600" />
            <span>تسجيل حركة مالية (مصروف / إيراد)</span>
          </h3>
          <select
            value={txForm.type}
            onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          >
            <option value="OUT">صرف / مصروفات (OUT)</option>
            <option value="IN">إيداع / إيراد إضافي (IN)</option>
          </select>
          <select
            value={txForm.category}
            onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          >
            <option value="SALARY">رواتب المدربين والموظفين</option>
            <option value="RENT_UTILITIES">إيجار ومرافق وكهرباء</option>
            <option value="MAINTENANCE">صيانة</option>
            <option value="EQUIPMENT_PURCHASE">توريد مكملات / بضاعة</option>
            <option value="OTHER">أخرى</option>
          </select>
          <input
            required
            type="number"
            placeholder="المبلغ (ج.م)"
            value={txForm.amount}
            onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          />
          <input
            required
            placeholder="بيان الحركة..."
            value={txForm.description}
            onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
            ترحيل للخزينة
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-black text-slate-900">سجل معاملات الخزينة</h3>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {t.type === "IN" ? (
                    <ArrowUpCircle size={18} className="text-emerald-600 shrink-0" />
                  ) : (
                    <ArrowDownCircle size={18} className="text-rose-600 shrink-0" />
                  )}
                  <div>
                    <div className="font-black text-slate-900">{t.description}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.category} • بواسطة {t.createdBy} • {new Date(t.createdAt).toLocaleString("ar-EG")}
                    </div>
                  </div>
                </div>
                <span className={`font-black ${t.type === "IN" ? "text-emerald-700" : "text-rose-600"}`}>
                  {t.type === "IN" ? "+" : "-"}
                  {t.amount} ج.م
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
