// src/seed/index.ts
import { connectToDB } from "../db/index.ts";
import { seedShops, SHOP_IDS } from "./shops.seed.ts";
import { seedCustomers } from "./customers.seed.ts";
import { seedProducts } from "./products.seed.ts";
import { seedInventory } from "./inventory.seed.ts";
import { seedSales } from "./sales.seed.ts";
import { seedExpenses } from "./expenses.seed.ts";
import { seedSuppliers, assignSuppliersToShops } from "./supplier.seed.ts"
import { seedPayments } from "./payment.seed.ts";
import { seedCategories } from "./category.seed.ts";
import { seedBudgets } from "./budget.seed.ts";
import { seedCredits } from "./credit.seed.ts";
import { clearDatabase } from "./utils/clearDatabase.ts";
import { generateTestUserId, seedUsers, assignSeedUsersToShops } from "./users.seed.ts";
import { getDateRange, SEED_DAYS } from "./utils/dateHelpers.ts";
import { faker } from "@faker-js/faker";


async function seed() {
  await connectToDB();
  await clearDatabase();
  faker.seed(2026);

  const { start, end } = getDateRange();
  
  console.log("\n🌱 Starting database seed...\n");
  console.log(`📅 Data will span ${SEED_DAYS} days (1 year):`);
  console.log(`   From: ${start.toLocaleDateString()} (Day 0 - Setup)`);
  console.log(`   To:   ${end.toLocaleDateString()} (Day ${SEED_DAYS - 1} - Today)`);
  console.log("");
  
  // Show the IDs that will be used
  console.log("📋 Reference IDs:");
  console.log(`   Test User ID: ${generateTestUserId()}`);
  console.log(`   Shop 1 ID: ${SHOP_IDS[0]}`);
  console.log(`   Shop 2 ID: ${SHOP_IDS[1]}`);
  console.log("");
  
  console.log("⏳ Timeline:");
  console.log("   Day 0-30: Initial setup and first customers");
  console.log("   Throughout 1 year: Customers, sales, expenses and payments");
  console.log("   Last 90 days: Highest sales activity");
  console.log("   Throughout: Expenses and payments");
  console.log("");

  const users = await seedUsers();
  console.log(`👤 Created ${users.length} credential users`);
  console.log("");

  const shops = await seedShops(4);
  await assignSeedUsersToShops(shops);

  // 1. Seed categories (global, not per-shop)
  const categories = await seedCategories();

  for (const shop of shops){
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📦 Seeding data for: ${shop.name}`);
    console.log(`   Shop ID: ${shop._id}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    // 2. Seed suppliers for this shop
    const suppliers = await seedSuppliers(20, shop._id);
    console.log(`   ✓ ${suppliers.length} suppliers`);

    // 3. Assign suppliers to this shop
    await assignSuppliersToShops([shop], suppliers);
    console.log("   ✓ Assigned suppliers to shop");

    // Get suppliers assigned to this shop
    const shopSuppliers = shop.supplierIds
      ? suppliers.filter(s =>
          shop.supplierIds.some((id: any) => id.equals(s._id))
        )
      : [];
    
    // Spread across the full year: Customers
    const customers = await seedCustomers(shop._id.toString());
    console.log(`   ✓ ${customers.length} customers (throughout 1 year)`);
    
    // Week 1 mostly: Products (with category and supplier links)
    const products = await seedProducts(shop._id.toString(), categories, shopSuppliers);
    console.log(`   ✓ ${products.length} products (mostly Week 1)`);
  
    // Week 1: Inventory
    await seedInventory(shop._id.toString(), products);
    console.log(`   ✓ Inventory records created (Week 1)`);
    
    // Week 2 onwards: Sales (growth pattern)
    const sales = await seedSales(shop._id, customers, products);
    console.log(`   ✓ ${sales.length} sales records (Week 2 - Today)`);
    
    // Throughout: Expenses
    const expenses = await seedExpenses(shop._id.toString());
    console.log(`   ✓ ${expenses.length} expense records (throughout)`);
    
    // Payments linked to sales
    const payments = await seedPayments(shop._id, sales);
    console.log(`   ✓ ${payments.length} payment records`);

    // Budgets per shop
    const budgets = await seedBudgets(shop._id.toString());
    console.log(`   ✓ ${budgets.length} budget records`);

    // Credits from credit sales + partial payments
    const credits = await seedCredits(shop._id, customers, sales);
    console.log(`   ✓ ${credits.length} credit records (from credit sales + payments)`);
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("✅ Database seeded successfully!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("\n📝 To use in frontend:");
  console.log("   - The mockup middleware uses Shop ID: 000000000000000000000001");
  console.log("   - Sign in with ram@seed.local, sita@seed.local, or hari@seed.local");
  console.log("   - Seed password: Seed@12345");
  console.log("   - Data spans 1 year for realistic dashboard and report metrics\n");
  
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
