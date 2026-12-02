import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const requester = (searchParams.get("requester") || "").trim().toLowerCase();
    const isMaestro = requester === "maestro";

    // Maestro is 100% invisible to every non-maestro user
    const users = await prisma.user.findMany({
      where: isMaestro ? {} : { username: { not: "maestro" } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        gender: true,
        phone: true,
        pin: true,
        isActive: true,
        createdAt: true,
      },
    });

    const sanitizedUsers = users.map((u) => ({
      ...u,
      pin: isMaestro ? u.pin : "••••••",
    }));

    return NextResponse.json({ success: true, users: sanitizedUsers });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, username, password, pin, role, gender, phone } = body;

    if (!name || !username || !password || !pin) {
      return NextResponse.json(
        { success: false, error: "جميع الحقول الإلزامية مطلوبة" },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername === "maestro" || role === "OWNER") {
      return NextResponse.json(
        { success: false, error: "لا يمكن إنشاء حساب بهذه الصلاحية أو الاسم المحجوز" },
        { status: 403 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { username: cleanUsername } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "اسم المستخدم هذا مسجل بالفعل" },
        { status: 400 }
      );
    }

    const newUser = await prisma.user.create({
      data: {
        name: name.trim(),
        username: cleanUsername,
        passwordHash: password,
        pin: pin.trim(),
        role: role || "COACH_MEN",
        gender: gender || "MALE",
        phone: phone || null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, user: newUser });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      action,
      enableAll,
      isActive,
      password,
      pin,
      role,
      phone,
      requesterRole,
      requesterUsername,
    } = body;

    const isMaestro = requesterUsername === "maestro" || requesterRole === "OWNER";

    // Exclusive sovereign action for Maestro: enable/disable ALL non-maestro accounts at once
    if (action === "TOGGLE_ALL_ACCOUNTS") {
      if (!isMaestro) {
        return NextResponse.json(
          { success: false, error: "هذه الصلاحية السيادية حصرية لحساب المايسترو فقط!" },
          { status: 403 }
        );
      }

      const targetState = Boolean(enableAll);
      await prisma.user.updateMany({
        where: { username: { not: "maestro" } },
        data: { isActive: targetState },
      });

      return NextResponse.json({
        success: true,
        message: targetState
          ? "تم تفعيل جميع حسابات الموظفين والمدربين بنجاح"
          : "تم تعطيل جميع حسابات الموظفين والمدربين بنجاح (حساب المايسترو محصن)",
      });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المستخدم مطلوب" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) {
      return NextResponse.json({ success: false, error: "المستخدم غير موجود" }, { status: 404 });
    }

    // Maestro is 100% immune and hidden from everyone else
    if (targetUser.username === "maestro" && !isMaestro) {
      return NextResponse.json(
        { success: false, error: "المستخدم غير موجود" },
        { status: 404 }
      );
    }

    if (targetUser.username === "maestro" && isActive === false) {
      return NextResponse.json(
        { success: false, error: "حساب المايسترو محصن ولا يمكن تعطيله نهائياً" },
        { status: 403 }
      );
    }

    if (isActive !== undefined && !isMaestro) {
      return NextResponse.json(
        { success: false, error: "صلاحية تعطيل وتفعيل الحسابات حصرية للمايسترو فقط!" },
        { status: 403 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(isActive !== undefined && { isActive }),
        ...(password && { passwordHash: password }),
        ...(pin && { pin: pin.trim() }),
        ...(role && { role }),
        ...(phone !== undefined && { phone }),
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
