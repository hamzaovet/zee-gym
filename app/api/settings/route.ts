import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DEFAULT_MEN_SCHEDULE = [
  {
    days: "السبت • الاثنين • الأربعاء",
    hours: "9:00 ص – 3:00 م  |  8:00 م – 1:00 ص",
    note: "فترة صباحية + سهرة رجال كاملة",
  },
  {
    days: "الأحد • الثلاثاء • الخميس",
    hours: "6:00 م – 1:00 ص",
    note: "الفترة المسائية للرجال",
  },
  {
    days: "الجمعة",
    hours: "2:00 ظهراً – 12:00 منتصف الليل",
    note: "اليوم المفتوح للرجال",
  },
];

const DEFAULT_WOMEN_SCHEDULE = [
  {
    days: "الأحد • الثلاثاء • الخميس",
    hours: "9:00 ص – 5:30 م",
    note: "فترة صباحية وعصرية خاصة 100% للسيدات مع مدربات متخصصات",
  },
  {
    days: "السبت • الاثنين • الأربعاء",
    hours: "3:30 م – 7:30 م",
    note: "فترة السيدات المسائية وكلاسات اللياقة والـ Cardio",
  },
];

async function getOrCreateSettings() {
  let settings = await prisma.gymSettings.findUnique({
    where: { id: "default-settings" },
  });
  if (!settings) {
    settings = await prisma.gymSettings.create({
      data: {
        id: "default-settings",
        gymNameAr: "زي جيم",
        gymNameEn: "ZEE GYM",
        phone: "01041497911",
        whatsapp: "201041497911",
        address: "8 شارع ولي العهد - حدائق القبة - القاهرة",
        googleMapsUrl: "https://www.bing.com/maps/default.aspx?v=2&where1=8%20Wali%20El%20Ahd%20St.%2C%20Cairo%2C%20Egypt%2C%2011256",
        facebookUrl: "https://www.facebook.com/ZEEGYM1/",
        instagramUrl: "https://www.instagram.com/zeegym1",
        menSchedule: JSON.stringify(DEFAULT_MEN_SCHEDULE),
        womenSchedule: JSON.stringify(DEFAULT_WOMEN_SCHEDULE),
        systemLocked: false,
      },
    });
  }
  return settings;
}

export async function GET() {
  try {
    const settings = await getOrCreateSettings();
    let menScheduleList = DEFAULT_MEN_SCHEDULE;
    let womenScheduleList = DEFAULT_WOMEN_SCHEDULE;
    try {
      menScheduleList = JSON.parse(settings.menSchedule);
    } catch {}
    try {
      womenScheduleList = JSON.parse(settings.womenSchedule);
    } catch {}

    return NextResponse.json({
      success: true,
      settings,
      menScheduleList,
      womenScheduleList,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const {
      gymNameAr,
      gymNameEn,
      phone,
      whatsapp,
      address,
      googleMapsUrl,
      facebookUrl,
      instagramUrl,
      menSchedule,
      womenSchedule,
      systemLocked,
      lockMessage,
      requesterRole,
      requesterUsername,
    } = body;

    await getOrCreateSettings();

    const isMaestro = requesterUsername === "maestro" || requesterRole === "OWNER";

    if (systemLocked !== undefined && !isMaestro) {
      return NextResponse.json(
        { success: false, error: "قفل أو فتح المنظومة بالكامل صلاحية حصرية لحساب المايسترو فقط" },
        { status: 403 }
      );
    }

    const updated = await prisma.gymSettings.update({
      where: { id: "default-settings" },
      data: {
        ...(gymNameAr !== undefined && { gymNameAr }),
        ...(gymNameEn !== undefined && { gymNameEn }),
        ...(phone !== undefined && { phone }),
        ...(whatsapp !== undefined && { whatsapp }),
        ...(address !== undefined && { address }),
        ...(googleMapsUrl !== undefined && { googleMapsUrl }),
        ...(facebookUrl !== undefined && { facebookUrl }),
        ...(instagramUrl !== undefined && { instagramUrl }),
        ...(menSchedule !== undefined && {
          menSchedule: typeof menSchedule === "string" ? menSchedule : JSON.stringify(menSchedule),
        }),
        ...(womenSchedule !== undefined && {
          womenSchedule: typeof womenSchedule === "string" ? womenSchedule : JSON.stringify(womenSchedule),
        }),
        ...(systemLocked !== undefined && isMaestro && { systemLocked: Boolean(systemLocked) }),
        ...(lockMessage !== undefined && isMaestro && { lockMessage }),
      },
    });

    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
