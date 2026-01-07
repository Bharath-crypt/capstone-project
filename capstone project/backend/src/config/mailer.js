import nodemailer from 'nodemailer';

const transport = process.env.SMTP_HOST
	? nodemailer.createTransport({
		host: process.env.SMTP_HOST,
		port: Number(process.env.SMTP_PORT || 587),
		secure: process.env.SMTP_SECURE === 'true',
		auth: process.env.SMTP_USER && process.env.SMTP_PASS ? {
			user: process.env.SMTP_USER,
			pass: process.env.SMTP_PASS
		} : undefined
	})
	: null;

export async function sendOtpEmail({ to, otpCode, role }) {
	const subject = `Your ${process.env.SCHOOL_NAME || 'School'} Portal OTP`;
	const text = `Your OTP for resetting the ${role} password is: ${otpCode}. It expires in 10 minutes.`;
	const html = `
		<div style="font-family: Arial, sans-serif; line-height:1.6">
			<h2>${process.env.SCHOOL_NAME || 'School'} Portal</h2>
			<p>Hello,</p>
			<p>Your OTP for resetting the <strong>${role}</strong> password is:</p>
			<p style="font-size:24px; font-weight:bold; letter-spacing:4px">${otpCode}</p>
			<p>This code will expire in 10 minutes.</p>
			<p>If you did not request this, you can safely ignore this email.</p>
		</div>
	`;

	if (!transport) {
		// eslint-disable-next-line no-console
		console.log('[DEV EMAIL] To:', to, 'Subject:', subject, 'OTP:', otpCode);
		return;
	}

	await transport.sendMail({
		from: process.env.MAIL_FROM || `no-reply@${(process.env.SCHOOL_NAME || 'school').toLowerCase().replace(/\s+/g, '')}.com`,
		to,
		subject,
		text,
		html
	});
}


