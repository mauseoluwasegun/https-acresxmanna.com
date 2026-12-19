import { getAuthServer } from "@/lib/auth-server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return getAuthServer().handler.GET(request);
}

export async function POST(request: Request) {
  return getAuthServer().handler.POST(request);
}
