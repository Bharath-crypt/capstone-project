export function generateSixDigitOtp() {
	const min = 100000;
	const max = 999999;
	return String(Math.floor(Math.random() * (max - min + 1)) + min);
}

export function expiryInMinutes(minutes = 10) {
	const expires = new Date();
	expires.setMinutes(expires.getMinutes() + minutes);
	return expires;
}


