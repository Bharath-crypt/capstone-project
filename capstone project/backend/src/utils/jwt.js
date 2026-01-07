import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

export function signResetToken(payload) {
	return jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
}

export function verifyResetToken(token) {
	return jwt.verify(token, JWT_SECRET);
}


