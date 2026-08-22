import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, updateUser } from "@/lib/auth/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("tl_session")?.value;
  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ status: false, authenticated: false }, { status: 401 });
  return NextResponse.json({ status: true, data: user });
}

export async function PATCH(req: NextRequest) {
  const token = req.cookies.get("tl_session")?.value;
  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ status: false, authenticated: false }, { status: 401 });
  const body = await req.json();
  const allowed = [
    "displayName", "photoURL", "onboarded", "followingTeams",
    "followingCompetitions", "notifPrefs", "theme", "saveData",
  ];
  const patch: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body && key in body) patch[key] = body[key];
  }
  const result = await updateUser(user.uid, patch);
  if (!result.ok) return NextResponse.json({ status: false, error: result.error }, { status: 400 });
  return NextResponse.json({ status: true, data: result.profile });
}
