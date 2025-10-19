'use client'

import * as React from 'react'
import { parseEther } from 'viem'
import { useSendCalls, useWaitForCallsStatus } from 'wagmi'
import { expConfig, nftConfig } from './abi'

export function BuyNow() {
  // sendCalls submits an EIP-5792 bundle to Porto
  const { data, isPending, sendCalls } = useSendCalls()

  // optional: wait for confirmation & show progress
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForCallsStatus({
    id: data?.id,
  })

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await sendCalls({
      calls: [
        // 1) hold/allowance for 10 EXP to the NFT contract
        {
          abi: expConfig.abi,
          functionName: 'approve',
          args: [nftConfig.address, parseEther('10')],
          to: expConfig.address,
        },
        // 2) perform the purchase (debits 10 EXP during mint)
        {
          abi: nftConfig.abi,
          functionName: 'mint',
          args: [],
          to: nftConfig.address,
        },
      ],
    })
  }

  if (isConfirmed) {
    return (
      <div className="p-6 space-y-3">
        <img alt="Running Sneaker" src="/sneaker.png" />
        <div>Purchase complete!</div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="p-6">
      <button
        type="submit"
        disabled={isPending || isConfirming}
        className="rounded border px-3 py-1"
      >
        {isPending ? 'Check prompt' : isConfirming ? 'Completing purchase' : 'Buy Now'}
      </button>
    </form>
  )
}