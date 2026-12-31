import { isMockMode, apiClient, createSuccessResponse } from "./apiClient";
import { user } from "@/data/user";

/**
 * DTO Mapper: Transforms backend UserProfileDto to frontend UI schema
 */
export function mapUserDTO(raw) {
  if (!raw) return null;
  const schools = Array.isArray(raw.schools) ? raw.schools : [];
  return {
    id: String(raw.id || raw.user_id || ""),
    name: raw.name || "",
    email: raw.email || "",
    phone: raw.phone || "",
    role: raw.role || "customer",
    schoolIds: Array.isArray(raw.schoolIds) ? raw.schoolIds : schools.map((s) => s.id),
    schools,
    linkedSchools: Array.isArray(raw.linkedSchools)
      ? raw.linkedSchools
      : schools.map((s) => s.name || s.shortName).filter(Boolean),
    avatar: raw.avatar || "",
    initial: (raw.name || raw.email || "U").trim().charAt(0).toUpperCase(),
  };
}

export const userService = {
  async getUserProfile() {
    if (isMockMode()) {
      return createSuccessResponse(mapUserDTO(user));
    }
    const res = await apiClient.get("user/profile");
    if (res.success && res.data) {
      return createSuccessResponse(mapUserDTO(res.data));
    }
    return res;
  },

  async updateUserProfile(profileData) {
    if (isMockMode()) {
      return createSuccessResponse(mapUserDTO({ ...user, ...profileData }));
    }
    const payload = {};
    if (profileData.name !== undefined) payload.name = profileData.name;
    if (profileData.email !== undefined) payload.email = profileData.email;
    if (Array.isArray(profileData.schoolIds)) payload.schoolIds = profileData.schoolIds;
    const res = await apiClient.put("user/profile", payload);
    if (res.success && res.data) {
      return createSuccessResponse(mapUserDTO(res.data));
    }
    return res;
  },

  async getCart() {
    return apiClient.get("user/cart");
  },

  async saveCart(items, merge = false) {
    return apiClient.put("user/cart", { items, merge });
  },

  async getWishlist() {
    return apiClient.get("user/wishlist");
  },

  async saveWishlist(productIds) {
    return apiClient.put("user/wishlist", { productIds });
  },
};
