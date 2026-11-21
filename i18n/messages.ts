import az from "../messages/az.json";
import ru from "../messages/ru.json";
import kk from "../messages/kk.json";
import en from "../messages/en.json";
import type { Locale } from "./routing";

/**
 * `az` mənbə lüğətdir. Aşağıdakı təyinat `ru` faylında çatışmayan açar varsa
 * TypeScript xətası verir — yəni boş tərcümə səssizcə istifadəyə düşmür.
 */
export type AppMessages = typeof az;

export const dictionaries: Record<Locale, AppMessages> = { az, ru, kk, en };
