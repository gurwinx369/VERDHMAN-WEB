import { isMockMode, apiClient, createSuccessResponse } from "./apiClient";
import { heroSlides } from "@/data/heroSlides";
import { bundleOffer } from "@/data/products";

export const contentService = {
  async getBanners() {
    if (isMockMode()) {
      return createSuccessResponse(heroSlides);
    }
    return apiClient.get("banners");
  },

  async getBundles() {
    if (isMockMode()) {
      return createSuccessResponse([bundleOffer]);
    }
    return apiClient.get("bundles");
  },

  async getSettings() {
    if (isMockMode()) {
      return createSuccessResponse({
        deliveryFee: 50,
        freeDeliveryAbove: 999,
        exchangeDays: 7,
      });
    }
    return apiClient.get("settings");
  },
};
