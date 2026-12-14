'use client';
import { useEffect, useRef } from 'react';
import Script from 'next/script';

/** Cloudflare Turnstile. Solo aparece si configuraste NEXT_PUBLIC_TURNSTILE_SITE_KEY. */
export function Captcha({ clave }) {
  const caja = useRef(null);
  const id = useRef(null);
  const pintar = () => {
    if (window.turnstile && caja.current && id.current === null) id.current = window.turnstile.render(caja.current, { sitekey: clave });
  };
  useEffect(() => {
    pintar();
    return () => {
      if (id.current !== null) window.turnstile?.remove(id.current);
      id.current = null;
    };
  });
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={pintar} />
      <div ref={caja} />
    </>
  );
}
