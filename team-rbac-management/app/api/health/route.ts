import { connection, NextResponse } from "next/server";
import { checkDbConnection } from "../../lib/db";

export async function GET() {
    await connection();
    const isConnected = await checkDbConnection();
    if (!isConnected) {
        return NextResponse.json(
            { status: "error", message: "Database connection failed" },
            { status: 503 },
        );
    }
    return NextResponse.json(
        { status: "success", message: "Database connection successful" },
        { status: 200 },
    );
}