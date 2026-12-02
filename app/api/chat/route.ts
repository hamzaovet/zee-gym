import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");
    const staffId = searchParams.get("staffId");

    // 1. If memberId provided: get the full chat history for that member thread
    if (memberId) {
      const messages = await prisma.chatMessage.findMany({
        where: { memberId },
        orderBy: { createdAt: "asc" },
        take: 100,
      });

      // Mark unread messages as read if accessed by the other party
      const readerType = searchParams.get("readerType"); // "MEMBER" or "STAFF"
      if (readerType) {
        await prisma.chatMessage.updateMany({
          where: {
            memberId,
            receiverType: readerType,
            isRead: false,
          },
          data: { isRead: true },
        });
      }

      return NextResponse.json({ success: true, messages });
    }

    // 2. If staff is listing all active member chat threads
    const threads = await prisma.member.findMany({
      where: {
        chatMessages: { some: {} },
      },
      select: {
        id: true,
        name: true,
        memberCode: true,
        photoUrl: true,
        phone: true,
        gender: true,
        chatMessages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: {
            chatMessages: {
              where: { receiverType: "STAFF", isRead: false },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      threads: threads.map((t) => ({
        memberId: t.id,
        name: t.name,
        memberCode: t.memberCode,
        photoUrl: t.photoUrl,
        phone: t.phone,
        gender: t.gender,
        lastMessage: t.chatMessages[0] || null,
        unreadCount: t._count.chatMessages,
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { senderType, senderId, receiverType, receiverId, memberId, staffId, content } = body;

    if (!memberId || !content || !senderType) {
      return NextResponse.json(
        { success: false, error: "بيانات الرسالة غير مكتملة" },
        { status: 400 }
      );
    }

    const message = await prisma.chatMessage.create({
      data: {
        senderType, // "MEMBER" or "STAFF"
        senderId: senderId || (senderType === "MEMBER" ? memberId : "STAFF"),
        receiverType: receiverType || (senderType === "MEMBER" ? "STAFF" : "MEMBER"),
        receiverId: receiverId || (senderType === "MEMBER" ? "STAFF" : memberId),
        memberId,
        staffId: staffId || null,
        content: content.trim(),
        isRead: false,
      },
    });

    return NextResponse.json({ success: true, message });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
