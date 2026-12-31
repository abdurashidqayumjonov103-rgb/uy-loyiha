// Telefon yoki planshet: videokartasi kuchsiz, qizib ketmasligi kerak. Hamma yengillashtirish shu belgiga qaraydi.
export const PHONE = typeof window !== 'undefined'
  && (window.matchMedia?.('(pointer: coarse)').matches ?? false)
  && Math.min(window.screen?.width ?? 9999, window.screen?.height ?? 9999) < 1100;
