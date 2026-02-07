import { useEffect } from "react";
import { useRoute } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export default function RoomPage() {
  const [, params] = useRoute("/room/:code");
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        window.location.href = "/api/login";
      } else if (params?.code) {
        window.location.href = `/?room=${params.code}`;
      }
    }
  }, [isAuthenticated, isLoading, params]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-muted-foreground text-sm">Joining room...</p>
    </div>
  );
}
