import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Iniciando seed...");

  const passwordHash = await bcrypt.hash("Admin123!", 12);

  const admin = await prisma.usuario.upsert({
    where: { email: "admin@oficina.com" },
    update: {},
    create: {
      nombre: "Administrador",
      email: "admin@oficina.com",
      password: passwordHash,
      rol: "SUPER_ADMIN",
      activo: true,
      telefono: "809-000-0000",
    },
  });

  console.log("✅ Usuario SUPER_ADMIN creado:");
  console.log(`   Email:      ${admin.email}`);
  console.log(`   Contraseña: Admin123!`);
  console.log(`   Rol:        ${admin.rol}`);
  console.log("");
  console.log("⚠️  Cambia la contraseña después del primer login.");
}

main()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
