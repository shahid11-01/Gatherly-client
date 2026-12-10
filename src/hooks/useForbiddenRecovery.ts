import { useCallback } from "react";

import { isForbidden } from "@/src/api/errors";
import { useAuth } from "@/src/context/AuthContext";

// A 403 on an admin endpoint means this account is no longer an admin (role changed on the server).
// Re-reading /auth/user/me updates the role, and RootNavigator then swaps to the user app.
export function useForbiddenRecovery() {
    const { refreshUser } = useAuth();
    return useCallback((error: unknown) => {
        if (isForbidden(error)) refreshUser();
    }, [refreshUser]);
}
