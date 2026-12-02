import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import QRCode from "qrcode";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const gender = searchParams.get("gender");
    const status = searchParams.get("status");

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
        { memberCode: { contains: search, mode: "insensitive" } },
        { nationalId: { contains: search } },
      ];
    }

    if (gender && gender !== "ALL") {
      where.gender = gender;
    }

    if (status && status !== "ALL") {
      where.status = status;
    }

    const members = await prisma.member.findMany({
      where,
      include: {
        subscriptions: {
          include: { plan: true },
          orderBy: { endDate: "desc" },
          take: 1,
        },
        assignedCoach: {
          select: { id: true, name: true, username: true, role: true },
        },
        _count: {
          select: { attendances: true, inBodyRecords: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, members });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      phone,
      email,
      gender,
      allowedSchedule,
      photoUrl,
      nationalId,
      emergencyPhone,
      birthDate,
      lockerNumber,
      assignedCoachId,
      notes,
      planId,
      paidAmount,
      createdBy,
    } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: "اسم المشترك ورقم الهاتف مطلوبان" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim().replace(/\s+/g, "");
    const existing = await prisma.member.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "رقم الهاتف هذا مسجل بالفعل لمشترك آخر" },
        { status: 400 }
      );
    }

    const count = await prisma.member.count();
    const memberCode = `ZEE-${1001 + count}`;

    // Generate unique QR token
    const qrPayload = JSON.stringify({
      code: memberCode,
      phone: cleanPhone,
      name: name.trim(),
      gender: gender || "MALE",
      ts: Date.now(),
    });
    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 320,
      color: { dark: "#0f172a", light: "#ffffff" },
    });

    // 1. Create Member
    const member = await prisma.member.create({
      data: {
        memberCode,
        name: name.trim(),
        phone: cleanPhone,
        email: email ? email.trim().toLowerCase() : null,
        gender: gender || "MALE",
        allowedSchedule: allowedSchedule || null,
        photoUrl: photoUrl || null,
        qrCode: qrCodeDataUrl,
        nationalId: nationalId || null,
        emergencyPhone: emergencyPhone || null,
        birthDate: birthDate ? new Date(birthDate) : null,
        lockerNumber: lockerNumber || null,
        assignedCoachId: assignedCoachId || null,
        notes: notes || null,
        status: "ACTIVE",
        isVerified: true,
      },
    });

    // 2. Attach Subscription if planId provided
    if (planId) {
      const plan = await prisma.plan.findUnique({ where: { id: planId } });
      if (plan) {
        const startDate = new Date();
        const endDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
        const actualPaid = paidAmount !== undefined ? Number(paidAmount) : plan.price;
        const remaining = Math.max(0, plan.price - actualPaid);

        await prisma.subscription.create({
          data: {
            memberId: member.id,
            planId: plan.id,
            startDate,
            endDate,
            price: plan.price,
            paidAmount: actualPaid,
            remainingAmount: remaining,
            status: "ACTIVE",
          },
        });

        // Record in Treasury
        if (actualPaid > 0) {
          await prisma.treasuryTransaction.create({
            data: {
              type: "IN",
              category: "SUBSCRIPTION",
              amount: actualPaid,
              description: `اشتراك جديد (${plan.name}) — ${member.name}`,
              reference: member.memberCode,
              paymentMethod: "CASH",
              createdBy: createdBy || "reception",
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true, member });
  } catch (error: any) {
    console.error("Create Member Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      name,
      phone,
      email,
      gender,
      allowedSchedule,
      photoUrl,
      nationalId,
      emergencyPhone,
      lockerNumber,
      assignedCoachId,
      notes,
      status,
      // Subscription action (RENEW / FREEZE)
      action,
      planId,
      paidAmount,
      freezeDays,
      createdBy,
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المشترك مطلوب" }, { status: 400 });
    }

    // 1. FREEZE ACTION
    if (action === "FREEZE") {
      const latestSub = await prisma.subscription.findFirst({
        where: { memberId: id, status: "ACTIVE" },
        include: { plan: true },
        orderBy: { endDate: "desc" },
      });

      if (!latestSub) {
        return NextResponse.json({ success: false, error: "لا يوجد اشتراك نشط لتجميده" }, { status: 400 });
      }

      const daysToFreeze = Number(freezeDays) || 7;
      const newEndDate = new Date(latestSub.endDate.getTime() + daysToFreeze * 24 * 60 * 60 * 1000);

      await prisma.subscription.update({
        where: { id: latestSub.id },
        data: {
          status: "FROZEN",
          freezeStartDate: new Date(),
          freezeEndDate: new Date(Date.now() + daysToFreeze * 24 * 60 * 60 * 1000),
          freezeDaysUsed: latestSub.freezeDaysUsed + daysToFreeze,
          endDate: newEndDate,
        },
      });

      await prisma.member.update({
        where: { id },
        data: { status: "FROZEN" },
      });

      return NextResponse.json({ success: true, message: `تم تجميد الاشتراك بنجاح لمدة ${daysToFreeze} يوم` });
    }

    // 2. UNFREEZE ACTION
    if (action === "UNFREEZE") {
      const latestSub = await prisma.subscription.findFirst({
        where: { memberId: id, status: "FROZEN" },
        orderBy: { endDate: "desc" },
      });

      if (latestSub) {
        await prisma.subscription.update({
          where: { id: latestSub.id },
          data: { status: "ACTIVE", freezeEndDate: new Date() },
        });
      }

      await prisma.member.update({
        where: { id },
        data: { status: "ACTIVE" },
      });

      return NextResponse.json({ success: true, message: "تم إلغاء التجميد وتفعيل العضوية" });
    }

    // 3. RENEW SUBSCRIPTION
    if (action === "RENEW" && planId) {
      const plan = await prisma.plan.findUnique({ where: { id: planId } });
      if (!plan) {
        return NextResponse.json({ success: false, error: "الباقة غير موجودة" }, { status: 404 });
      }

      const member = await prisma.member.findUnique({ where: { id } });
      const startDate = new Date();
      const endDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
      const actualPaid = paidAmount !== undefined ? Number(paidAmount) : plan.price;
      const remaining = Math.max(0, plan.price - actualPaid);

      const newSub = await prisma.subscription.create({
        data: {
          memberId: id,
          planId: plan.id,
          startDate,
          endDate,
          price: plan.price,
          paidAmount: actualPaid,
          remainingAmount: remaining,
          status: "ACTIVE",
        },
      });

      await prisma.member.update({
        where: { id },
        data: { status: "ACTIVE" },
      });

      if (actualPaid > 0) {
        await prisma.treasuryTransaction.create({
          data: {
            type: "IN",
            category: "SUBSCRIPTION",
            amount: actualPaid,
            description: `تجديد اشتراك (${plan.name}) — ${member?.name}`,
            reference: member?.memberCode || id,
            paymentMethod: "CASH",
            createdBy: createdBy || "reception",
          },
        });
      }

      return NextResponse.json({ success: true, message: "تم تجديد الاشتراك بنجاح", subscription: newSub });
    }

    // 4. GENERAL MEMBER UPDATE
    const updated = await prisma.member.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(phone && { phone: phone.trim().replace(/\s+/g, "") }),
        ...(email !== undefined && { email: email ? email.trim().toLowerCase() : null }),
        ...(gender && { gender }),
        ...(allowedSchedule !== undefined && { allowedSchedule }),
        ...(photoUrl !== undefined && { photoUrl }),
        ...(nationalId !== undefined && { nationalId }),
        ...(emergencyPhone !== undefined && { emergencyPhone }),
        ...(lockerNumber !== undefined && { lockerNumber }),
        ...(assignedCoachId !== undefined && { assignedCoachId: assignedCoachId || null }),
        ...(notes !== undefined && { notes }),
        ...(status && { status }),
      },
    });

    return NextResponse.json({ success: true, member: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المشترك مطلوب للحذف" }, { status: 400 });
    }

    await prisma.member.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "تم حذف المشترك وكافة بياناته بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
