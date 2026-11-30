import "server-only";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import jwt, { JsonWebTokenError } from "jsonwebtoken";
import { Role, type User } from "../types";
import { prisma } from "./db";

const getJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("JWT_SECRET must be set to at least 32 characters.");
    }

    return secret;
};

const roleHierarchy: Record<Role, number> = {
    [Role.ADMIN]: 3,
    [Role.MANAGER]: 2,
    [Role.USER]: 1,
    [Role.GUEST]: 0,
};

export const hashPassword = async (password: string): Promise<string> => {
    return bcrypt.hash(password, 10);
};

export const verifyPassword = async (
    password: string,
    hashedPassword: string,
): Promise<boolean> => {
    return bcrypt.compare(password, hashedPassword);
};

export const generateJWT = (userId: string): string => {
    if (!userId) {
        throw new Error("A user ID is required to generate a JWT.");
    }

    return jwt.sign({ userId }, getJwtSecret(), {
        algorithm: "HS256",
        expiresIn: "1h",
    });
};

export const verifyJWT = (token: string): { userId: string } | null => {
    if (!token) {
        return null;
    }

    const secret = getJwtSecret();

    try {
        const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
        if (typeof payload === "string" || typeof payload.userId !== "string") {
            return null;
        }

        return { userId: payload.userId };
    } catch (error) {
        if (error instanceof JsonWebTokenError) {
            return null;
        }

        throw error;
    }
};

export const getCurrentUser = async (): Promise<User | null> => {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) {
        return null;
    }

    const decoded = verifyJWT(token);
    if (!decoded) {
        return null;
    }

    const userFromDb = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            teamId: true,
            createdAt: true,
            updatedAt: true,
        },
    });
    if (!userFromDb) {
        return null;
    }

    const role = Object.values(Role).find(
        (candidate) => candidate === userFromDb.role,
    );
    if (!role) {
        throw new Error("User record contains an unsupported role.");
    }

    return {
        id: userFromDb.id,
        name: userFromDb.name,
        email: userFromDb.email,
        role,
        teamId: userFromDb.teamId ?? undefined,
        createdAt: userFromDb.createdAt,
        updatedAt: userFromDb.updatedAt,
    };
};

export const checkUserPermission = (
    user: User,
    requiredRole: Role,
): boolean => {
    return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
};
