'use client';

import { useEffect, useRef } from 'react';
import { useDaily } from '@daily-co/daily-react';

interface TavusUtterance {
  role: 'user' | 'replica';
  content: string;
  conversation_id?: string;
  seq?: number;
}

interface UseTavusTranscriptOptions {
  /** Only fire for user utterances (not AI replica speech) */
  userOnly?: boolean;
  onUtterance: (text: string, role: 'user' | 'replica') => void;
}

/**
 * Taps directly into the Tavus/Daily.co WebRTC data channel to
 * receive real-time utterance events from the live conversation.
 * This replaces the browser SpeechRecognition approach with native
 * Tavus transcript streaming — no ngrok, works on localhost.
 */
export function useTavusTranscript({ onUtterance, userOnly = true }: UseTavusTranscriptOptions) {
  const daily = useDaily();
  const onUtteranceRef = useRef(onUtterance);

  // Keep ref in sync so the event listener always has the latest callback
  useEffect(() => {
    onUtteranceRef.current = onUtterance;
  }, [onUtterance]);

  useEffect(() => {
    if (!daily) return;

    const handleAppMessage = (event: any) => {
      try {
        // Tavus sends utterance events over the Daily.co data channel.
        // The message can come as a raw object or a JSON string.
        const data: TavusUtterance =
          typeof event?.data === 'string' ? JSON.parse(event.data) : event?.data;

        // Guard: we only care about utterance events with content
        if (!data?.content || !data?.role) return;
        if (userOnly && data.role !== 'user') return;

        console.log(`[TavusTranscript] ${data.role}: "${data.content}"`);
        onUtteranceRef.current(data.content, data.role);
      } catch {
        // Non-JSON or unrecognised message — silently ignore
      }
    };

    daily.on('app-message', handleAppMessage);
    return () => {
      daily.off('app-message', handleAppMessage);
    };
  }, [daily, userOnly]);
}
