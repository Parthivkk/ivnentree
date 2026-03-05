// src/config/allowedUsers.ts
/**
 * List of usernames allowed to see price-related columns.
 * NO ENV USED — ONLY HARDCODED LIST.
 */

const ALLOWED_PRICE_USERS = ['admin', 'Pratik Dhandhukiya','janvi-kaklotar','harikrishna radhe','Kashyap Sojitra'];

/**
 * Returns the list of allowed users (lowercased).
 */
export function getAllowedPriceUsers(): string[] {
    return ALLOWED_PRICE_USERS.map((u) => u.toLowerCase());
}

/**
 * Checks if the given username is allowed to see pricing information.
 */
export function isUserAllowedToSeePrice(username?: string | null): boolean {
    if (!username) return false;

    return getAllowedPriceUsers().includes(username.trim().toLowerCase());
}
