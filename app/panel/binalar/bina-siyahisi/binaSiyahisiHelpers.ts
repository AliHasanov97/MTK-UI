import { createErrorMessages } from "../../shared/errors";

// Bina siyahısı və onun modalları üçün ortaq xəta mətni.
export const errorMessage = createErrorMessages({
  denied: "Bu əməliyyat üçün icazəniz yoxdur (401/403).",
});
