import { Pool } from 'pg';

const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
	ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

export async function query(sql, params = []) {
	const client = await pool.connect();
	try {
		const result = await client.query(sql, params);
		return result;
	} finally {
		client.release();
	}
}

export async function withTransaction(callback) {
	const client = await pool.connect();
	try {
		await client.query('BEGIN');
		const value = await callback(client);
		await client.query('COMMIT');
		return value;
	} catch (err) {
		await client.query('ROLLBACK');
		throw err;
	} finally {
		client.release();
	}
}


