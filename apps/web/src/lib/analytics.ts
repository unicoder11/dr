type AnalyticsValue = string | number | boolean | null | undefined;

export type AnalyticsParams = Record<string, AnalyticsValue>;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function trackEvent(event: string, params: AnalyticsParams = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

export function trackBeginCheckout(params: {
  item_id: string;
  item_name: string;
  value: number;
  currency?: string;
}) {
  trackEvent("begin_checkout", {
    currency: params.currency ?? "BRL",
    value: params.value,
    item_id: params.item_id,
    item_name: params.item_name,
  });
}

export function trackPurchase(params: {
  transaction_id: string;
  item_id: string;
  item_name: string;
  value: number;
  currency?: string;
}) {
  trackEvent("purchase", {
    currency: params.currency ?? "BRL",
    value: params.value,
    transaction_id: params.transaction_id,
    item_id: params.item_id,
    item_name: params.item_name,
  });
}
