import { NextRequest, NextResponse } from "next/server";
import { loginUser } from "@/lib/auth/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body ?? {};
    const result = await loginUser({ email, password });
    if (!result.ok || !result.token) {
      return NextResponse.json({ status: false, error: result.error ?? "Login failed" }, { status: 401 });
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
