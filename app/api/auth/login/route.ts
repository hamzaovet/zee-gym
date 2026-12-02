import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { username, password, pin } = await req.json();

    if (!username || !password || !pin) {
      return NextResponse.json(
        { success: false, error: "برجاء إدخال اسم المستخدم وكلمة المرور ورمز PIN" },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    const user = await prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    // Check global system lock (Maestro is strictly immune)
    if (user.username !== "maestro") {
      const settings = await prisma.gymSettings.findUnique({
        where: { id: "default-settings" },
      });
      if (settings?.systemLocked) {
        return NextResponse.json(
          {
            success: false,
            error: settings.lockMessage || "⚠️ المنظومة متوقفة مؤقتاً بقرار الإدارة العليا.",
          },
          { status: 403 }
        );
      }

      if (!user.isActive) {
        return NextResponse.json(
          {
            success: false,
            error: "⚠️ هذا الحساب معطل حالياً من قِبل الإدارة العليا للنظام. يرجى التواصل مع الإدارة.",
          },
          { status: 403 }
        );
      }
    }

    // Verify Password and PIN
    const isPasswordValid = user.passwordHash === password;
    const isPinValid = user.pin === cleanPin;

    if (!isPasswordValid || !isPinValid) {
      return NextResponse.json(
        { success: false, error: "بيانات الدخول أو رمز الـ PIN غير صحيحة" },
        { status: 401 }
      );
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      gender: user.gender,
      permissions: user.permissions ? JSON.parse(user.permissions) : [],
      phone: user.phone,
      avatar: user.avatar,
    };

    return NextResponse.json({
      success: true,
      message: `مرحباً بك يا ${user.name}`,
      user: safeUser,
    });
  } catch (error: any) {
    console.error("Staff Login Error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ في الخادم أثناء تسجيل الدخول" },
      { status: 500 }
    );
  }
}
