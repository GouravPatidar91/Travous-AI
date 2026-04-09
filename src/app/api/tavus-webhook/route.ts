import { NextResponse } from 'next/server';
import { processTranscript } from '@/utils/TriggerEngine';
import { supabaseServer } from '@/lib/supabaseClient';

// POST webhook handler for Tavus
export async function POST(req: Request) {
  try {
    const payload = await req.json();

    // Tavus sends conversation events. We are interested in standard STT messages.
    // E.g., { type: 'transcript', text: 'I need to book a doctor please' }
    
    // For the hackathon demo, we handle two specific fields dependent on Tavus' exact payload. 
    // Usually, the text is inside `message.text` or `payload.text`
    const transcriptText = payload?.text || payload?.message?.text || payload?.transcript;
    
    if (transcriptText) {
       console.log(`[Webhook] Received Transcript: "${transcriptText}" | Intent: ${payload.intent || 'NONE'}`);
       
       // Log to Supabase securely
       const { error: dbError } = await supabaseServer
         .from('transcripts')
         .insert([{ 
           text: transcriptText, 
           source: 'user', // We proxy user voice via browser
           session_id: 'hackathon_session_1' // Normally provided by the CVI context
         }]);

       if (dbError) {
         console.error('[Supabase Error] Failed to insert log:', dbError.message);
       }

       // Process triggers - pass symptoms for OpenRouter analysis
       const actions = await processTranscript(transcriptText, payload.intent, payload.symptoms || []);
       
       return NextResponse.json({ success: true, processed: true, actions });
    }

    return NextResponse.json({ success: true, processed: false, reason: 'No transcript text found in payload' });
  } catch (error) {
    console.error('[Webhook] Error processing Tavus payload:', error);
    return NextResponse.json({ error: 'Failed to process webhook' }, { status: 500 });
  }
}
