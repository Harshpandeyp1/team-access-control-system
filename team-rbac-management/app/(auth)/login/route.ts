import { generateJWT, verifyPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { message: "Invalid request body" },
            { status: 400 },
        );
    }

    if (
        typeof body !== "object"
        || body === null
        || !("email" in body)
        || !("password" in body)
        || typeof body.email !== "string"
        || typeof body.password !== "string"
    ) {
        return NextResponse.json(
            { message: "Email and password are required" },
            { status: 400 },
        );
    }

    const email = body.email.trim();
    const password = body.password;

    if (!email || !password) {
        return NextResponse.json(
            { message: "Email and password are required" },
            { status: 400 },
        );
    }

    try {
        const user = await prisma.user.findUnique({
            where: { email },
            include: { team: true },
        });

        if (!user) {
            return NextResponse.json(
                { message: "Invalid email or password" },
                { status: 401 },
            );
        }

        const isPasswordValid = await verifyPassword(password, user.password);
        if (!isPasswordValid) {
            return NextResponse.json(
                { message: "Invalid email or password" },
                { status: 401 },
            );
        }

        const token = generateJWT(user.id);
        const response = NextResponse.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                teamId: user.teamId,
                team: user.team,
                token,
            },
        }, { status: 200 });
        response.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60,
        });
        return response;
    } catch {
        return NextResponse.json(
            { message: "Unable to log in" },
            { status: 500 },
        );
    }
}