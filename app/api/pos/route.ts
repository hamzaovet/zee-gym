import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { category: "asc" },
    });

    const recentSales = await prisma.sale.findMany({
      include: {
        member: { select: { name: true, memberCode: true } },
        items: { include: { product: { select: { name: true, category: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({ success: true, products, recentSales });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { items, memberId, paymentMethod, paidAmount, cashierName } = body;

    if (!items || !items.length) {
      return NextResponse.json({ success: false, error: "السلة فارغة" }, { status: 400 });
    }

    const count = await prisma.sale.count();
    const saleNumber = `SALE-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${1001 + count}`;

    const total = items.reduce(
      (sum: number, it: { quantity: number; unitPrice: number }) => sum + it.quantity * it.unitPrice,
      0
    );

    const actualPaid = paidAmount !== undefined ? Number(paidAmount) : total;

    // 1. Create Sale with Items
    const sale = await prisma.sale.create({
      data: {
        saleNumber,
        memberId: memberId || null,
        total,
        paidAmount: actualPaid,
        paymentMethod: paymentMethod || "CASH",
        cashierName: cashierName || "الكاشير",
        items: {
          create: items.map((it: { productId: string; quantity: number; unitPrice: number }) => ({
            productId: it.productId,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            total: it.quantity * it.unitPrice,
          })),
        },
      },
      include: { items: true },
    });

    // 2. Deduct Inventory Stock
    for (const it of items) {
      await prisma.product.update({
        where: { id: it.productId },
        data: {
          stockQuantity: {
            decrement: it.quantity,
          },
        },
      });
    }

    // 3. Record in Treasury
    if (actualPaid > 0) {
      await prisma.treasuryTransaction.create({
        data: {
          type: "IN",
          category: "POS_SALE",
          amount: actualPaid,
          description: `مبيعات بار ومكملات — فاتورة ${saleNumber}`,
          reference: saleNumber,
          paymentMethod: paymentMethod || "CASH",
          createdBy: cashierName || "الكاشير",
        },
      });
    }

    return NextResponse.json({ success: true, sale });
  } catch (error: any) {
    console.error("POS Sale Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
