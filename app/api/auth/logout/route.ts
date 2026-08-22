import { NextRequest, NextResponse } from "next/server";
import { logoutSession } from "@/lib/auth/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const token = req.cookies.get("tl_session")?.value;
  await logoutSession(token);
  const res = NextResponse.json({ status: true });
  res.cookies.set("tl_session", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
