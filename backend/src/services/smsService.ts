import { ENV } from '../config/env.js';

export interface SendSmsResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Sends a 6-digit OTP verification SMS to the specified Indian phone number.
 * Supports Fast2SMS (India), Twilio (Global), MSG91 (India), and Console fallback for Dev/Staging.
 */
export async function sendOtpSms(phone: string, otp: string): Promise<SendSmsResult> {
  const isProd = ENV.NODE_ENV === 'production';
  const provider = (ENV.SMS_PROVIDER || 'console').toLowerCase();

  // 1. Fast2SMS Provider (India quick SMS / OTP route)
  if (provider === 'fast2sms' && ENV.FAST2SMS_API_KEY) {
    try {
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: ENV.FAST2SMS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: phone,
        }),
      });

      const data: any = await response.json().catch(() => ({}));

      if (response.ok && (data.return === true || data.status_code === 200)) {
        return { success: true, messageId: data.request_id || 'fast2sms_sent' };
      }

      console.error('[SMS Provider Fast2SMS Error]:', data.message || 'Unknown provider error');
      return { success: false, error: data.message || 'Fast2SMS dispatch failed' };
    } catch (err: any) {
      console.error('[SMS Provider Fast2SMS Network Failure]:', err.message);
      return { success: false, error: 'SMS gateway network timeout' };
    }
  }

  // 2. Twilio Provider
  if (provider === 'twilio' && ENV.TWILIO_ACCOUNT_SID && ENV.TWILIO_AUTH_TOKEN && ENV.TWILIO_PHONE_NUMBER) {
    try {
      const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;
      const authHeader = 'Basic ' + Buffer.from(`${ENV.TWILIO_ACCOUNT_SID}:${ENV.TWILIO_AUTH_TOKEN}`).toString('base64');
      const params = new URLSearchParams();
      params.append('To', formattedPhone);
      params.append('From', ENV.TWILIO_PHONE_NUMBER);
      params.append('Body', `Your Bhomji Mart verification code is ${otp}. Valid for 5 minutes. Do not share this OTP with anyone.`);

      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${ENV.TWILIO_ACCOUNT_SID}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data: any = await response.json().catch(() => ({}));

      if (response.ok && data.sid) {
        return { success: true, messageId: data.sid };
      }

      console.error('[SMS Provider Twilio Error]:', data.message || 'Twilio send failed');
      return { success: false, error: data.message || 'Twilio dispatch failed' };
    } catch (err: any) {
      console.error('[SMS Provider Twilio Network Failure]:', err.message);
      return { success: false, error: 'Twilio network timeout' };
    }
  }

  // 3. MSG91 Provider
  if (provider === 'msg91' && ENV.MSG91_AUTH_KEY) {
    try {
      const formattedPhone = phone.startsWith('91') ? phone : `91${phone}`;
      const url = `https://control.msg91.com/api/v5/otp?template_id=${ENV.MSG91_TEMPLATE_ID}&mobile=${formattedPhone}&authkey=${ENV.MSG91_AUTH_KEY}&otp=${otp}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data: any = await response.json().catch(() => ({}));

      if (response.ok && (data.type === 'success' || data.message === 'OTP sent successfully')) {
        return { success: true, messageId: data.request_id || 'msg91_sent' };
      }

      console.error('[SMS Provider MSG91 Error]:', data.message || 'MSG91 send failed');
      return { success: false, error: data.message || 'MSG91 dispatch failed' };
    } catch (err: any) {
      console.error('[SMS Provider MSG91 Network Failure]:', err.message);
      return { success: false, error: 'MSG91 network timeout' };
    }
  }

  // 4. Production Warning if no external provider is configured
  if (isProd) {
    console.warn('[SMS Provider]: Running in production without configured SMS provider keys (Fast2SMS / Twilio / MSG91).');
    return {
      success: false,
      error: 'SMS service is temporarily unconfigured on this server. Please contact administrator.',
    };
  }

  // 5. Development / Staging Console Dispatch
  // Masked destination logged cleanly for local developer inspection & integration testing
  const maskedPhone = phone.slice(0, 2) + '••••••' + phone.slice(-2);
  console.log(`\n======================================================`);
  console.log(`  📲 [SMS SERVICE - DEV DISPATCH]`);
  console.log(`  Target Mobile : +91 ${maskedPhone}`);
  console.log(`  One-Time Code : ${otp}`);
  console.log(`  Validity      : 5 minutes`);
  console.log(`======================================================\n`);

  return { success: true, messageId: 'dev_console_dispatched' };
}
