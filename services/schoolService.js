import { isMockMode, apiClient, createSuccessResponse } from "./apiClient";
import { schools } from "@/data/schools";
import { mapProductDTO } from "./productService";

function formatDeliveryDays(raw) {
  if (typeof raw === "number" && raw >= 0) {
    return raw === 1 ? "1 Day" : `${raw} Days`;
  }
  return typeof raw === "string" && raw.trim() ? raw.trim() : "2-3 Days";
}

function getInitials(name, shortName) {
  if (shortName && String(shortName).trim()) {
    return String(shortName).trim().slice(0, 4).toUpperCase();
  }
  return String(name || "SC")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

/**
 * DTO Mapper: Transforms backend SchoolDto to frontend UI schema
 */
export function mapSchoolDTO(raw) {
  if (!raw) return null;
  const classLevels = Array.isArray(raw.classLevels)
    ? raw.classLevels
    : Array.isArray(raw.class_levels)
      ? raw.class_levels
      : ["N", "LKG", "UKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

  return {
    id: String(raw.id || raw.school_id || raw.slug),
    name: raw.name || "",
    shortName: raw.shortName || "",
    slug: raw.slug || raw.id,
    location: raw.location || raw.city || "",
    board: raw.board || "CBSE",
    boardLabel: raw.boardLabel || raw.board || "CBSE",
    type: raw.type || "public",
    logoUrl: raw.logoUrl || null,
    monogram: getInitials(raw.name, raw.shortName),
    classLevels,
    classes:
      raw.classes ||
      (classLevels.length > 1
        ? `Class ${classLevels[0]} to ${classLevels[classLevels.length - 1]}`
        : classLevels.join(", ")),
    uniformColors: Array.isArray(raw.uniformColors) ? raw.uniformColors : [],
    uniformColorNames: Array.isArray(raw.uniformColorNames) ? raw.uniformColorNames : [],
    deliveryDays: formatDeliveryDays(raw.deliveryDays ?? raw.delivery_days),
    address: raw.address || "",
    productCount: typeof raw.productCount === "number" ? raw.productCount : 0,
    uniforms: Array.isArray(raw.uniforms) ? raw.uniforms.map(mapProductDTO) : undefined,
  };
}

export const schoolService = {
  async getSchools(params = {}) {
    if (isMockMode()) {
      let result = [...schools];
      if (params.type && params.type !== "all") {
        result = result.filter((s) => s.type === params.type);
      }
      if (params.query) {
        const q = params.query.toLowerCase().trim();
        result = result.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.location.toLowerCase().includes(q) ||
            s.board.toLowerCase().includes(q)
        );
      }
      return createSuccessResponse(result.map(mapSchoolDTO), result.length);
    }

    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "all") {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const res = await apiClient.get(`schools${suffix}`);
    if (res.success && Array.isArray(res.data)) {
      return createSuccessResponse(res.data.map(mapSchoolDTO), res.totalCount);
    }
    return res;
  },

  async getSchoolBySlug(slug) {
    if (isMockMode()) {
      const found = schools.find((s) => s.slug === slug);
      return createSuccessResponse(found ? mapSchoolDTO(found) : null);
    }
    const res = await apiClient.get(`schools/${encodeURIComponent(String(slug))}`);
    if (res.success && res.data) {
      return createSuccessResponse(mapSchoolDTO(res.data));
    }
    return res;
  },
};
