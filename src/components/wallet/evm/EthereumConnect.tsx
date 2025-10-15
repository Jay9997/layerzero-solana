import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi'
import { arbitrumSepolia } from 'wagmi/chains'
import { FilePathDisplay } from '../../FilePathDisplay'

export function EthereumConnect({ networkName, isWrongNetwork }: { networkName: string, isWrongNetwork: boolean }) {
  const { address, isConnected } = useAccount()
  const { connectors, connect, status, error } = useConnect()
  const { disconnect } = useDisconnect()
  const { switchChain } = useSwitchChain()


  if (isConnected) {
    return (
      <div className="space-y-3">
          <FilePathDisplay text="/vite/src/components/wallet/evm/EthereumConnect.tsx" />
          <div className="text-sm">
            <span className="font-medium text-layerzero-gray-400">Network:</span>{' '}
            <span className={`font-medium ${!isWrongNetwork ? 'text-green-400' : 'text-red-400'}`}>
              {networkName}
            </span>
          </div>
          {isWrongNetwork && (
            <div className="p-4 bg-layerzero-gray-800 border border-yellow-400 rounded-none mt-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-400">
                    ⚠️ Wrong Network
                  </p>
                  <p className="text-xs text-layerzero-gray-400 mt-1">
                    Please switch to {networkName} to use EVM features
                  </p>
                </div>
                <button
                  onClick={async () => {
                    // Try wagmi switchChain first
                    try {
                      await switchChain({ chainId: arbitrumSepolia.id })
                      return
                    } catch (error) {
                      console.log('Wagmi switchChain failed, trying manual approach:', error)
                    }
                    
                    // Fallback to manual MetaMask network switching
                    if (window?.ethereum) {
                      try {
                        console.log('Attempting to switch to Arbitrum Sepolia via MetaMask...')
                        await window.ethereum.request({
                          method: 'wallet_switchEthereumChain',
                          params: [{ chainId: '0x66eee' }], // Arbitrum Sepolia chain ID in hex
                        });
                        console.log('Successfully switched to Arbitrum Sepolia via MetaMask')
                      } catch (switchError: any) {
                        console.log('Switch failed, error code:', switchError?.code)
                        if (switchError?.code === 4902) {
                          // Network not added, add it
                          console.log('Adding Arbitrum Sepolia network to MetaMask...')
                          await window.ethereum.request({
                            method: 'wallet_addEthereumChain',
                            params: [{
                              chainId: '0x66eee',
                              chainName: 'Arbitrum Sepolia',
                              nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                              rpcUrls: ['https://sepolia-rollup.arbitrum.io/rpc'],
                              blockExplorerUrls: ['https://sepolia.arbiscan.io/'],
                            }],
                          });
                          console.log('Successfully added and switched to Arbitrum Sepolia')
                        } else {
                          console.error('Failed to switch network:', switchError)
                        }
                      }
                    } else {
                      console.error('No ethereum provider found')
                    }
                  }}
                  className="lz-button text-xs py-2 px-3"
                  type="button"
                >
                  Switch Network
                </button>
              </div>
            </div>
          )}
          <div className="text-sm text-white">
            <span className="font-medium text-layerzero-gray-400">Address:</span> {address}
          </div>
          <button
            onClick={() => disconnect()}
            className="w-full lz-button"
          >
            Disconnect
          </button>
        </div>
    )
  }

  return (
    <div className="space-y-3">
      <FilePathDisplay text="/vite/src/components/wallet/evm/EthereumConnect.tsx" />
      {connectors.map((connector) => (
        <button
          key={connector.uid}
          onClick={() => connect({ connector })}
          type="button"
          disabled={status === 'pending'}
          className="w-full lz-button disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {connector.name}
          {status === 'pending' && ' (connecting...)'}
        </button>
      ))}
      {error && (
        <div className="mt-4 p-3 bg-layerzero-gray-800 border border-red-400 text-red-400 rounded-none">
          {error.message}
        </div>
      )}
    </div>
  )
} 