import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
    });

    return NextResponse.json({
      success: true,
      plans: plans.map((p) => ({
        ...p,
        features: JSON.parse(p.features || "[]"),
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, category, durationDays, sessionsCount, price, features, maxFreezeDays } = body;

    if (!name || !price || !durationDays) {
      return NextResponse.json(
        { success: false, error: "اسم الباقة والسعر ومدة الأيام مطلوبة" },
        { status: 400 }
      );
    }

    const plan = await prisma.plan.create({
      data: {
        name: name.trim(),
        category: category || "UNISEX",
        durationDays: parseInt(durationDays),
        sessionsCount: sessionsCount ? parseInt(sessionsCount) : 0,
        price: parseFloat(price),
        features: typeof features === "string" ? features : JSON.stringify(features || []),
        maxFreezeDays: maxFreezeDays ? parseInt(maxFreezeDays) : 0,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, plan });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, name, category, durationDays, sessionsCount, price, features, maxFreezeDays, isActive } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف الباقة مطلوب" }, { status: 400 });
    }

    const updated = await prisma.plan.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(category && { category }),
        ...(durationDays && { durationDays: parseInt(durationDays) }),
        ...(sessionsCount !== undefined && { sessionsCount: parseInt(sessionsCount) }),
        ...(price && { price: parseFloat(price) }),
        ...(features && {
          features: typeof features === "string" ? features : JSON.stringify(features),
        }),
        ...(maxFreezeDays !== undefined && { maxFreezeDays: parseInt(maxFreezeDays) }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json({ success: true, plan: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف الباقة مطلوب للحذف" }, { status: 400 });
    }

    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "تم حذف الباقة بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
