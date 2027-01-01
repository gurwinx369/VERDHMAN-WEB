import { isMockMode, apiClient, createSuccessResponse } from "./apiClient";
import { products, categories, recommendedForUser } from "@/data/products";

const CATEGORY_FALLBACK_IMAGES = {
  shirts: "/images/categories/cat-shirts.jpg",
  trousers: "/images/categories/cat-trousers.jpg",
  skirts: "/images/categories/cat-skirts.jpg",
  blazers: "/images/categories/cat-blazers.jpg",
  sweaters: "/images/categories/cat-sweaters.jpg",
  accessories: "/images/categories/cat-accessories.jpg",
  footwear: "/images/categories/cat-accessories.jpg",
};

/**
 * DTO Mapper: Transforms backend WebsiteProductDto to frontend UI schema
 */
export function mapProductDTO(raw) {
  if (!raw) return null;
  const variants = Array.isArray(raw.variants)
    ? raw.variants.map((v) => ({
        id: String(v.id),
        size: String(v.size ?? ""),
        color: String(v.color || "Default"),
        price: typeof v.price === "number" ? v.price : Number.parseFloat(v.price || 0),
        mrp: typeof v.mrp === "number" ? v.mrp : Number.parseFloat(v.mrp || v.price || 0),
        available: typeof v.available === "number" ? v.available : 0,
      }))
    : [];

  return {
    id: String(raw.id || raw.product_id || raw._id),
    productId: String(raw.id || raw.product_id || raw._id),
    name: raw.name || raw.title || "",
    shortName: raw.shortName || raw.short_name || raw.name || "",
    category: raw.category || "shirts",
    price: typeof raw.price === "number" ? raw.price : Number.parseFloat(raw.price || 0),
    mrp:
      typeof raw.mrp === "number"
        ? raw.mrp
        : Number.parseFloat(raw.mrp || raw.original_price || raw.price || 0),
    image: raw.image || raw.image_url || null,
    schoolName: raw.schoolName || raw.school || "Universal",
    schoolTag: raw.schoolTag || raw.school || "Universal",
    schoolBadges: raw.schoolBadges || raw.school_badges || (raw.school ? [raw.school] : []),
    classRange: raw.classRange || "",
    sizes: Array.isArray(raw.sizes) ? raw.sizes.map(String) : variants.map((v) => v.size),
    colors: Array.isArray(raw.colors) ? raw.colors : [...new Set(variants.map((v) => v.color))],
    variants,
    inStock: typeof raw.inStock === "boolean" ? raw.inStock : true,
    inSet: Boolean(raw.inSet),
    rating: raw.rating != null ? Number(raw.rating) : null,
    reviews: typeof raw.reviews === "number" ? raw.reviews : 0,
    description: raw.description || "",
    features: Array.isArray(raw.features) ? raw.features : [],
    specs: raw.specs || raw.specifications || {},
    fabric: raw.fabric || "",
    care: raw.care || "",
  };
}

export function mapCategoryDTO(raw) {
  if (!raw) return null;
  const slug = String(raw.slug || raw.id);
  const mock = isMockMode();
  return {
    id: slug,
    slug,
    label: String(raw.label || raw.title || slug).toUpperCase(),
    title: raw.label || raw.title || slug,
    sortOrder: raw.sortOrder ?? 0,
    minPrice: raw.minPrice != null ? Number(raw.minPrice) : null,
    productCount: raw.productCount != null ? Number(raw.productCount) : null,
    image:
      raw.image ||
      (mock ? CATEGORY_FALLBACK_IMAGES[slug] || "/images/products/oxford-shirt.jpg" : null),
  };
}

export const productService = {
  async getProducts(params = {}) {
    if (isMockMode()) {
      let result = [...products];
      if (params.category && params.category !== "all") {
        result = result.filter((p) => p.category === params.category);
      }
      if (params.school) {
        const s = String(params.school).toLowerCase();
        result = result.filter((p) =>
          p.schoolBadges?.some((b) => b.toLowerCase().includes(s))
        );
      }
      if (params.query) {
        const q = params.query.toLowerCase().trim();
        result = result.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.schoolBadges?.some((b) => b.toLowerCase().includes(q))
        );
      }
      return createSuccessResponse(result.map(mapProductDTO), result.length);
    }

    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "all") {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const res = await apiClient.get(`products${suffix}`);
    if (res.success && Array.isArray(res.data)) {
      return createSuccessResponse(res.data.map(mapProductDTO), res.totalCount);
    }
    return res;
  },

  async getProductById(id) {
    if (isMockMode()) {
      const found = products.find((p) => String(p.id) === String(id));
      return createSuccessResponse(found ? mapProductDTO(found) : null);
    }
    const res = await apiClient.get(`products/${encodeURIComponent(String(id))}`);
    if (res.success && res.data) {
      return createSuccessResponse(mapProductDTO(res.data));
    }
    return res;
  },

  async getCategories() {
    if (isMockMode()) {
      return createSuccessResponse(categories.map((c) => mapCategoryDTO({ ...c, slug: c.id })));
    }
    const res = await apiClient.get("categories");
    if (res.success && Array.isArray(res.data)) {
      return createSuccessResponse(res.data.map(mapCategoryDTO));
    }
    return res;
  },

  async getRecommendedProducts(limit = 8) {
    if (isMockMode()) {
      return createSuccessResponse(recommendedForUser.map(mapProductDTO));
    }
    const res = await apiClient.get(`products/recommended?limit=${encodeURIComponent(limit)}`);
    if (res.success && Array.isArray(res.data)) {
      return createSuccessResponse(res.data.map(mapProductDTO));
    }
    return res;
  },
};
