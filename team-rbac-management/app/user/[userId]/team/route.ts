import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, checkUserPermission } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { Role } from "@/app/types";

type RouteContext = {
    params: Promise<{ userId: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return NextResponse.json(
                { message: "User not authenticated" },
                { status: 401 },
            );
        }
        if (!checkUserPermission(user, Role.ADMIN)) {
            return NextResponse.json(
                { message: "Forbidden" },
                { status: 403 },
            );
        }

        const { userId } = await context.params;
        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { message: "Invalid JSON body" },
                { status: 400 },
            );
        }

        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body) ||
            !("teamId" in body)
        ) {
            return NextResponse.json(
                { message: "A teamId string or null is required" },
                { status: 400 },
            );
        }

        const teamId = body.teamId;
        if (
            teamId !== null &&
            (typeof teamId !== "string" || teamId.length === 0)
        ) {
            return NextResponse.json(
                { message: "teamId must be a non-empty string or null" },
                { status: 400 },
            );
        }

        if (teamId !== null) {
            const team = await prisma.team.findUnique({
                where: { id: teamId },
                select: { id: true },
            });
            if (!team) {
                return NextResponse.json(
                    { message: "Team not found" },
                    { status: 404 },
                );
            }
        }

        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true },
        });
        if (!targetUser) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 },
            );
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { teamId },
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
        });

        return NextResponse.json({
            user: updatedUser,
            message: teamId
                ? "User assigned to team"
                : "User unassigned from team",
        });
    } catch (error) {
        console.error("Unable to update user team:", error);
        return NextResponse.json(
            { message: "Unable to update user information" },
            { status: 500 },
        );
    }
}