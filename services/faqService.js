/**
 * Frontend-only FAQ Service (SAMPLE DATA)
 * Ready to swap with real CMS/backend endpoint later.
 */

import { createSuccessResponse } from "./apiClient";
import { FAQ_CATEGORIES, FAQ_ITEMS } from "@/data/faqs";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const faqService = {
  async getFaqs() {
    await delay(180);
    return createSuccessResponse({
      categories: FAQ_CATEGORIES,
      items: FAQ_ITEMS,
    });
  },
};
