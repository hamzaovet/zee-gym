import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "100");
    const category = searchParams.get("category");

    const where: any = {};
    if (category && category !== "ALL") {
      where.category = category;
    }

    const transactions = await prisma.treasuryTransaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    // Calculate aggregated totals
    const allTx = await prisma.treasuryTransaction.findMany({
      select: { type: true, category: true, amount: true },
    });

    let totalIn = 0;
    let totalOut = 0;
    const categoryBreakdown: Record<string, number> = {};

    for (const t of allTx) {
      if (t.type === "IN") {
        totalIn += t.amount;
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + t.amount;
      } else {
        totalOut += t.amount;
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) - t.amount;
      }
    }

    const currentBalance = totalIn - totalOut;

    return NextResponse.json({
      success: true,
      summary: {
        totalIn: Math.round(totalIn * 100) / 100,
        totalOut: Math.round(totalOut * 100) / 100,
        currentBalance: Math.round(currentBalance * 100) / 100,
        categoryBreakdown,
      },
      transactions,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, category, amount, description, paymentMethod, createdBy } = body;

    if (!type || !category || !amount || !description) {
      return NextResponse.json(
        { success: false, error: "جميع بيانات الحركة مطلوبة" },
        { status: 400 }
      );
    }

    const tx = await prisma.treasuryTransaction.create({
      data: {
        type, // "IN" or "OUT"
        category, // "SUBSCRIPTION", "POS_SALE", "MAINTENANCE", "SALARY", "OTHER"
        amount: parseFloat(amount),
        description: description.trim(),
        paymentMethod: paymentMethod || "CASH",
        createdBy: createdBy || "الإدارة",
      },
    });

    return NextResponse.json({ success: true, transaction: tx });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
