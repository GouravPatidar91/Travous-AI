import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key');

// --- Regex Intent Patterns ---
const BOOK_DOCTOR_REGEX = /(book|schedule|make|need|want|get).*(doctor|appointment|consultation)/i;
const MEDICINE_REMINDER_REGEX = /(set|make|remind|need|want).*(reminder|medicine|pill)/i;

// -------------------------------------------------------------------
// OpenRouter: Analyse symptoms and return medical advisory JSON
// -------------------------------------------------------------------
async function analyseSymptoms(symptoms: string[]): Promise<{ medicines: string[]; precautions: string[]; summary: string } | null> {
  if (!process.env.OPENROUTER_API_KEY || symptoms.length === 0) return null;

  const prompt = `You are a professional medical assistant. A patient has described these symptoms: ${symptoms.join(', ')}.
Please respond in strict JSON with exactly these fields:
{
  "summary": "1-2 sentence plain-language summary of likely condition",
  "medicines": ["OTC medicine 1", "OTC medicine 2", "OTC medicine 3"],
  "precautions": ["Precaution 1", "Precaution 2", "Precaution 3"]
}
Only include safe, over-the-counter suggestions. Do not diagnose. Always recommend consulting a doctor.`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://curezy.app',
        'X-Title': 'Travous AI Health Assistant',
      },
      body: JSON.stringify({
        model: 'mistralai/mistral-7b-instruct:free',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      console.error('[OpenRouter] API error:', res.status, await res.text());
      return null;
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    
    // Fallback: extract anything that looks like JSON
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('[OpenRouter] No JSON object found in response:', raw);
      return null;
    }
    return JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.error('[OpenRouter] Failed to parse response:', e);
    return null;
  }
}

// -------------------------------------------------------------------
// Email builder for Appointment Confirmation + Health Advisory
// -------------------------------------------------------------------
function buildBookingEmail(symptoms: string[], advisory: { medicines: string[]; precautions: string[]; summary: string } | null): string {
  let advisorySection = '';

  if (advisory) {
    advisorySection = `
    <div style="margin-top:32px; padding:24px; background:#f8faff; border-left:4px solid #6366f1; border-radius:8px;">
      <h2 style="margin:0 0 8px; font-size:16px; color:#4f46e5;">🩺 Health Advisory Based on Your Symptoms</h2>
      <p style="margin:0 0 16px; color:#374151; font-size:14px;"><strong>Detected Symptoms:</strong> ${symptoms.join(', ')}</p>
      <p style="margin:0 0 16px; color:#374151; font-size:14px;">${advisory.summary}</p>

      <h3 style="font-size:14px; color:#1f2937; margin:0 0 8px;">💊 Suggested OTC Medicines</h3>
      <ul style="margin:0 0 16px; padding-left:20px; color:#374151; font-size:14px;">
        ${advisory.medicines.map(m => `<li style="margin-bottom:4px;">${m}</li>`).join('')}
      </ul>

      <h3 style="font-size:14px; color:#1f2937; margin:0 0 8px;">⚠️ Precautions to Follow</h3>
      <ul style="margin:0; padding-left:20px; color:#374151; font-size:14px;">
        ${advisory.precautions.map(p => `<li style="margin-bottom:4px;">${p}</li>`).join('')}
      </ul>
    </div>

    <p style="margin-top:20px; font-size:12px; color:#9ca3af; font-style:italic;">
      ⚕️ This advisory is for general guidance only. Always consult your doctor before taking any medication.
    </p>`;
  } else if (symptoms && symptoms.length > 0) {
    advisorySection = `
    <div style="margin-top:32px; padding:24px; background:#fff7ed; border-left:4px solid #f59e0b; border-radius:8px;">
      <h2 style="margin:0 0 8px; font-size:16px; color:#b45309;">🩺 Detected Symptoms</h2>
      <p style="margin:0 0 16px; color:#374151; font-size:14px;"><strong>We noted you are experiencing:</strong> ${symptoms.join(', ')}</p>
      <p style="margin:0; color:#6b7280; font-size:13px;">Please share these details directly with the doctor during your consultation.</p>
    </div>`;
  } else {
    advisorySection = `<p style="margin-top:20px; color:#6b7280; font-size:13px;">No specific symptoms were detected in this session. Please share your symptoms with the doctor during your appointment.</p>`;
  }

  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8" /></head>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f3f4f6; margin:0; padding:32px 16px;">
    <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.08);">
      
      <!-- Header -->
      <div style="background:linear-gradient(135deg, #6366f1, #8b5cf6); padding:32px 32px 24px;">
        <h1 style="margin:0; font-size:22px; color:#ffffff; font-weight:700;">Appointment Confirmed ✅</h1>
        <p style="margin:8px 0 0; font-size:14px; color:#c7d2fe;">Travous AI Health Assistant</p>
      </div>

      <!-- Body -->
      <div style="padding:32px;">
        <p style="font-size:15px; color:#1f2937; margin:0 0 12px;">Hi there,</p>
        <p style="font-size:14px; color:#374151; line-height:1.6; margin:0 0 16px;">
          Your doctor appointment has been successfully scheduled. Our clinical team will reach out with the confirmed time slot within the next few hours.
        </p>

        <div style="padding:16px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; margin-bottom:16px;">
          <p style="margin:0; font-size:13px; color:#15803d;">
            📅 <strong>Status:</strong> Confirmed &nbsp;|&nbsp; 🕐 <strong>ETA:</strong> Within 2 hours &nbsp;|&nbsp; 📍 <strong>Mode:</strong> In-Clinic or Teleconsultation
          </p>
        </div>

        ${advisorySection}

        <div style="margin-top:32px; padding-top:24px; border-top:1px solid #e5e7eb;">
          <p style="font-size:13px; color:#6b7280; margin:0;">
            Need help? Reply to this email or speak with your AI assistant again.<br/>
            <strong style="color:#6366f1;">Travous AI</strong> · Indore, Madhya Pradesh
          </p>
        </div>
      </div>
    </div>
  </body>
  </html>`;
}

// -------------------------------------------------------------------
// Main export: processTranscript
// -------------------------------------------------------------------
export async function processTranscript(transcript: string, clientIntent?: string, symptoms: string[] = []) {
  const actionsTaken: string[] = [];

  // 1. Doctor Booking Intent
  if (clientIntent === 'BOOK_DOCTOR' || BOOK_DOCTOR_REGEX.test(transcript)) {
    console.log('[TriggerEngine] Executing: Doctor Booking + Symptom Advisory Email');

    try {
      // Call OpenRouter for symptom analysis (runs in parallel with email compose)
      const advisory = await analyseSymptoms(symptoms);
      if (advisory) {
        console.log('[OpenRouter] Advisory generated:', advisory.summary);
      } else {
        console.log('[OpenRouter] No advisory (no symptoms or key missing).');
      }

      if (process.env.RESEND_API_KEY) {
        const html = buildBookingEmail(symptoms, advisory);
        const { error } = await resend.emails.send({
          from: 'onboarding@resend.dev',
          to: 'hackthon9165@gmail.com',
          subject: '✅ Your Appointment is Confirmed + Health Advisory',
          html,
        });

        if (error) {
          console.error('[Resend API Error]:', error);
        } else {
          console.log('[Resend] Success! Booking + Advisory email sent.');
        }
      }
      actionsTaken.push('booked_appointment');
    } catch (e) {
      console.error('[TriggerEngine] Failed to send booking email:', e);
    }
  }

  // 2. Medicine Reminder Intent
  if (clientIntent === 'MEDICINE_REMINDER' || MEDICINE_REMINDER_REGEX.test(transcript)) {
    console.log('[TriggerEngine] Executing: Medicine Reminder Email');

    try {
      if (process.env.RESEND_API_KEY) {
        const { error } = await resend.emails.send({
          from: 'onboarding@resend.dev',
          to: 'hackthon9165@gmail.com',
          subject: '💊 Medicine Reminder Scheduled',
          html: `
          <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fff;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
            <h2 style="color:#6366f1;margin-top:0;">Medicine Reminder Set ✅</h2>
            <p style="color:#374151;line-height:1.6;">Hi there, your medicine reminder has been successfully configured. We will notify you at the scheduled times to ensure you never miss a dose.</p>
            <p style="color:#6b7280;font-size:13px;margin-top:24px;">— Curezy AI Health Assistant</p>
          </div>`,
        });
        if (error) {
          console.error('[Resend API Error]:', error);
        } else {
          console.log('[Resend] Success! Reminder email sent.');
        }
      }
      actionsTaken.push('set_reminder');
    } catch (e) {
      console.error('[TriggerEngine] Failed to send reminder email:', e);
    }
  }

  return actionsTaken;
}
