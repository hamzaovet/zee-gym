import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const leads = await prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, leads });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, phone, gender, interest } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: "برجاء كتابة الاسم ورقم الهاتف للتواصل" },
        { status: 400 }
      );
    }

    const lead = await prisma.lead.create({
      data: {
        name: name.trim(),
        phone: phone.trim().replace(/\s+/g, ""),
        gender: gender || "MALE",
        interest: interest || "لياقة عامة",
        status: "NEW",
      },
    });

    return NextResponse.json({
      success: true,
      message: "🎉 تم تسجيل طلبك بنجاح! سيتواصل معك كابتن الاستقبال لتأكيد موعد حصتك التجريبية المجانية.",
      lead,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
