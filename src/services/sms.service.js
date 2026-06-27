// SMS OTP stub — replace with Twilio/MSG91 integration
export const sendSmsOtp = async (phone, otp) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[SMS STUB] To: ${phone}, OTP: ${otp}`);
  }
};
