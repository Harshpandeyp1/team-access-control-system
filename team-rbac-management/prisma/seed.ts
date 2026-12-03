import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
    console.log("Seeding database...");

    const engineering =
        (await prisma.team.findFirst({ where: { name: "Engineering" } })) ??
        (await prisma.team.create({
            data: {
                name: "Engineering",
                description: "Engineering team",
            },
        }));

    const marketing =
        (await prisma.team.findFirst({ where: { name: "Marketing" } })) ??
        (await prisma.team.create({
            data: {
                name: "Marketing",
                description: "Marketing team",
            },
        }));

    const password = await bcrypt.hash("Password123!", 10);

    await prisma.user.upsert({
        where: { email: "alice@example.com" },
        update: {
            name: "Alice",
            password,
            role: "ADMIN",
            teamId: engineering.id,
        },
        create: {
            name: "Alice",
            email: "alice@example.com",
            password,
            role: "ADMIN",
            teamId: engineering.id,
        },
    });

    await prisma.user.upsert({
        where: { email: "bob@example.com" },
        update: {
            name: "Bob",
            password,
            role: "MANAGER",
            teamId: engineering.id,
        },
        create: {
            name: "Bob",
            email: "bob@example.com",
            password,
            role: "MANAGER",
            teamId: engineering.id,
        },
    });

    await prisma.user.upsert({
        where: { email: "charlie@example.com" },
        update: {
            name: "Charlie",
            password,
            role: "USER",
            teamId: marketing.id,
        },
        create: {
            name: "Charlie",
            email: "charlie@example.com",
            password,
            role: "USER",
            teamId: marketing.id,
        },
    });

    console.log("Database seeded successfully.");
}

main()
    .catch((error) => {
        console.error("Failed to seed database:", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
