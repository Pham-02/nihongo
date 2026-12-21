import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Site prefix for GitHub Pages (/<repo>); empty in local dev. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
