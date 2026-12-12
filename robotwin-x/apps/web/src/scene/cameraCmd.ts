import { create } from "zustand";

export const useCam = create<{ n: number; cmd: string; fire: (cmd: string) => void }>((set) => ({
  n: 0,
  cmd: "iso",
  fire: (cmd) => set((s) => ({ n: s.n + 1, cmd })),
}));
