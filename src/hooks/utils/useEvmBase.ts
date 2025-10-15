import { useState, useCallback } from 'react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useChainId, useSwitchChain } from 'wagmi'
import { arbitrumSepolia } from 'wagmi/chains'
import { processEvmError } from '../../utils/oft'

// Hardcoded supported EVM networks (global, app-wide)
const supportedEvmNetworks = [arbitrumSepolia];
const singleSupportedNetwork = supportedEvmNetworks[0];

export function useEvmBase() {
  // Wagmi hooks
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { switchChain } = useSwitchChain()
  const { writeContract, data: hash, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  // Use wagmi's chainId as the primary source since it's more reliable
  let actualChainId: number | null = null;
  
  // Debug logging
  console.log('Network detection - wagmi chainId:', chainId, 'isConnected:', isConnected);
  if (window?.ethereum?.chainId) {
    const windowChainId = parseInt(window.ethereum.chainId, 16);
    console.log('Window ethereum chainId:', window.ethereum.chainId, 'parsed:', windowChainId);
  }
  
  // Use wagmi's chainId when connected, otherwise use window.ethereum.chainId
  if (isConnected && chainId) {
    actualChainId = chainId;
    console.log('Using wagmi chainId:', actualChainId);
  } else if (window?.ethereum?.chainId) {
    try {
      actualChainId = parseInt(window.ethereum.chainId, 16);
      console.log('Using window ethereum chainId:', actualChainId);
    } catch {
      actualChainId = arbitrumSepolia.id;
      console.log('Failed to parse window chainId, using default:', actualChainId);
    }
  } else {
    actualChainId = arbitrumSepolia.id;
    console.log('No chainId available, using default:', actualChainId);
  }

  // Find out if your current chain is one you support
  const isSupported = supportedEvmNetworks.some(net => net.id === actualChainId);
  console.log('Supported networks:', supportedEvmNetworks.map(n => n.id), 'current:', actualChainId, 'isSupported:', isSupported);

  // Flag "wrong network" when connected but not in that list
  const isWrongNetwork = isConnected && !isSupported;
  console.log('isWrongNetwork:', isWrongNetwork, 'isConnected:', isConnected, 'isSupported:', isSupported);

  // go from actualChainId to network
  const network = supportedEvmNetworks.find(n => n.id === actualChainId);
  const networkName = network?.name ?? singleSupportedNetwork.name;

  // Error state
  const [error, setError] = useState<string | null>(null)

  // Network is correct if it's in the supported list
  const isCorrectNetwork = isSupported;

  // Network switching (always to the first supported network)
  const handleSwitchNetwork = useCallback(() => {
    const targetChainId = singleSupportedNetwork.id;
    switchChain({ chainId: targetChainId })
  }, [switchChain])

  // Common error handling
  const handleError = useCallback((error: unknown, fallbackMessage: string) => {
    console.error(fallbackMessage, error)
    const errorMessage = processEvmError ? processEvmError(error) : fallbackMessage
    setError(errorMessage)
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    // Wallet state
    address,
    isConnected,
    
    // Network state
    isCorrectNetwork,
    chainId: actualChainId,
    isSupported,
    isWrongNetwork,
    network,
    networkName,
    supportedEvmNetworks,
    singleSupportedNetwork,
    
    // Transaction state
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    
    // Error state
    error,
    setError,
    clearError,
    
    // Actions
    writeContract,
    handleSwitchNetwork,
    handleError,
  }
} 