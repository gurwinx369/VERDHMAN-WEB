/**
 * Address & Pincode Service
 * Live mode: backed by /api/v1/user/addresses and /api/v1/serviceable-pincodes.
 */

import {
  isMockMode,
  apiClient,
  createSuccessResponse,
  createErrorResponse,
} from "./apiClient";
import {
  APPROVED_BATHINDA_PINCODES,
  FIXED_DELIVERY_CITY,
  FIXED_DELIVERY_STATE,
  SAMPLE_SAVED_ADDRESSES,
} from "@/data/addresses";

const ADDRESSES_KEY = "vardhman-addresses-v1";
const SELECTED_ADDRESS_KEY = "vardhman-selected-address-v1";
let cachedPincodes = null;

function readStoredAddresses() {
  if (typeof window === "undefined") return SAMPLE_SAVED_ADDRESSES;
  try {
    const raw = localStorage.getItem(ADDRESSES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    return SAMPLE_SAVED_ADDRESSES;
  } catch {
    return SAMPLE_SAVED_ADDRESSES;
  }
}

function writeStoredAddresses(list) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

function toE164Phone(input) {
  const digits = String(input || "").replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return String(input || "").trim();
}

function toLocalPhone(input) {
  const digits = String(input || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function mapAddressDTO(raw) {
  if (!raw) return null;
  const line = String(raw.line || "").trim();
  return {
    id: String(raw.id),
    fullName: raw.name || raw.fullName || "",
    mobile: toLocalPhone(raw.phone || raw.mobile || ""),
    phone: raw.phone || raw.mobile || "",
    line,
    houseNo: raw.houseNo || line,
    streetArea: raw.streetArea || "",
    landmark: raw.landmark || "",
    city: raw.city || FIXED_DELIVERY_CITY,
    state: raw.state || FIXED_DELIVERY_STATE,
    pincode: String(raw.pincode || ""),
    isDefault: Boolean(raw.isDefault),
  };
}

export function isApprovedBathindaPincode(pincode) {
  const clean = String(pincode || "").trim();
  const list = cachedPincodes || APPROVED_BATHINDA_PINCODES;
  return list.includes(clean);
}

export function validateAddressFields(values) {
  const errors = {};
  const fullName = String(values.fullName || "").trim();
  const mobile = toLocalPhone(values.mobile);
  const houseNo = String(values.houseNo || "").trim();
  const streetArea = String(values.streetArea || "").trim();
  const landmark = String(values.landmark || "").trim();
  const pincode = String(values.pincode || "").trim();

  if (fullName.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  }

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    errors.mobile = "Enter a valid 10-digit mobile number starting with 6 to 9.";
  }

  if (!houseNo && !streetArea) {
    errors.houseNo = "Enter your house/flat number and area.";
  }

  if (landmark.length > 80) {
    errors.landmark = "Landmark must be 80 characters or fewer.";
  }

  if (!/^\d{6}$/.test(pincode)) {
    errors.pincode = "Enter a valid 6-digit pincode.";
  }

  return errors;
}

export const addressService = {
  async getServiceablePincodes() {
    if (isMockMode()) {
      cachedPincodes = APPROVED_BATHINDA_PINCODES;
      return createSuccessResponse(
        APPROVED_BATHINDA_PINCODES.map((pincode) => ({
          pincode,
          area: "Bathinda",
          city: FIXED_DELIVERY_CITY,
        }))
      );
    }
    const res = await apiClient.get("serviceable-pincodes");
    if (res.success && Array.isArray(res.data)) {
      cachedPincodes = res.data.map((p) => String(p.pincode));
    }
    return res;
  },

  async getAddresses() {
    if (isMockMode()) {
      return createSuccessResponse(readStoredAddresses());
    }
    const res = await apiClient.get("user/addresses");
    if (res.success && Array.isArray(res.data)) {
      return createSuccessResponse(res.data.map(mapAddressDTO));
    }
    return res;
  },

  async checkPincode(pincode) {
    const clean = String(pincode || "").trim();
    if (isMockMode()) {
      const allowed = APPROVED_BATHINDA_PINCODES.includes(clean);
      return createSuccessResponse({
        pincode: clean,
        allowed,
        message: allowed
          ? "Delivery available in Bathinda."
          : "Sorry, we currently deliver only in Bathinda.",
      });
    }
    const res = await this.getServiceablePincodes();
    const list =
      res.success && Array.isArray(res.data)
        ? res.data.map((p) => String(p.pincode))
        : cachedPincodes || APPROVED_BATHINDA_PINCODES;
    const allowed = list.includes(clean);
    return createSuccessResponse({
      pincode: clean,
      allowed,
      message: allowed
        ? "Delivery available at this pincode."
        : "Sorry, we currently deliver only to Bathinda district pincodes.",
    });
  },

  async saveAddress(input) {
    const fieldErrors = validateAddressFields(input);
    if (Object.keys(fieldErrors).length > 0) {
      return {
        ...createErrorResponse(
          "Please fix the highlighted address fields.",
          400,
          "VALIDATION_ERROR"
        ),
        fieldErrors,
      };
    }

    if (isMockMode()) {
      const normalized = {
        id: input.id || `addr-${Date.now()}`,
        fullName: String(input.fullName).trim(),
        mobile: toLocalPhone(input.mobile),
        houseNo: String(input.houseNo).trim(),
        streetArea: String(input.streetArea).trim(),
        landmark: String(input.landmark || "").trim(),
        city: FIXED_DELIVERY_CITY,
        state: FIXED_DELIVERY_STATE,
        pincode: String(input.pincode).trim(),
        isDefault: Boolean(input.isDefault),
      };
      const existing = readStoredAddresses();
      const index = existing.findIndex((a) => a.id === normalized.id);
      const updated =
        index >= 0
          ? existing.map((a, i) => (i === index ? normalized : a))
          : [normalized, ...existing];
      writeStoredAddresses(updated);
      return createSuccessResponse({ address: normalized, addresses: updated });
    }

    const lineParts = [input.houseNo, input.streetArea, input.landmark]
      .map((s) => String(s || "").trim())
      .filter(Boolean);
    const payload = {
      name: String(input.fullName).trim(),
      phone: toE164Phone(input.mobile),
      line: lineParts.join(", "),
      city: FIXED_DELIVERY_CITY,
      state: FIXED_DELIVERY_STATE,
      pincode: String(input.pincode).trim(),
      isDefault: Boolean(input.isDefault),
    };

    const isUuid =
      typeof input.id === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.id);

    const res = isUuid
      ? await apiClient.put(`user/addresses/${input.id}`, payload)
      : await apiClient.post("user/addresses", payload);

    if (!res.success) {
      if (res.error?.code === "PINCODE_NOT_SERVICEABLE") {
        return {
          ...res,
          fieldErrors: {
            pincode: res.error.message || "Sorry, we currently deliver only in Bathinda district.",
          },
        };
      }
      return res;
    }

    const savedAddress = mapAddressDTO(res.data);
    const listRes = await this.getAddresses();
    const addresses =
      listRes.success && Array.isArray(listRes.data) ? listRes.data : [savedAddress];

    return createSuccessResponse({ address: savedAddress, addresses });
  },

  async deleteAddress(id) {
    if (isMockMode()) {
      const updated = readStoredAddresses().filter((a) => a.id !== id);
      writeStoredAddresses(updated);
      return createSuccessResponse(updated);
    }
    return apiClient.delete(`user/addresses/${encodeURIComponent(String(id))}`);
  },

  getSelectedAddressId() {
    if (typeof window === "undefined") return null;
    try {
      return localStorage.getItem(SELECTED_ADDRESS_KEY) || null;
    } catch {
      return null;
    }
  },

  setSelectedAddress(address) {
    if (typeof window === "undefined" || !address) return;
    try {
      localStorage.setItem(SELECTED_ADDRESS_KEY, address.id);
      localStorage.setItem("vardhman-selected-address-data-v1", JSON.stringify(address));
    } catch {
      // Ignore storage errors
    }
  },

  getSelectedAddressData() {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem("vardhman-selected-address-data-v1");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};
