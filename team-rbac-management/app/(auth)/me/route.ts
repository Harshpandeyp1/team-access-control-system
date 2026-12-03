import { NextResponse } from "next/server";

export async function GET(request: Request) {
    try{
        const user = await getUserFromRequest(request);
        if (!user) {
            return NextResponse.json(
                { message: "User not authenticated" },
                { status: 401 },
            );
        }
        return NextResponse.json({ user });
    } catch {
        return NextResponse.json(
            { message: "Unable to fetch user information" },
            { status: 500 },
        );
    }
}