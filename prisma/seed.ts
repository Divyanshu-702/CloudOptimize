import bcrypt from 'bcryptjs';
import { loadDatabase, resetDatabase } from '../server/db/database';

async function seed() {
  console.log('--- Starting CloudOptimize Database Seeding ---');
  // Re-initialize and seed the active data store
  resetDatabase();
  const db = loadDatabase();

  console.log(`✓ Seeded ${db.users.length} users:`);
  db.users.forEach((u) => console.log(`   - [${u.role}] ${u.email}`));

  console.log(`✓ Seeded ${db.vms.length} Virtual Machines across AWS, GCP, Azure, and DigitalOcean`);
  console.log(`✓ Seeded ${db.recommendations.length} optimization recommendations`);
  console.log(`✓ Seeded ${db.vmMetrics.length} VM telemetry time-series records`);
  console.log(`✓ Seeded ${db.activityLogs.length} audit logs`);
  console.log(`✓ Seeded ${db.notifications.length} notifications`);
  console.log(`✓ Seeded ${db.reports.length} enterprise cost and utilization reports`);
  console.log('--- Database Seeding Completed Successfully ---');
}

seed().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
