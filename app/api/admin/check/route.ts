import { NextResponse } from "next/server";

import { isAdminEmail } from "@/lib/wix/admin";
import { resolveMemberFromRequest } from "@/lib/wix/resolve-member";

const HTTP_UNAUTHORIZED = 401;
const HTTP_BAD_GATEWAY = 502;

export async function POST(request: Request) {
  try {
    const member = await resolveMemberFromRequest(request);
    if (!member) {
      return NextResponse.json({ isAdmin: false }, { status: HTTP_UNAUTHORIZED });
    }

    return NextResponse.json({ isAdmin: await isAdminEmail(member.email) });
  } catch (error) {
    // A Wix não respondeu: não dá pra afirmar que a pessoa não é admin nem
    // que não está logada — só que a checagem falhou.
    console.error(error);
    return NextResponse.json({ isAdmin: false }, { status: HTTP_BAD_GATEWAY });
  }
}
