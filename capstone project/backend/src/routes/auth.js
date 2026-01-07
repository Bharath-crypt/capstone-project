import express from 'express';
import bcrypt from 'bcrypt';
import { query, withTransaction } from '../config/db.js';
import { generateSixDigitOtp, expiryInMinutes } from '../utils/otp.js';
import { sendOtpEmail } from '../config/mailer.js';
import { signResetToken, verifyResetToken } from '../utils/jwt.js';

const router = express.Router();

function getTableByRole(role) {
	if (role === 'teacher') return 'teachers';
	if (role === 'student') return 'students';
	return null;
}

router.post('/login', async (req, res) => {
	try {
		const { identifier, password, role } = req.body;
		const table = getTableByRole(role);
		if (!table) return res.status(400).json({ success: false, message: 'Invalid role' });
		if (!identifier || !password) return res.status(400).json({ success: false, message: 'Missing credentials' });

		const result = await query(
			`SELECT id, name, email, password_hash FROM ${table} WHERE email = $1 OR LOWER(name) = LOWER($1)`,
			[identifier]
		);
		if (result.rowCount === 0) return res.status(401).json({ success: false, message: 'Invalid credentials' });

		const user = result.rows[0];
		const ok = await bcrypt.compare(password, user.password_hash);
		if (!ok) return res.status(401).json({ success: false, message: 'Invalid credentials' });

		return res.json({
			success: true,
			message: 'Login successful',
			user: { id: user.id, name: user.name, email: user.email, role }
		});
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error(err);
		return res.status(500).json({ success: false, message: 'Server error' });
	}
});

router.post('/forgot-password', async (req, res) => {
	try {
		const { identifier, role } = req.body;
		const table = getTableByRole(role);
		if (!table) return res.status(400).json({ success: false, message: 'Invalid role' });
		if (!identifier) return res.status(400).json({ success: false, message: 'Identifier required' });

		const userRes = await query(
			`SELECT id, name, email FROM ${table} WHERE email = $1 OR LOWER(name) = LOWER($1)`,
			[identifier]
		);
		if (userRes.rowCount === 0) {
			// Do not reveal account existence
			return res.json({ success: true, message: 'If account exists, OTP was sent' });
		}
		const user = userRes.rows[0];

		const otp = generateSixDigitOtp();
		const expiresAt = expiryInMinutes(10);

		await query(
			`INSERT INTO password_resets (user_email, role, otp_code, expires_at) VALUES ($1,$2,$3,$4)`,
			[user.email, role, otp, expiresAt]
		);

		await sendOtpEmail({ to: user.email, otpCode: otp, role });

		return res.json({ success: true, message: 'OTP sent if account exists' });
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error(err);
		return res.status(500).json({ success: false, message: 'Server error' });
	}
});

router.post('/resend-otp', async (req, res) => {
	try {
		const { identifier, role } = req.body;
		const table = getTableByRole(role);
		if (!table) return res.status(400).json({ success: false, message: 'Invalid role' });
		if (!identifier) return res.status(400).json({ success: false, message: 'Identifier required' });

		const userRes = await query(
			`SELECT id, name, email FROM ${table} WHERE email = $1 OR LOWER(name) = LOWER($1)`,
			[identifier]
		);
		if (userRes.rowCount === 0) {
			return res.json({ success: true, message: 'If account exists, OTP was sent' });
		}
		const user = userRes.rows[0];

		const otp = generateSixDigitOtp();
		const expiresAt = expiryInMinutes(10);

		await withTransaction(async (client) => {
			await client.query(
				`UPDATE password_resets SET used = TRUE WHERE user_email = $1 AND role = $2 AND used = FALSE`,
				[user.email, role]
			);
			await client.query(
				`INSERT INTO password_resets (user_email, role, otp_code, expires_at) VALUES ($1,$2,$3,$4)`,
				[user.email, role, otp, expiresAt]
			);
		});

		await sendOtpEmail({ to: user.email, otpCode: otp, role });
		return res.json({ success: true, message: 'OTP resent' });
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error(err);
		return res.status(500).json({ success: false, message: 'Server error' });
	}
});

router.post('/verify-otp', async (req, res) => {
	try {
		const { identifier, role, otp } = req.body;
		const table = getTableByRole(role);
		if (!table) return res.status(400).json({ success: false, message: 'Invalid role' });
		if (!identifier || !otp) return res.status(400).json({ success: false, message: 'Missing fields' });

		const userRes = await query(
			`SELECT email FROM ${table} WHERE email = $1 OR LOWER(name) = LOWER($1)`,
			[identifier]
		);
		if (userRes.rowCount === 0) return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
		const email = userRes.rows[0].email;

		const otpRes = await query(
			`SELECT id, otp_code, expires_at, used FROM password_resets
			 WHERE user_email = $1 AND role = $2 AND used = FALSE
			 ORDER BY created_at DESC
			 LIMIT 1`,
			[email, role]
		);
		if (otpRes.rowCount === 0) return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
		const record = otpRes.rows[0];
		const now = new Date();

		if (record.otp_code !== otp) {
			return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
		}
		if (new Date(record.expires_at) < now) {
			return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
		}

		await query(`UPDATE password_resets SET used = TRUE WHERE id = $1`, [record.id]);
		const resetToken = signResetToken({ email, role });
		return res.json({ success: true, message: 'OTP verified', resetToken });
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error(err);
		return res.status(500).json({ success: false, message: 'Server error' });
	}
});

router.post('/reset-password', async (req, res) => {
	try {
		const { token, newPassword } = req.body;
		if (!token || !newPassword) return res.status(400).json({ success: false, message: 'Missing fields' });
		let decoded;
		try {
			decoded = verifyResetToken(token);
		} catch {
			return res.status(400).json({ success: false, message: 'Invalid or expired token' });
		}
		const { email, role } = decoded;
		const table = getTableByRole(role);
		if (!table) return res.status(400).json({ success: false, message: 'Invalid role' });

		const passwordHash = await bcrypt.hash(newPassword, 10);
		await query(
			`UPDATE ${table} SET password_hash = $1 WHERE email = $2`,
			[passwordHash, email]
		);
		return res.json({ success: true, message: 'Password reset successful' });
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error(err);
		return res.status(500).json({ success: false, message: 'Server error' });
	}
});

export default router;


