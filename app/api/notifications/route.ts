import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminEnabled, adminDb, verifyIdToken } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("token")?.value || req.headers.get("authorization")?.replace("Bearer ", "");
  if (!firebaseAdminEnabled()) {
    return NextResponse.json({ status: false, error: "Firebase admin not configured" }, { status: 503 });
  }
  if (!token) return NextResponse.json({ status: false, error: "Unauthorized" }, { status: 401 });
  const uid = await verifyIdToken(token);
  if (!uid) return NextResponse.json({ status: false, error: "Unauthorized" }, { status: 401 });

  try {
    const db = adminDb();
    const snap = await db.collection("notifications").where("uid", "==", uid).orderBy("createdAt", "desc").limit(50).get();
    const notifications = snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }));
    return NextResponse.json({ status: true, data: { count: notifications.length, notifications } });
  } catch (e) {
    return NextResponse.json({ status: false, error: "Failed to load notifications" }, { status: 500 });
  }
}
