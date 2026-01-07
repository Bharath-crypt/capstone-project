const API_BASE = (localStorage.getItem('apiBase') || 'http://localhost:4000') + '/api';

const studentTab = document.getElementById('studentTab');
const teacherTab = document.getElementById('teacherTab');
const loginForm = document.getElementById('loginForm');
const loginMsg = document.getElementById('loginMsg');
const forgotLink = document.getElementById('forgotLink');
const otpModal = document.getElementById('otpModal');
const forgotIdentifier = document.getElementById('forgotIdentifier');
const sendOtpBtn = document.getElementById('sendOtpBtn');
const otpSection = document.getElementById('otpSection');
const otpInput = document.getElementById('otpInput');
const verifyOtpBtn = document.getElementById('verifyOtpBtn');
const resendOtpBtn = document.getElementById('resendOtpBtn');
const otpMsg = document.getElementById('otpMsg');
const closeModal = document.getElementById('closeModal');

let role = 'student';

function setRole(newRole) {
	role = newRole;
	document.body.classList.toggle('theme-teacher', role === 'teacher');
	document.body.classList.toggle('theme-student', role === 'student');
	studentTab.classList.toggle('active', role === 'student');
	teacherTab.classList.toggle('active', role === 'teacher');
}

studentTab.addEventListener('click', () => setRole('student'));
teacherTab.addEventListener('click', () => setRole('teacher'));

loginForm.addEventListener('submit', async (e) => {
	e.preventDefault();
	loginMsg.textContent = '';
	const identifier = document.getElementById('identifier').value.trim();
	const password = document.getElementById('password').value;
	try {
		const res = await fetch(`${API_BASE}/auth/login`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identifier, password, role })
		});
		const data = await res.json();
		if (!data.success) {
			loginMsg.textContent = data.message || 'Login failed';
			loginMsg.className = 'msg error';
		} else {
			loginMsg.textContent = 'Login successful!';
			loginMsg.className = 'msg success';
			// Demo: redirect to a dashboard placeholder
			setTimeout(() => {
				location.href = `./index.html?role=${role}&welcome=1`;
			}, 600);
		}
	} catch (err) {
		loginMsg.textContent = 'Network error';
		loginMsg.className = 'msg error';
	}
});

forgotLink.addEventListener('click', (e) => {
	e.preventDefault();
	otpModal.classList.remove('hidden');
	otpSection.classList.add('hidden');
	otpMsg.textContent = '';
});

closeModal.addEventListener('click', () => {
	otpModal.classList.add('hidden');
});

sendOtpBtn.addEventListener('click', async () => {
	otpMsg.textContent = '';
	const identifier = forgotIdentifier.value.trim();
	if (!identifier) {
		otpMsg.textContent = 'Please enter your email or username.';
		otpMsg.className = 'msg error';
		return;
	}
	try {
		const res = await fetch(`${API_BASE}/auth/forgot-password`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identifier, role })
		});
		await res.json();
		otpSection.classList.remove('hidden');
		otpMsg.textContent = 'If the account exists, OTP was sent to email.';
		otpMsg.className = 'msg success';
	} catch {
		otpMsg.textContent = 'Network error';
		otpMsg.className = 'msg error';
	}
});

resendOtpBtn.addEventListener('click', async () => {
	otpMsg.textContent = '';
	const identifier = forgotIdentifier.value.trim();
	if (!identifier) {
		otpMsg.textContent = 'Please enter your email or username.';
		otpMsg.className = 'msg error';
		return;
	}
	try {
		const res = await fetch(`${API_BASE}/auth/resend-otp`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identifier, role })
		});
		await res.json();
		otpMsg.textContent = 'OTP resent.';
		otpMsg.className = 'msg success';
	} catch {
		otpMsg.textContent = 'Network error';
		otpMsg.className = 'msg error';
	}
});

verifyOtpBtn.addEventListener('click', async () => {
	otpMsg.textContent = '';
	const identifier = forgotIdentifier.value.trim();
	const otp = otpInput.value.trim();
	if (!identifier || !otp) {
		otpMsg.textContent = 'Enter email/username and OTP.';
		otpMsg.className = 'msg error';
		return;
	}
	try {
		const res = await fetch(`${API_BASE}/auth/verify-otp`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identifier, role, otp })
		});
		const data = await res.json();
		if (!data.success) {
			otpMsg.textContent = data.message || 'OTP invalid or expired.';
			otpMsg.className = 'msg error';
			return;
		}
		// Redirect to reset page with token and role
		const token = encodeURIComponent(data.resetToken);
		location.href = `./reset.html?token=${token}&role=${encodeURIComponent(role)}`;
	} catch {
		otpMsg.textContent = 'Network error';
		otpMsg.className = 'msg error';
	}
});


