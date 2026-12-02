import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");

    const where: any = {};
    if (memberId) where.memberId = memberId;

    const plans = await prisma.workoutDietPlan.findMany({
      where,
      include: {
        coach: { select: { name: true, role: true } },
        member: { select: { name: true, memberCode: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, plans });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { memberId, coachId, title, planType, workoutDetails, dietDetails, endDate } = body;

    if (!memberId || !title) {
      return NextResponse.json({ success: false, error: "معرف المشترك وعنوان الخطة مطلوبان" }, { status: 400 });
    }

    const plan = await prisma.workoutDietPlan.create({
      data: {
        memberId,
        coachId: coachId || null,
        title: title.trim(),
        planType: planType || "COMBINED",
        workoutDetails: workoutDetails ? JSON.stringify(workoutDetails) : null,
        dietDetails: dietDetails ? JSON.stringify(dietDetails) : null,
        startDate: new Date(),
        endDate: endDate ? new Date(endDate) : null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, plan });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
