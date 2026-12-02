import "dotenv/config";
import { prisma } from "../lib/prisma";
import QRCode from "qrcode";

async function main() {
  console.log("Seeding ZEE GYM Neon PostgreSQL database...");

  // 1. Gym Settings & Separate Men / Women Schedules
  const menSchedule = [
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

  const womenSchedule = [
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

  await prisma.gymSettings.upsert({
    where: { id: "default-settings" },
    update: {
      gymNameAr: "زي جيم",
      gymNameEn: "ZEE GYM",
      phone: "01041497911",
      whatsapp: "201041497911",
      address: "8 شارع ولي العهد - حدائق القبة - القاهرة",
      googleMapsUrl:
        "https://www.bing.com/maps/default.aspx?v=2&where1=8%20Wali%20El%20Ahd%20St.%2C%20Cairo%2C%20Egypt%2C%2011256",
      facebookUrl: "https://www.facebook.com/ZEEGYM1/",
      instagramUrl: "https://www.instagram.com/zeegym1",
      menSchedule: JSON.stringify(menSchedule),
      womenSchedule: JSON.stringify(womenSchedule),
    },
    create: {
      id: "default-settings",
      gymNameAr: "زي جيم",
      gymNameEn: "ZEE GYM",
      phone: "01041497911",
      whatsapp: "201041497911",
      address: "8 شارع ولي العهد - حدائق القبة - القاهرة",
      googleMapsUrl:
        "https://www.bing.com/maps/default.aspx?v=2&where1=8%20Wali%20El%20Ahd%20St.%2C%20Cairo%2C%20Egypt%2C%2011256",
      facebookUrl: "https://www.facebook.com/ZEEGYM1/",
      instagramUrl: "https://www.instagram.com/zeegym1",
      menSchedule: JSON.stringify(menSchedule),
      womenSchedule: JSON.stringify(womenSchedule),
      systemLocked: false,
    },
  });

  // 2. Clean Single-Word Staff Users
  const staffSeed = [
    {
      name: "م / حمزة عباس (المايسترو)",
      username: "maestro",
      passwordHash: "123456789",
      pin: "157230",
      role: "OWNER",
      gender: "MALE",
      phone: "01018671000",
    },
    {
      name: "مدير نادي ZEE GYM",
      username: "manager",
      passwordHash: "Zee@8421",
      pin: "482910",
      role: "MANAGER",
      gender: "MALE",
      phone: "01022001100",
    },
    {
      name: "استقبال ومنسق ZEE GYM",
      username: "reception",
      passwordHash: "Zee@5190",
      pin: "739154",
      role: "RECEPTION",
      gender: "MALE",
      phone: "01022001101",
    },
    {
      name: "كاشير الكافيه والمكملات",
      username: "cashier",
      passwordHash: "Zee@3642",
      pin: "615829",
      role: "CASHIER",
      gender: "MALE",
      phone: "01022001102",
    },
    {
      name: "كابتن أحمد (مدرب الرجال)",
      username: "coach1",
      passwordHash: "Zee@6214",
      pin: "294715",
      role: "COACH_MEN",
      gender: "MALE",
      phone: "01022001103",
    },
    {
      name: "كابتن سارة (مدربة السيدات)",
      username: "coach2",
      passwordHash: "Zee@7935",
      pin: "836420",
      role: "COACH_WOMEN",
      gender: "FEMALE",
      phone: "01022001104",
    },
  ];

  const userMap: Record<string, string> = {};
  for (const s of staffSeed) {
    const u = await prisma.user.upsert({
      where: { username: s.username },
      update: {
        name: s.name,
        passwordHash: s.passwordHash,
        pin: s.pin,
        role: s.role,
        gender: s.gender,
        phone: s.phone,
        isActive: true,
      },
      create: {
        ...s,
        isActive: true,
      },
    });
    userMap[s.username] = u.id;
  }

  // 3. Plans (Men, Women, Quarterly, VIP PT)
  const existingPlansCount = await prisma.plan.count();
  let defaultMenPlanId = "";
  let defaultWomenPlanId = "";

  if (existingPlansCount === 0) {
    const pMen = await prisma.plan.create({
      data: {
        name: "اشتراك رجال شهري متكامل",
        category: "MEN",
        durationDays: 30,
        sessionsCount: 0,
        price: 550,
        maxFreezeDays: 5,
        features: JSON.stringify([
          "حضور غير محدود في مواعيد الرجال",
          "كارت دخول QR إلكتروني بالصورة",
          "قياس InBody مجاني شهرياً",
          "متابعة مع كابتن الصالة",
        ]),
      },
    });
    defaultMenPlanId = pMen.id;

    const pWomen = await prisma.plan.create({
      data: {
        name: "باقة السيدات الشهرية الخاصة",
        category: "WOMEN",
        durationDays: 30,
        sessionsCount: 0,
        price: 550,
        maxFreezeDays: 7,
        features: JSON.stringify([
          "خصوصية كاملة 100% في مواعيد السيدات",
          "إشراف مدربة متخصصة طوال الفترة",
          "كارت دخول QR إلكتروني",
          "تقييم لياقة وقياس InBody",
        ]),
      },
    });
    defaultWomenPlanId = pWomen.id;

    await prisma.plan.create({
      data: {
        name: "باقة 3 شهور بلس (توفير)",
        category: "UNISEX",
        durationDays: 90,
        sessionsCount: 0,
        price: 1400,
        maxFreezeDays: 15,
        features: JSON.stringify([
          "خصم خاص على الاشتراك الربع سنوي",
          "3 قياسات InBody مجانية",
          "برنامج غذائي وتدريبي محدث",
          "دعوة صديق يوم مجاني شهرياً",
        ]),
      },
    });

    await prisma.plan.create({
      data: {
        name: "باقة VIP تدريب شخصي PT",
        category: "VIP_PT",
        durationDays: 30,
        sessionsCount: 16,
        price: 1800,
        maxFreezeDays: 10,
        features: JSON.stringify([
          "16 جلسة تدريب شخصي مع الكابتن",
          "نظام غذائي مفصل أسبوعياً",
          "مشروب استشفاء مجاني من الكافيه",
          "أولوية الحجز والخزينة الخاصة",
        ]),
      },
    });
  } else {
    const firstMen = await prisma.plan.findFirst({ where: { category: "MEN" } });
    const firstWomen = await prisma.plan.findFirst({ where: { category: "WOMEN" } });
    defaultMenPlanId = firstMen?.id || "";
    defaultWomenPlanId = firstWomen?.id || "";
  }

  // 4. Supplements & ZEE Cafe Corner Products (With Studio Images)
  const productsSeed = [
    { code: "SUP-101", name: "سكوب واي بروتين أيزوليت (Iso Whey)", category: "SUPPLEMENTS", price: 65, cost: 40, stockQuantity: 80, imageUrl: "/images/products/whey-tub.jpg" },
    { code: "SUP-102", name: "سكوب كرياتين مونوهيدرات نقي", category: "SUPPLEMENTS", price: 35, cost: 20, stockQuantity: 90, imageUrl: "/images/products/creatine.jpg" },
    { code: "SUP-103", name: "جرعة طاقة قبل التمرين (Pre-Workout)", category: "SUPPLEMENTS", price: 45, cost: 25, stockQuantity: 60, imageUrl: "/images/products/preworkout.jpg" },
    { code: "SUP-104", name: "عبوة Gold Whey Protein (كامل)", category: "SUPPLEMENTS", price: 2450, cost: 2000, stockQuantity: 10, imageUrl: "/images/products/whey-tub.jpg" },
    { code: "CAF-201", name: "مياه معدنية باردة 600 مل", category: "DRINKS", price: 10, cost: 5, stockQuantity: 200, imageUrl: "/images/products/water.jpg" },
    { code: "CAF-202", name: "قهوة إسبريسو دبل / بلاك كوفي", category: "DRINKS", price: 30, cost: 12, stockQuantity: 120, imageUrl: "/images/products/espresso.jpg" },
    { code: "CAF-203", name: "آيس كوفي بروتين شيك", category: "DRINKS", price: 75, cost: 42, stockQuantity: 45, imageUrl: "/images/products/iced-coffee.jpg" },
    { code: "CAF-204", name: "مشروب طاقة ومياه فوارة بالليمون", category: "DRINKS", price: 40, cost: 22, stockQuantity: 70, imageUrl: "/images/products/energy-drink.jpg" },
    { code: "SNK-301", name: "بسكوت شوفان بالعسل والمكسرات (2 قطعة)", category: "SNACKS", price: 25, cost: 13, stockQuantity: 65, imageUrl: "/images/products/oat-cookies.jpg" },
    { code: "SNK-302", name: "بروتين بار شوكولاتة (20 جم بروتين)", category: "SNACKS", price: 55, cost: 34, stockQuantity: 50, imageUrl: "/images/products/cookies-bar.jpg" },
    { code: "SNK-303", name: "كوكيز دايت بالشوفان والكاكاو", category: "SNACKS", price: 35, cost: 18, stockQuantity: 55, imageUrl: "/images/products/oat-cookies.jpg" },
    { code: "ACC-401", name: "شيكر ZEE GYM الرياضي الاحترافي", category: "ACCESSORIES", price: 140, cost: 75, stockQuantity: 25, imageUrl: "/images/products/shaker.jpg" },
  ];

  for (const p of productsSeed) {
    await prisma.product.upsert({
      where: { code: p.code },
      update: { name: p.name, price: p.price, stockQuantity: p.stockQuantity, imageUrl: p.imageUrl, isActive: true },
      create: { ...p, minStockAlert: 10, isActive: true },
    });
  }

  // 5. Gym Equipment
  const eqSeed = [
    { equipmentCode: "EQ-STR-101", name: "سميث ماشين أوليمبي متعدد الزوايا", category: "STRENGTH", brand: "Matrix", purchasePrice: 68000, salvageValue: 12000, lifespanYears: 8, location: "صالة الحديد الرئيسية" },
    { equipmentCode: "EQ-CRD-102", name: "مشاية جري كهربائية AC Motor Pro", category: "CARDIO", brand: "Technogym", purchasePrice: 54000, salvageValue: 8000, lifespanYears: 6, location: "منطقة الكارديو" },
    { equipmentCode: "EQ-STR-103", name: "جهاز سحب أمامي وخلفي Cable Crossover", category: "STRENGTH", brand: "Impulse", purchasePrice: 49000, salvageValue: 9000, lifespanYears: 7, location: "صالة الحديد الرئيسية" },
    { equipmentCode: "EQ-CRD-104", name: "دراجة سبينينج هوائية", category: "CARDIO", brand: "LifeFitness", purchasePrice: 22000, salvageValue: 4000, lifespanYears: 6, location: "منطقة الكارديو" },
  ];

  for (const eq of eqSeed) {
    await prisma.equipment.upsert({
      where: { equipmentCode: eq.equipmentCode },
      update: {},
      create: { ...eq, purchaseDate: new Date("2025-06-01"), status: "OPERATIONAL" },
    });
  }

  // 6. Demo Members with QR Cards & Active Subscriptions
  const demoMembers = [
    {
      memberCode: "ZEE-1001",
      name: "كريم طارق حسن",
      phone: "01099887766",
      email: "karim@zeegym.com",
      passwordHash: "123456",
      gender: "MALE",
      allowedSchedule: "السبت - الاثنين - الأربعاء (الفترة المسائية 8م - 12ص)",
      lockerNumber: "M-12",
      assignedCoachId: userMap["coach1"],
      planId: defaultMenPlanId,
    },
    {
      memberCode: "ZEE-1002",
      name: "نوران خالد محمود",
      phone: "01188776655",
      email: "nouran@zeegym.com",
      passwordHash: "123456",
      gender: "FEMALE",
      allowedSchedule: "الأحد - الثلاثاء - الخميس (فترة السيدات 10ص - 3م)",
      lockerNumber: "L-08",
      assignedCoachId: userMap["coach2"],
      planId: defaultWomenPlanId,
    },
  ];

  for (const dm of demoMembers) {
    const existing = await prisma.member.findUnique({ where: { memberCode: dm.memberCode } });
    if (!existing) {
      const qrPayload = JSON.stringify({
        code: dm.memberCode,
        phone: dm.phone,
        name: dm.name,
        gender: dm.gender,
      });
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 320,
        margin: 1,
        color: { dark: "#0f172a", light: "#ffffff" },
      });

      const created = await prisma.member.create({
        data: {
          memberCode: dm.memberCode,
          name: dm.name,
          phone: dm.phone,
          email: dm.email,
          passwordHash: dm.passwordHash,
          gender: dm.gender,
          allowedSchedule: dm.allowedSchedule,
          qrCode: qrDataUrl,
          lockerNumber: dm.lockerNumber,
          assignedCoachId: dm.assignedCoachId,
          status: "ACTIVE",
          isVerified: true,
        },
      });

      if (dm.planId) {
        const plan = await prisma.plan.findUnique({ where: { id: dm.planId } });
        if (plan) {
          const endDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
          await prisma.subscription.create({
            data: {
              memberId: created.id,
              planId: plan.id,
              startDate: new Date(),
              endDate,
              price: plan.price,
              paidAmount: plan.price,
              remainingAmount: 0,
              status: "ACTIVE",
            },
          });
          await prisma.treasuryTransaction.create({
            data: {
              type: "IN",
              category: "SUBSCRIPTION",
              amount: plan.price,
              description: `اشتراك افتتاحي (${plan.name}) — ${created.name}`,
              reference: created.memberCode,
              paymentMethod: "CASH",
              createdBy: "reception",
            },
          });
        }
      }

      await prisma.inBodyRecord.create({
        data: {
          memberId: created.id,
          weight: dm.gender === "MALE" ? 78.5 : 62.0,
          height: dm.gender === "MALE" ? 178 : 165,
          muscleMass: dm.gender === "MALE" ? 36.2 : 24.5,
          bodyFatPercent: dm.gender === "MALE" ? 15.8 : 22.0,
          bmi: dm.gender === "MALE" ? 24.8 : 22.8,
          notes: "قياس مبدئي ممتاز عند فتح العضوية",
        },
      });
    }
  }

  console.log("ZEE GYM Seed Completed Successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
