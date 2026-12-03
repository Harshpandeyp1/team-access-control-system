import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, checkUserPermission } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { Role } from "@/app/types";

const isRole = (value: unknown): value is Role =>
    Object.values(Role).some((role) => role === value);

export async function PATCH(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser();
        if (!currentUser) {
            return NextResponse.json(
                { message: "User not authenticated" },
                { status: 401 },
            );
        }
        if (!checkUserPermission(currentUser, Role.ADMIN)) {
            return NextResponse.json(
                { message: "Forbidden" },
                { status: 403 },
            );
        }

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
            !("userId" in body) ||
            !("role" in body)
        ) {
            return NextResponse.json(
                { message: "A userId and valid role are required" },
                { status: 400 },
            );
        }

        const { userId, role } = body;
        if (typeof userId !== "string" || userId.length === 0 || !isRole(role)) {
            return NextResponse.json(
                { message: "A userId and valid role are required" },
                { status: 400 },
            );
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
            data: { role },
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
            message: "User role updated successfully",
        });
    } catch (error) {
        console.error("Unable to update user role:", error);
        return NextResponse.json(
            { message: "Unable to update user role" },
            { status: 500 },
        );
    }
}
