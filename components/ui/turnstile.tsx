'use client';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import Script from 'next/script';

const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: Record<string, unknown>
  ) => string | undefined;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileHandle {
  reset: () => void;
}

interface TurnstileProps {
  lang: string;
  onToken: (token: string) => void; // '' when there is no valid token
}

const Turnstile = forwardRef<TurnstileHandle, TurnstileProps>(
  function Turnstile({ lang, onToken }, ref) {
    const [scriptReady, setScriptReady] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string>();

    useImperativeHandle(
      ref,
      () => ({
        reset() {
          onToken('');
          if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
        },
      }),
      [onToken]
    );

    useEffect(() => {
      if (!scriptReady || !containerRef.current || !window.turnstile) return;

      if (!SITE_KEY) {
        console.error('NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set');
        return;
      }

      // Follow the site's theme, which can differ from the system's
      const { colorScheme } = getComputedStyle(document.documentElement);
      const clearToken = () => onToken('');

      const widgetId = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        language: lang,
        // 'flexible' is never narrower than 300px, which overflows small phones
        size: containerRef.current.clientWidth < 300 ? 'compact' : 'flexible',
        theme: ['light', 'dark'].includes(colorScheme) ? colorScheme : 'auto',
        callback: onToken,
        'expired-callback': clearToken,
        'timeout-callback': clearToken,
        'error-callback': clearToken,
      });
      widgetIdRef.current = widgetId;

      return () => {
        if (widgetId) window.turnstile?.remove(widgetId);
        widgetIdRef.current = undefined;
      };
    }, [scriptReady, lang, onToken]);

    return (
      <>
        <Script src={SCRIPT_URL} onReady={() => setScriptReady(true)} />
        <div ref={containerRef} className='min-h-[65px]' />
      </>
    );
  }
);

export default Turnstile;
