"use client";

// 브라우저 음성 읽어 주기(Web Speech API) 공통 로직. 소리는 저장하거나 서버로 보내지 않습니다.
import { useCallback, useRef, useState } from "react";

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}

/** 한국어 음성 중 기기에 설치된(네트워크 없이도 쓰는) 음성을 먼저 고릅니다. 더 자연스럽고 끊기지 않아요. */
export function pickKoreanVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const ko = voices.filter((v) => v.lang.toLowerCase().startsWith("ko"));
  return ko.find((v) => v.localService) ?? ko[0];
}

/** 읽는 중인 항목(id)을 기억해 같은 단추를 다시 누르면 멈추게(재생 ↔ 정지 토글) 합니다. */
export function useReadAloud(rate = 0.9) {
  const current = useRef<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const stop = useCallback(() => {
    stopSpeaking();
    current.current = null;
    setSpeakingId(null);
  }, []);

  const toggle = useCallback(
    (id: string, text: string) => {
      if (!canSpeak()) return;
      if (current.current === id) {
        stop();
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      u.rate = rate;
      const voice = pickKoreanVoice(window.speechSynthesis.getVoices());
      if (voice) u.voice = voice;
      const clear = () => {
        if (current.current === id) {
          current.current = null;
          setSpeakingId(null);
        }
      };
      u.onend = clear;
      u.onerror = clear;
      current.current = id;
      setSpeakingId(id);
      window.speechSynthesis.speak(u);
    },
    [rate, stop],
  );

  return { speakingId, toggle, stop };
}
