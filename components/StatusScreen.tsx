interface StatusScreenProps {
  message: string
}

export function StatusScreen({ message }: StatusScreenProps) {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-950">
      <p className="text-center text-gray-400">{message}</p>
    </div>
  )
}
