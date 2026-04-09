import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const apiKey = process.env.TAVUS_API_KEY;
    const personaId = process.env.PERSONA_ID;

    if (!apiKey || !personaId) {
      return NextResponse.json({ error: 'Missing Tavus credentials' }, { status: 500 });
    }

    const response = await fetch('https://tavusapi.com/v2/conversations', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        persona_id: personaId,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Tavus API Error:', errorText);
      return NextResponse.json({ error: 'Failed to create Tavus conversation' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json({ conversation_url: data.conversation_url });
  } catch (error) {
    console.error('Session Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
