import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import nodemailer from "nodemailer";

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOtpEmail(toEmail: string, code: string, memberName: string) {
  try {
    const user = process.env.EMAIL_USER || "hamzaovet@gmail.com";
    const pass = process.env.EMAIL_PASS || "goyl rmse icox vrdh";

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `"ZEE GYM • زي جيم" <${user}>`,
      to: toEmail,
      subject: `كود تفعيل عضويتك في ZEE GYM: ${code}`,
      html: `
        <div dir="rtl" style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; padding: 35px 20px; border-radius: 20px; border: 2px solid #059669; max-width: 520px; margin: 0 auto; text-align: center;">
          <div style="background: #ffffff; padding: 16px 24px; border-radius: 16px; display: inline-block; border: 1px solid #cbd5e1; margin-bottom: 15px;">
            <h1 style="color: #059669; margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 1px;">ZEE GYM • زي جيم</h1>
            <p style="color: #64748b; font-size: 11px; margin: 4px 0 0 0; text-transform: uppercase; font-family: monospace;">MEN & LADIES FITNESS • SUPPLEMENTS • CAFE</p>
          </div>
          
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 25px; margin-top: 15px; text-align: right;">
            <p style="font-size: 15px; color: #0f172a; margin-top: 0;">أهلاً بك يا بطل <strong>${memberName}</strong>،</p>
            <p style="font-size: 13px; color: #475569; line-height: 1.8;">
              يسعدنا انضمامك إلى نادي ZEE GYM. لتأكيد حسابك والوصول إلى كارت العضوية والـ QR الشخصي ومواعيد التمرين، استخدم رمز التحقق التالي:
            </p>
            
            <div style="background: #ecfdf5; padding: 20px; border-radius: 14px; text-align: center; font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #059669; border: 2px dashed #10b981; margin: 25px 0;">
              ${code}
            </div>
            
            <p style="font-size: 11px; color: #64748b; text-align: center; margin-bottom: 0;">
              ⏱️ هذا الرمز صالح للاستخدام مرة واحدة لمدة 15 دقيقة.
            </p>
          </div>

          <div style="margin-top: 25px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 15px;">
            <p style="margin: 5px 0;">ZEE GYM Fitness Club • تطوير شركة أوركا (Orca Tech 🐬)</p>
          </div>
        </div>
      `,
    });

    console.log(`[Gmail Success] OTP ${code} sent to ${toEmail}`);
    return { sent: true };
  } catch (err) {
    console.error("Nodemailer error:", err);
    return { sent: false, error: err };
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "LOGIN";

    // 1. REGISTER OR REQUEST OTP
    if (action === "REQUEST_OTP" || action === "REGISTER") {
      const { name, phone, email, gender } = body;
      if (!phone) {
        return NextResponse.json({ success: false, error: "برجاء إدخال رقم الهاتف" }, { status: 400 });
      }

      const cleanPhone = phone.trim().replace(/\s+/g, "");
      const cleanEmail = email ? email.trim().toLowerCase() : null;
      const otpCode = generateOtp();

      let member = await prisma.member.findUnique({ where: { phone: cleanPhone } });

      if (member) {
        member = await prisma.member.update({
          where: { id: member.id },
          data: {
            ...(name && { name: name.trim() }),
            ...(cleanEmail && { email: cleanEmail }),
            verificationCode: otpCode,
          },
        });
      } else {
        const count = await prisma.member.count();
        const memberCode = `ZEE-${1000 + count + 1}`;
        member = await prisma.member.create({
          data: {
            memberCode,
            name: name?.trim() || "مشترك جديد",
            phone: cleanPhone,
            email: cleanEmail,
            gender: gender || "MALE",
            verificationCode: otpCode,
            qrCode: `${memberCode}-${Date.now()}`,
            isVerified: false,
          },
        });
      }

      let emailSent = false;
      if (cleanEmail) {
        const mailRes = await sendOtpEmail(cleanEmail, otpCode, member.name);
        emailSent = mailRes.sent;
      }

      return NextResponse.json({
        success: true,
        message: cleanEmail
          ? `تم إرسال كود التحقق المكون من 6 أرقام إلى بريدك الإلكتروني (${cleanEmail})`
          : "تم إنشاء كود التحقق بنجاح",
        phone: member.phone,
        email: member.email,
        emailSent,
        // Development fallback code:
        devOtp: otpCode,
      });
    }

    // 2. VERIFY OTP
    if (action === "VERIFY_OTP") {
      const { phone, code } = body;
      if (!phone || !code) {
        return NextResponse.json({ success: false, error: "برجاء إدخال الهاتف وكود التحقق" }, { status: 400 });
      }

      const cleanPhone = phone.trim().replace(/\s+/g, "");
      const member = await prisma.member.findUnique({
        where: { phone: cleanPhone },
        include: {
          subscriptions: {
            include: { plan: true },
            orderBy: { endDate: "desc" },
            take: 1,
          },
          assignedCoach: {
            select: { id: true, name: true, phone: true, role: true },
          },
        },
      });

      if (!member) {
        return NextResponse.json({ success: false, error: "المشترك غير موجود" }, { status: 404 });
      }

      if (member.verificationCode !== code.trim()) {
        return NextResponse.json({ success: false, error: "كود التحقق غير صحيح" }, { status: 400 });
      }

      // Mark verified
      const verifiedMember = await prisma.member.update({
        where: { id: member.id },
        data: { isVerified: true, verificationCode: null },
      });

      return NextResponse.json({
        success: true,
        message: "تم تسجيل الدخول بنجاح!",
        member: {
          ...member,
          isVerified: true,
        },
      });
    }

    // 3. PASSWORD DIRECT LOGIN
    if (action === "LOGIN_PASSWORD") {
      const { phone, password } = body;
      if (!phone || !password) {
        return NextResponse.json({ success: false, error: "برجاء إدخال الهاتف وكلمة المرور" }, { status: 400 });
      }

      const cleanPhone = phone.trim().replace(/\s+/g, "");
      const member = await prisma.member.findUnique({
        where: { phone: cleanPhone },
        include: {
          subscriptions: {
            include: { plan: true },
            orderBy: { endDate: "desc" },
            take: 1,
          },
          assignedCoach: {
            select: { id: true, name: true, phone: true, role: true },
          },
        },
      });

      if (!member || member.passwordHash !== password) {
        return NextResponse.json({ success: false, error: "رقم الهاتف أو كلمة المرور غير صحيحة" }, { status: 401 });
      }

      return NextResponse.json({
        success: true,
        message: "تم تسجيل الدخول بنجاح",
        member,
      });
    }

    return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    console.error("Member Auth Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
