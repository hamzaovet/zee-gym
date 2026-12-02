import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, products });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, category, price, cost, stockQuantity, minStockAlert, imageUrl } = body;

    if (!name || price === undefined) {
      return NextResponse.json({ success: false, error: "اسم المنتج وسعر البيع مطلوبان" }, { status: 400 });
    }

    const count = await prisma.product.count();
    const code = `PRD-${category ? category.slice(0, 3).toUpperCase() : "GEN"}-${101 + count}`;

    const product = await prisma.product.create({
      data: {
        code,
        name: name.trim(),
        category: category || "SUPPLEMENTS",
        price: parseFloat(price),
        cost: cost ? parseFloat(cost) : 0,
        stockQuantity: stockQuantity ? parseInt(stockQuantity) : 0,
        minStockAlert: minStockAlert ? parseInt(minStockAlert) : 5,
        imageUrl: imageUrl || null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, name, category, price, cost, stockQuantity, minStockAlert, imageUrl, isActive } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المنتج مطلوب" }, { status: 400 });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(category && { category }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(cost !== undefined && { cost: parseFloat(cost) }),
        ...(stockQuantity !== undefined && { stockQuantity: parseInt(stockQuantity) }),
        ...(minStockAlert !== undefined && { minStockAlert: parseInt(minStockAlert) }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json({ success: true, product: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المنتج مطلوب" }, { status: 400 });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "تم حذف المنتج بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
