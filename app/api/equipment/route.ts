import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const equipment = await prisma.equipment.findMany({
      include: {
        maintenances: {
          orderBy: { maintenanceDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();

    // Calculate Depreciation & Metrics for each machine
    const equipmentWithDepreciation = equipment.map((item) => {
      const pDate = new Date(item.purchaseDate);
      const monthsUsed = Math.max(
        0,
        (now.getFullYear() - pDate.getFullYear()) * 12 + (now.getMonth() - pDate.getMonth())
      );

      const depreciableAmount = Math.max(0, item.purchasePrice - item.salvageValue);
      const totalMonthsLifespan = Math.max(1, item.lifespanYears * 12);
      const monthlyDepreciation = depreciableAmount / totalMonthsLifespan;
      const annualDepreciation = monthlyDepreciation * 12;

      // Accumulated Depreciation (capped at depreciable amount)
      const accumulatedDepreciation = Math.min(
        depreciableAmount,
        Math.round(monthlyDepreciation * monthsUsed * 100) / 100
      );

      // Current Net Book Value
      const netBookValue = Math.max(
        item.salvageValue,
        Math.round((item.purchasePrice - accumulatedDepreciation) * 100) / 100
      );

      // Depreciation percentage
      const depreciationPercentage =
        depreciableAmount > 0 ? Math.min(100, Math.round((accumulatedDepreciation / depreciableAmount) * 100)) : 0;

      // Total Maintenance Cost
      const totalMaintenanceCost = item.maintenances.reduce((acc, m) => acc + m.cost, 0);

      return {
        ...item,
        financials: {
          monthsUsed,
          monthlyDepreciation: Math.round(monthlyDepreciation * 100) / 100,
          annualDepreciation: Math.round(annualDepreciation * 100) / 100,
          accumulatedDepreciation,
          netBookValue,
          depreciationPercentage,
          totalMaintenanceCost,
        },
      };
    });

    // Summary totals for dashboard
    const summary = equipmentWithDepreciation.reduce(
      (acc, eq) => {
        acc.totalAssetValue += eq.purchasePrice;
        acc.totalAccumulatedDepreciation += eq.financials.accumulatedDepreciation;
        acc.totalNetBookValue += eq.financials.netBookValue;
        acc.totalMonthlyDepreciation += eq.financials.monthlyDepreciation;
        acc.totalMaintenanceSpent += eq.financials.totalMaintenanceCost;
        return acc;
      },
      {
        totalAssetValue: 0,
        totalAccumulatedDepreciation: 0,
        totalNetBookValue: 0,
        totalMonthlyDepreciation: 0,
        totalMaintenanceSpent: 0,
        count: equipment.length,
      }
    );

    return NextResponse.json({
      success: true,
      summary,
      equipment: equipmentWithDepreciation,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      category,
      brand,
      purchaseDate,
      purchasePrice,
      salvageValue,
      lifespanYears,
      location,
      status,
      imageUrl,
      notes,
    } = body;

    if (!name || !purchasePrice) {
      return NextResponse.json(
        { success: false, error: "اسم الجهاز وسعر الشراء مطلوبان" },
        { status: 400 }
      );
    }

    const count = await prisma.equipment.count();
    const prefix = category ? category.substring(0, 3).toUpperCase() : "EQ";
    const equipmentCode = `EQ-${prefix}-${101 + count}`;

    const newEquipment = await prisma.equipment.create({
      data: {
        equipmentCode,
        name: name.trim(),
        category: category || "CARDIO",
        brand: brand ? brand.trim() : null,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        purchasePrice: parseFloat(purchasePrice),
        salvageValue: salvageValue ? parseFloat(salvageValue) : 0,
        lifespanYears: lifespanYears ? parseInt(lifespanYears) : 5,
        location: location || "صالة التدريب الرئيسية",
        status: status || "OPERATIONAL",
        imageUrl: imageUrl || null,
        notes: notes || null,
      },
    });

    return NextResponse.json({ success: true, equipment: newEquipment });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, name, category, brand, purchasePrice, salvageValue, lifespanYears, location, status, notes } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف الجهاز مطلوب" }, { status: 400 });
    }

    const updated = await prisma.equipment.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(category && { category }),
        ...(brand !== undefined && { brand }),
        ...(purchasePrice && { purchasePrice: parseFloat(purchasePrice) }),
        ...(salvageValue !== undefined && { salvageValue: parseFloat(salvageValue) }),
        ...(lifespanYears && { lifespanYears: parseInt(lifespanYears) }),
        ...(location && { location }),
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
      },
    });

    return NextResponse.json({ success: true, equipment: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف الجهاز مطلوب للحذف" }, { status: 400 });
    }

    await prisma.equipment.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "تم حذف الجهاز بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
