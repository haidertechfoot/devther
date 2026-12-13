import { NextResponse } from "next/server";
import { getSession } from "@/shared/auth/session";
import { UniversityRepository } from "@/modules/universities/university.repository";
import { z } from "zod";

const universityRepo = new UniversityRepository();

const createUniversitySchema = z.object({
    name: z.string().min(2),
    domain: z.string().optional(),
    country: z.string(),
    logo: z.string().url().optional(),
});

export async function GET() {
    const universities = await universityRepo.findAll();
    return NextResponse.json(universities);
}

export async function POST(req: Request) {
    try {
        const session = await getSession();
        if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        // Basic RBAC check - simplified for now
        const body = await req.json();
        const validatedData = createUniversitySchema.parse(body);

        const university = await universityRepo.create(validatedData);
        return NextResponse.json(university);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
}
