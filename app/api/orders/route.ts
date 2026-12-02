import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");

    const where = memberId ? { memberId } : {};

    const orders = await prisma.memberOrder.findMany({
      where,
      include: {
        member: {
          select: {
            id: true,
            name: true,
            memberCode: true,
            phone: true,
            gender: true,
            photoUrl: true,
          },
        },
        items: {
          include: {
            product: { select: { id: true, name: true, category: true, imageUrl: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    return NextResponse.json({ success: true, orders });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { memberId, memberCode, phone, items, pickupNote, paymentMethod } = body;

    if (!memberId || !memberCode || !phone) {
      return NextResponse.json(
        { success: false, error: "يجب تسجيل الدخول بحساب المشترك أولاً لتأكيد الطلب" },
        { status: 401 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "سلة الطلبات فارغة" }, { status: 400 });
    }

    // Strict member verification against DB to prevent guest/fake spam orders
    const member = await prisma.member.findFirst({
      where: {
        id: memberId,
        memberCode: memberCode.trim(),
        phone: phone.trim().replace(/\s+/g, ""),
      },
    });

    if (!member) {
      return NextResponse.json(
        { success: false, error: "فشل التحقق من عضويتك، برجاء إعادة تسجيل الدخول" },
        { status: 403 }
      );
    }

    const productIds = items.map((i: any) => i.productId).filter(Boolean);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    const normalizedItems: Array<{ productId: string; quantity: number; unitPrice: number; total: number }> = [];
    let computedTotal = 0;

    for (const reqItem of items) {
      const prod = productMap.get(reqItem.productId);
      const qty = Math.max(1, parseInt(reqItem.quantity) || 1);
      if (!prod) {
        return NextResponse.json({ success: false, error: "أحد المنتجات المطلوبة غير متاح" }, { status: 400 });
      }
      if (prod.stockQuantity < qty) {
        return NextResponse.json(
          { success: false, error: `الكمية المتوفرة من (${prod.name}) هي ${prod.stockQuantity} فقط` },
          { status: 400 }
        );
      }
      const lineTotal = prod.price * qty;
      computedTotal += lineTotal;
      normalizedItems.push({
        productId: prod.id,
        quantity: qty,
        unitPrice: prod.price,
        total: lineTotal,
      });
    }

    const count = await prisma.memberOrder.count();
    const orderNumber = `ORD-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${101 + count}`;

    const order = await prisma.memberOrder.create({
      data: {
        orderNumber,
        memberId: member.id,
        total: computedTotal,
        status: "PENDING",
        paymentMethod: paymentMethod || "CASH_ON_PICKUP",
        pickupNote: pickupNote ? String(pickupNote).trim() : null,
        items: {
          create: normalizedItems,
        },
      },
      include: {
        items: {
          include: {
            product: { select: { name: true, category: true, imageUrl: true } },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: `✅ تم إرسال طلبك رقم ${orderNumber} للكافيه وجاري التجهيز!`,
      order,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { orderId, status, handledByName, paymentMethod } = body;

    if (!orderId || !status) {
      return NextResponse.json({ success: false, error: "بيانات تحديث الطلب غير مكتملة" }, { status: 400 });
    }

    const existing = await prisma.memberOrder.findUnique({
      where: { id: orderId },
      include: { items: true, member: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "الطلب غير موجود" }, { status: 404 });
    }

    const updatedOrder = await prisma.memberOrder.update({
      where: { id: orderId },
      data: {
        status,
        ...(handledByName && { handledByName }),
      },
    });

    // When cashier marks order COMPLETED (and it wasn't already completed), log Sale + Stock + Treasury
    if (status === "COMPLETED" && existing.status !== "COMPLETED") {
      const count = await prisma.sale.count();
      const saleNumber = `SALE-ORD-${1001 + count}`;

      await prisma.sale.create({
        data: {
          saleNumber,
          memberId: existing.memberId,
          total: existing.total,
          paidAmount: existing.total,
          paymentMethod: paymentMethod || "CASH",
          cashierName: handledByName || "الكاشير",
          items: {
            create: existing.items.map((it) => ({
              productId: it.productId,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              total: it.total,
            })),
          },
        },
      });

      for (const it of existing.items) {
        await prisma.product.update({
          where: { id: it.productId },
          data: { stockQuantity: { decrement: it.quantity } },
        });
      }

      await prisma.treasuryTransaction.create({
        data: {
          type: "IN",
          category: "POS_SALE",
          amount: existing.total,
          description: `تسليم طلب عضو (${existing.orderNumber}) — ${existing.member.name}`,
          reference: existing.orderNumber,
          paymentMethod: paymentMethod || "CASH",
          createdBy: handledByName || "الكاشير",
        },
      });
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
