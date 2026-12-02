import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { equipmentId, type, cost, description, technicianName, performedByName, recordInTreasury } = body;

    if (!equipmentId || !description) {
      return NextResponse.json(
        { success: false, error: "معرف الجهاز ووصف الصيانة مطلوبان" },
        { status: 400 }
      );
    }

    const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });
    if (!equipment) {
      return NextResponse.json({ success: false, error: "الجهاز غير موجود" }, { status: 404 });
    }

    const maintenanceCost = cost ? parseFloat(cost) : 0;

    // 1. Create Maintenance Record
    const maintenance = await prisma.equipmentMaintenance.create({
      data: {
        equipmentId,
        type: type || "ROUTINE",
        cost: maintenanceCost,
        description: description.trim(),
        technicianName: technicianName ? technicianName.trim() : null,
        performedByName: performedByName || "إدارة الصيانة",
        maintenanceDate: new Date(),
      },
    });

    // 2. Update equipment last maintenance date & status to OPERATIONAL
    await prisma.equipment.update({
      where: { id: equipmentId },
      data: {
        lastMaintenanceDate: new Date(),
        status: "OPERATIONAL",
      },
    });

    // 3. Record in Treasury as OUT (Expense) if requested and cost > 0
    if (recordInTreasury && maintenanceCost > 0) {
      await prisma.treasuryTransaction.create({
        data: {
          type: "OUT",
          category: "MAINTENANCE",
          amount: maintenanceCost,
          description: `مصاريف صيانة (${equipment.name}) — ${description}`,
          reference: equipment.equipmentCode,
          paymentMethod: "CASH",
          createdBy: performedByName || "إدارة الصيانة",
        },
      });
    }

    return NextResponse.json({ success: true, maintenance });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
