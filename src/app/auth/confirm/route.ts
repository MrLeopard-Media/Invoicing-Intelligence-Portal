import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase/server";
import { appOrigin } from "@/lib/config";
export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (
    token_hash &&
    (type === "invite" || type === "recovery" || type === "email")
  ) {
    const { error } = await (
      await supabase()
    ).auth.verifyOtp({ token_hash, type });
    if (!error)
      return NextResponse.redirect(
        new URL(
          type === "email" ? "/dashboard" : "/account/password",
          appOrigin(),
        ),
      );
  }
  return NextResponse.redirect(new URL("/login?error=link", appOrigin()));
}
