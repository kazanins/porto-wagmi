'use client'

import { useAccount, useConnect, useDisconnect, useConnectors } from 'wagmi'

export default function Page() {
  const { address } = useAccount()
  const { disconnect } = useDisconnect()
  const { connect } = useConnect()
  const connectors = useConnectors()

  // Porto’s EIP-6963 ID used in docs/examples
  const portoConnector = connectors.find((c) => c.id === 'xyz.ithaca.porto')

  if (address) {
    return (
      <main className="p-6 space-y-3">
        <div>Connected: {address.slice(0, 6)}…{address.slice(-4)}</div>
        <button className="rounded border px-3 py-1" onClick={() => disconnect()}>
          Sign out
        </button>
      </main>
    )
  }

  return (
    <main className="p-6">
      <button
        className="rounded border px-3 py-1"
        onClick={() => connect({ connector: portoConnector! })}
      >
        Sign in
      </button>
    </main>
  )
}