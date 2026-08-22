import { NextRequest, NextResponse } from "next/server";
import { registerUser } from "@/lib/auth/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, displayName } = body ?? {};
    const result = await registerUser({ email, password, displayName });
    if (!result.ok || !result.token) {
      return NextResponse.json({ status: false, error: result.error ?? "Registration failed" }, { status: 400 });
    }
    const res = NextResponse.json({ status: true, data: result.profile });
    res.cookies.set("tl_session", result.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
