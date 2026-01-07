import 'dotenv/config';
import bcrypt from 'bcrypt';
import { query } from '../config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function ensureSchema() {
	const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sql');
	const sql = fs.readFileSync(schemaPath, 'utf-8');
	await query(sql);
}

async function seed() {
	await ensureSchema();

	const teacherPassword = await bcrypt.hash('Teacher@123', 10);
	const studentPassword = await bcrypt.hash('Student@123', 10);

	// Upsert mock teacher
	await query(
		`INSERT INTO teachers (name, email, phone, password_hash, subject, created_at)
		 VALUES ($1,$2,$3,$4,$5,$6)
		 ON CONFLICT (email) DO UPDATE SET
		   name = EXCLUDED.name,
		   phone = EXCLUDED.phone,
		   password_hash = EXCLUDED.password_hash,
		   subject = EXCLUDED.subject`,
		['Richa', 'richa@gmail.com', '8572866084', teacherPassword, 'English', '2025-11-05 09:00:00']
	);

	// Upsert mock students
	await query(
		`INSERT INTO students (name, email, phone, password_hash, grade, section, created_at)
		 VALUES ($1,$2,$3,$4,$5,$6,$7)
		 ON CONFLICT (email) DO UPDATE SET
		   name = EXCLUDED.name,
		   phone = EXCLUDED.phone,
		   password_hash = EXCLUDED.password_hash,
		   grade = EXCLUDED.grade,
		   section = EXCLUDED.section`,
		['Vadlamudi Puneeth', 'nanipuneeth00@gmail.com', '9618429814', studentPassword, 10, 'A', '2025-11-05 09:05:00']
	);
	await query(
		`INSERT INTO students (name, email, phone, password_hash, grade, section, created_at)
		 VALUES ($1,$2,$3,$4,$5,$6,$7)
		 ON CONFLICT (email) DO UPDATE SET
		   name = EXCLUDED.name,
		   phone = EXCLUDED.phone,
		   password_hash = EXCLUDED.password_hash,
		   grade = EXCLUDED.grade,
		   section = EXCLUDED.section`,
		['Inapakolla Sai Vignesh', 'saivigneshinapakolla@gmail.com', '9391588556', studentPassword, 10, 'B', '2025-11-05 09:10:00']
	);
}

seed()
	.then(() => {
		// eslint-disable-next-line no-console
		console.log('Seeding completed.');
		process.exit(0);
	})
	.catch((err) => {
		// eslint-disable-next-line no-console
		console.error('Seeding failed:', err);
		process.exit(1);
	});


