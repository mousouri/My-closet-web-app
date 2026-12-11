import { NextResponse } from "next/server";
import { providers } from "@/lib/oauth";

export async function GET() {
  return NextResponse.json({ google: providers.google(), apple: providers.apple() });
}
