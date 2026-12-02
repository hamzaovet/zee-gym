import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");

    if (!memberId) {
      return NextResponse.json({ success: false, error: "معرف المشترك مطلوب" }, { status: 400 });
    }

    const records = await prisma.inBodyRecord.findMany({
      where: { memberId },
      orderBy: { recordedDate: "desc" },
    });

    return NextResponse.json({ success: true, records });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      memberId,
      weight,
      height,
      muscleMass,
      bodyFatPercent,
      visceralFat,
      waterPercent,
      bmr,
      chest,
      waist,
      arms,
      thighs,
      notes,
    } = body;

    if (!memberId || !weight) {
      return NextResponse.json({ success: false, error: "معرف المشترك والوزن مطلوبان" }, { status: 400 });
    }

    // Auto-calculate BMI if height provided
    let calculatedBmi: number | null = null;
    if (height && weight) {
      const hMeters = height / 100;
      calculatedBmi = Math.round((weight / (hMeters * hMeters)) * 10) / 10;
    }

    const record = await prisma.inBodyRecord.create({
      data: {
        memberId,
        weight: parseFloat(weight),
        height: height ? parseFloat(height) : null,
        muscleMass: muscleMass ? parseFloat(muscleMass) : null,
        bodyFatPercent: bodyFatPercent ? parseFloat(bodyFatPercent) : null,
        visceralFat: visceralFat ? parseInt(visceralFat) : null,
        waterPercent: waterPercent ? parseFloat(waterPercent) : null,
        bmr: bmr ? parseInt(bmr) : null,
        bmi: calculatedBmi,
        chest: chest ? parseFloat(chest) : null,
        waist: waist ? parseFloat(waist) : null,
        arms: arms ? parseFloat(arms) : null,
        thighs: thighs ? parseFloat(thighs) : null,
        notes: notes || null,
        recordedDate: new Date(),
      },
    });

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
