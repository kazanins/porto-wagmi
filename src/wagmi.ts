// src/wagmi.ts
import { createConfig, http } from 'wagmi'
import { baseSepolia } from 'wagmi/chains'
import { porto } from 'wagmi/connectors'

// Minimal single-chain example; use whatever you deploy to.
export const config = createConfig({
  chains: [baseSepolia],
  connectors: [porto()],
  transports: {
    [baseSepolia.id]: http(),
  },
})

// Optional: register config for stronger TS inference (Wagmi docs)
declare module 'wagmi' {
  interface Register {
    config: typeof config
  }
}