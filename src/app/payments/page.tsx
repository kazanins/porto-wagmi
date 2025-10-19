'use client'

import * as React from 'react'
import {
  useAccount,
  useChainId,
  useConnect,
  useConnectors,
  useDisconnect,
  useSendCalls,
  useWaitForCallsStatus,
} from 'wagmi'
import { parseUnits } from 'viem'
import { exp1Config, expNftConfig } from './abi' // your ABIs + addresses from the Porto example

function explorerTxBase(chainId: number): string | undefined {
  switch (chainId) {
    case 8453: // Base
      return 'https://basescan.org/tx/'
    case 84532: // Base Sepolia
      return 'https://sepolia.basescan.org/tx/'
    case 11155111: // Ethereum Sepolia
      return 'https://sepolia.etherscan.io/tx/'
    default:
      return undefined
  }
}

export default function PaymentsPage() {
  const chainId = useChainId()
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { connect, isPending: isConnecting } = useConnect()
  const connectors = useConnectors()
  const portoConnector =
    connectors.find((c) => c.id === 'xyz.ithaca.porto') ?? connectors[0]

  const { data: sendData, isPending, sendCalls } = useSendCalls()
  const {
    data: callsStatus, // <-- contains status + receipts when available
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    status: statusText,
  } = useWaitForCallsStatus({ id: sendData?.id })

  const [error, setError] = React.useState<string | null>(null)

  // avoid hydration mismatch for connection-dependent UI
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  async function onBuy(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    try {
      // Example token uses 18 decimals; buying for 10 EXP
      const amount = parseUnits('10', 18)

      await sendCalls({
        calls: [
          {
            to: exp1Config.address,
            abi: exp1Config.abi,
            functionName: 'approve',
            args: [expNftConfig.address, amount],
          },
          {
            to: expNftConfig.address,
            abi: expNftConfig.abi,
            functionName: 'mint',
            args: [],
          },
        ],
      })
    } catch (err: any) {
      setError(err?.shortMessage || err?.message || 'Payment failed')
    }
  }

  const txBase = explorerTxBase(chainId)
  const txs: string[] =
    // many EIP-5792 implementations return an array like [{ transactionHash, ... }]
    (callsStatus as any)?.receipts?.map((r: any) => r?.transactionHash).filter(Boolean) ??
    // some return a flat `transactionHash` for the whole bundle
    ((callsStatus as any)?.transactionHash ? [(callsStatus as any).transactionHash] : [])

  return (
    <main className="p-8 max-w-xl mx-auto space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Demo Payment</h1>

        {!mounted ? (
          <div className="h-8 w-36 rounded-lg border animate-pulse" />
        ) : isConnected ? (
          <div className="flex items-center gap-2">
            <span className="text-sm">
              {address?.slice(0, 6)}…{address?.slice(-4)}
            </span>
            <button
              className="rounded-lg border px-3 py-1 text-sm"
              onClick={() => disconnect()}
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            className="rounded-lg border px-3 py-1 text-sm disabled:opacity-50"
            disabled={!portoConnector || isConnecting}
            onClick={() =>
              connect({
                connector: portoConnector!,
                // Optional SIWE if you added /api/siwe:
                // signInWithEthereum: { authUrl: '/api/siwe' },
              })
            }
          >
            {isConnecting ? 'Connecting…' : 'Sign in with Porto'}
          </button>
        )}
      </header>

      <p className="text-sm text-gray-500">
        Approves <b>10 EXP</b> to the NFT contract and then calls <code>mint()</code> using Wagmi’s{' '}
        <code>useSendCalls</code> (EIP-5792). After purchase, you’ll see the on-chain transaction hash(es).
      </p>

      <div className="rounded-2xl border p-6 space-y-4">
        <div className="text-sm">
          <div>
            <span className="font-medium">Token (EXP):</span> {exp1Config.address}
          </div>
          <div>
            <span className="font-medium">NFT:</span> {expNftConfig.address}
          </div>
        </div>

        <form onSubmit={onBuy} className="space-y-3">
          <button
            type="submit"
            disabled={!mounted || !isConnected || isPending || isConfirming}
            className="rounded-xl border px-4 py-2 disabled:opacity-50"
          >
            {isPending
              ? 'Check your wallet…'
              : isConfirming
              ? 'Completing purchase…'
              : 'Buy Now'}
          </button>

          {mounted && !isConnected && (
            <p className="text-xs text-amber-600">
              Please sign in with Porto (top right) before purchasing.
            </p>
          )}
        </form>

        {/* Bundle + tx hashes */}
        {(sendData?.id || statusText || txs.length > 0) && (
          <div className="space-y-2 text-xs text-gray-700">
            {sendData?.id && (
              <div>
                <span className="font-medium">Bundle ID:</span> {sendData.id}
              </div>
            )}
            {statusText && (
              <div>
                <span className="font-medium">Bundle Status:</span> {statusText}
              </div>
            )}
            {txs.length > 0 && (
              <div className="space-y-1">
                <div className="font-medium">Transaction Hashes:</div>
                <ul className="list-disc pl-5 space-y-1">
                  {txs.map((h) => (
                    <li key={h}>
                      {txBase ? (
                        <a
                          href={`${txBase}${h}`}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          {h}
                        </a>
                      ) : (
                        <span>{h}</span>
                      )}
                    </li>
                  ))}
                </ul>
                {!txBase && (
                  <div className="text-[11px] text-gray-500">
                    (No explorer configured for chain {chainId}. Add a case in <code>explorerTxBase()</code>.)
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Final success banner */}
        {isConfirmed && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-green-700">
            ✅ Purchase complete! Your NFT has been minted.
          </div>
        )}

        {error && <div className="text-sm text-red-600">{error}</div>}
      </div>
    </main>
  )
}