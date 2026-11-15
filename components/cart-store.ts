'use client';
import { useSyncExternalStore } from 'react';
export type CartItem = { variant: string; quantity: number };
let value: CartItem[] = [];
let loaded = false;
const empty: CartItem[] = [];
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const x = JSON.parse(localStorage.getItem('harvest-cart') || '[]');
    if (Array.isArray(x))
      value = x.filter(
        (i: CartItem) =>
          typeof i.variant === 'string' &&
          Number.isInteger(i.quantity) &&
          i.quantity > 0 &&
          i.quantity <= 50,
      );
  } catch {
    value = [];
  }
}
function subscribe(fn: () => void) {
  load();
  listeners.add(fn);
  fn();
  return () => {
    listeners.delete(fn);
  };
}
function snapshot() {
  load();
  return value;
}
export function setCart(items: CartItem[]) {
  value = items;
  try {
    localStorage.setItem('harvest-cart', JSON.stringify(items));
  } catch {}
  listeners.forEach((f) => f());
}
export function addItem(variant: string, quantity = 1) {
  load();
  const existing = value.find((i) => i.variant === variant);
  setCart(
    existing
      ? value.map((i) =>
          i.variant === variant ? { ...i, quantity: Math.min(50, i.quantity + quantity) } : i,
        )
      : [...value, { variant, quantity }],
  );
}
export function useCart() {
  return useSyncExternalStore(subscribe, snapshot, () => empty);
}
