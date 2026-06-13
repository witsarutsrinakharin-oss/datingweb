export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-rose-500 to-pink-600 bg-clip-text text-transparent">
            ConnectNear
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Discover people nearby</p>
        </div>
        <div className="bg-card rounded-2xl shadow-xl border p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
