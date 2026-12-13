import "reflect-metadata";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "node:url";
import { AppDataSource } from "./config/data-source.js";
import { User } from "./entity/User.js";
import { Tenant } from "./entity/Tenant.js";
import { Roles } from "./constants/index.js";

async function seed() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Seeding default users is disabled in production");
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword || adminPassword.length < 9) {
        throw new Error(
            "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (min 9 chars) to seed an admin user",
        );
    }

    await AppDataSource.initialize();

    try {
        const tenantRepo = AppDataSource.getRepository(Tenant);
        const userRepo = AppDataSource.getRepository(User);

        const tenantName =
            process.env.SEED_TENANT_NAME?.trim() || "Default Company";
        const tenantAddress =
            process.env.SEED_TENANT_ADDRESS?.trim() ||
            "123 Main Street, City, Country";

        let tenant = await tenantRepo.findOne({
            where: { name: tenantName },
        });
        if (!tenant) {
            tenant = await tenantRepo.save(
                tenantRepo.create({ name: tenantName, address: tenantAddress }),
            );
        }

        const users: Array<{
            firstName: string;
            lastName: string;
            email: string;
            password: string;
            role: string;
            tenant: Tenant | null;
        }> = [
            {
                firstName: "Admin",
                lastName: "User",
                email: adminEmail,
                password: adminPassword,
                role: Roles.ADMIN,
                tenant: null,
            },
        ];

        const managerEmail = process.env.SEED_MANAGER_EMAIL?.trim();
        const managerPassword = process.env.SEED_MANAGER_PASSWORD;
        if (managerEmail && managerPassword && managerPassword.length >= 9) {
            users.push({
                firstName: "Manager",
                lastName: "User",
                email: managerEmail,
                password: managerPassword,
                role: Roles.MANAGER,
                tenant,
            });
        }

        for (const userData of users) {
            const existingUser = await userRepo.findOne({
                where: { email: userData.email },
            });
            if (existingUser) continue;

            const hashedPassword = await bcrypt.hash(userData.password, 10);
            await userRepo.save(
                userRepo.create({
                    firstName: userData.firstName,
                    lastName: userData.lastName,
                    email: userData.email,
                    password: hashedPassword,
                    role: userData.role,
                    tenant: userData.tenant,
                }),
            );
        }
    } finally {
        await AppDataSource.destroy();
    }
}

const isDirectRun =
    process.argv[1] !== undefined &&
    fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
    seed().catch((error) => {
        console.error(
            "Seed failed:",
            error instanceof Error ? error.message : String(error),
        );
        process.exitCode = 1;
    });
}
