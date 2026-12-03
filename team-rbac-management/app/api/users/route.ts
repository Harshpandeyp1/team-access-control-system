import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/db";
import { getCurrentUser } from "@/app/lib/auth";
import { Role } from "@/app/types";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json(
            { message: "User not authenticated" },
            { status: 401 },
        );
    }

    const searchParams = new URL(request.url).searchParams;
    const teamId = searchParams.get("teamId");
    const role = searchParams.get("role");
    const where: Prisma.UserWhereInput = {};

    if (user.role === Role.ADMIN) {
        // Admins can list all users.
    } else if (user.role === Role.MANAGER) {
        where.OR = [
            { teamId: user.teamId },
            { role: Role.USER },
        ];
    } else {
        where.teamId = user.teamId;
        where.role = { not: Role.ADMIN };
    }

    if (teamId) {
        where.teamId = teamId;
    }
    if (role) {
        if (!Object.values(Role).includes(role as Role)) {
            return NextResponse.json(
                { message: "Invalid role" },
                { status: 400 },
            );
        }
        where.role = role as Role;
    }

    const users = await prisma.user.findMany({
        where,
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            team: {
                select: {
                    id: true,
                    name: true,
                },
            },
            createdAt: true,
            updatedAt: true,
        },
        orderBy: {
            createdAt: "desc",
        },
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error("Unable to fetch users:", error);
    return NextResponse.json(
        { message: "Internal server error" },
        { status: 500 },
    );
  }
}