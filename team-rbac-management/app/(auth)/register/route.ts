import { generateJWT, hashPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const {name, email, password } = await request.json();
        if (!name || !email || !password) {
            return NextResponse.json(
                { message: "Name, email and password are required" },
                { status: 400 },
            );
        }
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return NextResponse.json(
                { message: "User with this email already exists" },
                { status: 409 },
            );
        }

        const hashedPassword = await hashPassword(password);
        const userCount = await prisma.user.count();
        const role = userCount === 0 ? "ADMIN" : "USER";
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role,
            },
            include: {
                team: true,
            }
        });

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
        }, { status: 201 });
        response.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60,
        });
        return response;
    } catch {
        return NextResponse.json(
            { message: "Invalid request body" },
            { status: 400 },
        );
    }
}