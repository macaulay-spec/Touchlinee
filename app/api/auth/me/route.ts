import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("tl_session")?.value;
  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ status: false, authenticated: false }, { status: 200 });
  return NextResponse.json({ status: true, authenticated: true, data: user });
}
