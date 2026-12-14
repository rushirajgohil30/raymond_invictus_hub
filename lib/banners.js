import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getDb } from "@/lib/db";

// Banner images live in public/images/banner and are used as /images/banner/<file>.
// (In production, files added after `next build` are served by the rewrite in
// next.config.mjs -> app/media/banners/[file]/route.js, which reads this folder.)
export const BANNER_DIR = path.join(process.cwd(), "public", "images", "banner");
export const BANNER_URL_PREFIX = "/images/banner/";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// The banner shown when no active banner exists (the original hero).
export const DEFAULT_BANNER = {
  id: "default",
  image_url: "/images/hero.webp",
  responsive: {
    xl: "/images/hero.webp",
    lg: "/images/hero.webp",
    md: "/images/hero.webp",
    sm: "/images/hero.webp",
    xs: "/images/hero.webp",
  },
  alt: "Woman on a sea-facing balcony overlooking the Bandra-Worli Sea Link",
  eyebrow: "Coming Soon",
  title: "Sea-facing 3 & 4 BHK residences by Raymond Realty",
  text: "Set against uninterrupted views of the Mahim Sea, Mithi River and Mumbai skyline.",
  button_text: "Discover What\u2019s Coming",
  button_link: "#overview",
};

const LIMITS = { alt: 200, eyebrow: 80, title: 200, text: 400, button_text: 60, button_link: 300 };

const FIELD_LABELS = {
  alt: "Image alt text",
  eyebrow: "Eyebrow",
  title: "Title",
  text: "Description",
  button_text: "Button text",
  button_link: "Button link",
};

// Responsive image slots. "xl" is the main image (`image`, always present and
// the fallback for every other size); the others are optional extra files.
//   xl: 1351px and up      lg: 1024-1350px    md: 600-1023px
//   sm: 412-599px          xs: below 412px
export const VARIANT_KEYS = ["lg", "md", "sm", "xs"];
// XL (`image`), MD, SM and XS are required for new banners. LG is optional
// (it falls back to XL). Older single-image banners (XL only) stay valid until
// a size is added.
export const BREAKPOINTS = { xl: 1351, lg: 1024, md: 600, sm: 412 }; // min-width in px

const url = (file) => (file ? `${BANNER_URL_PREFIX}${file}` : null);

// Every slot gets an image: a missing size falls back to the next larger one.
function buildResponsive(doc) {
  // LG is optional: without it, 1024-1350px screens use the XL image.
  const xl = url(doc.image);
  const lg = url(doc.image_lg) || xl;
  const md = url(doc.image_md) || lg;
  const sm = url(doc.image_sm) || md;
  const xs = url(doc.image_xs) || sm;
  return { xl, lg, md, sm, xs };
}

// All image files that belong to a banner document.
export function bannerFiles(doc) {
  return [doc.image, ...VARIANT_KEYS.map((k) => doc[`image_${k}`])].filter(Boolean);
}

function toBanner(doc) {
  return {
    id: doc.id,
    image: doc.image || null,
    // Main preview / thumbnail (XL).
    image_url: url(doc.image),
    // Only the sizes that were really uploaded (null = not uploaded).
    variants: {
      xl: url(doc.image),
      ...Object.fromEntries(VARIANT_KEYS.map((k) => [k, url(doc[`image_${k}`])])),
    },
    responsive: buildResponsive(doc),
    alt: doc.alt || "",
    eyebrow: doc.eyebrow || "",
    title: doc.title || "",
    text: doc.text || "",
    button_text: doc.button_text || "",
    button_link: doc.button_link || "",
    active: Boolean(doc.active),
    sort_order: doc.sort_order ?? 0,
  };
}

let indexReady;

async function col() {
  const c = (await getDb()).collection("banners");
  if (!indexReady) {
    indexReady = c.createIndex({ id: 1 }, { unique: true }).catch((err) => {
      indexReady = undefined;
      throw err;
    });
  }
  await indexReady;
  return c;
}

// Sequential numeric banner ids via a counters collection.
async function nextBannerId() {
  const counters = (await getDb()).collection("counters");
  const doc = await counters.findOneAndUpdate(
    { _id: "banners" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  return doc.seq;
}

export async function getActiveBanners() {
  const docs = await (await col())
    .find({ active: true }, { projection: { _id: 0 } })
    .sort({ sort_order: 1, id: 1 })
    .toArray();
  return docs.map(toBanner);
}

export async function getAllBanners() {
  const docs = await (await col())
    .find({}, { projection: { _id: 0 } })
    .sort({ sort_order: 1, id: 1 })
    .toArray();
  return docs.map(toBanner);
}

// Raw database document (includes every image_* file name).
export async function getBannerRaw(id) {
  return (await col()).findOne({ id: { $eq: id } }, { projection: { _id: 0 } });
}

export async function getBanner(id) {
  const doc = await (await col()).findOne({ id: { $eq: id } }, { projection: { _id: 0 } });
  return doc ? toBanner(doc) : null;
}

// The first time the Banners admin page is opened, the hero that is already on
// the website is added as a normal (editable) banner. Runs only once, so
// deleting it later does not bring it back.
export async function ensureDefaultBanner() {
  const db = await getDb();
  const claim = await db
    .collection("counters")
    .updateOne({ _id: "banners_seeded" }, { $setOnInsert: { at: new Date() } }, { upsert: true });
  if (!claim.upsertedCount) return;

  const c = await col();
  if ((await c.countDocuments({})) > 0) return;

  const filename = `banner-${Date.now()}-default.webp`;
  try {
    await fs.mkdir(BANNER_DIR, { recursive: true });
    await fs.copyFile(path.join(process.cwd(), "public", "images", "hero.webp"), path.join(BANNER_DIR, filename));
    const { id: _id, image_url: _url, ...fields } = DEFAULT_BANNER;
    await createBanner({ ...fields, active: true }, filename);
  } catch (err) {
    // Let the next visit try again.
    await db.collection("counters").deleteOne({ _id: "banners_seeded" });
    await deleteBannerImage(filename);
    throw err;
  }
}

// ---- Validation ----------------------------------------------------------

// Link must be an in-page anchor, a site path, or http(s)/tel/mailto.
function isSafeLink(link) {
  return /^(#|\/(?!\/)|https?:\/\/|tel:|mailto:)/i.test(link);
}

export function validateBannerFields(input) {
  const values = {};
  const errors = {};

  for (const [key, max] of Object.entries(LIMITS)) {
    const v = String(input[key] ?? "").trim();
    if (v.length > max) errors[key] = `${FIELD_LABELS[key]} must be ${max} characters or fewer`;
    values[key] = v;
  }

  if (values.button_link && !isSafeLink(values.button_link)) {
    errors.button_link = "Use #section, /path, or a full http(s) link";
  }
  if (values.button_text && !values.button_link) {
    errors.button_link = "Add a link for the button, or clear the button text";
  }

  const raw = input.active;
  values.active = raw === true || raw === "true" || raw === "1" || raw === "on";

  return { values, errors };
}

// ---- Image storage -------------------------------------------------------

// Detect type from file signature (do not trust the client MIME / filename).
function detectImageExt(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (
    buf.length > 8 &&
    buf[0] === 0x89 &&
    buf.toString("latin1", 1, 4) === "PNG"
  ) {
    return "png";
  }
  if (buf.length > 12 && buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}

// Returns { filename } or { error }.
export async function saveBannerImage(file) {
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function" || file.size === 0) {
    return { error: "Please choose an image" };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "Image must be 5 MB or smaller" };
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExt(buf);
  if (!ext) return { error: "Only JPG, PNG or WebP images are allowed" };

  await fs.mkdir(BANNER_DIR, { recursive: true });
  const filename = `banner-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(BANNER_DIR, filename), buf);
  return { filename };
}

export async function deleteBannerImage(filename) {
  if (!/^banner-[\w-]+\.(jpg|png|webp)$/.test(filename || "")) return;
  await fs.unlink(path.join(BANNER_DIR, filename)).catch(() => {});
}

const hasFile = (f) => f && typeof f !== "string" && f.size > 0;

// Reads the image fields of the add/edit form and stores any new files.
//   image                -> XL image (screens wider than 1350px), required
//   image_md/sm/xs       -> required (see below)
//   image_lg             -> optional (falls back to XL)
//   remove_image_lg      -> "1" removes the optional LG image
// `existing` is the raw DB document when editing, null when creating.
// Rules: a new banner needs XL, MD, SM and XS. An older banner that only has a
// single (XL) image can be edited as is; as soon as one size is added, MD, SM
// and XS are needed too.
// Returns { set, oldFiles, newFiles, errors }. On errors nothing stays on disk.
export async function processImageUploads(form, existing = null) {
  const set = {};
  const oldFiles = [];
  const newFiles = [];
  const errors = {};

  const keys = ["xl", ...VARIANT_KEYS];
  for (const key of keys) {
    const field = key === "xl" ? "image" : `image_${key}`;
    const file = form.get(field);

    if (hasFile(file)) {
      const saved = await saveBannerImage(file);
      if (saved.error) {
        errors[field] = saved.error;
        continue;
      }
      newFiles.push(saved.filename);
      set[field] = saved.filename;
      if (existing?.[field]) oldFiles.push(existing[field]);
    } else if (key === "lg" && form.get("remove_image_lg") === "1" && existing?.image_lg) {
      set.image_lg = null;
      oldFiles.push(existing.image_lg);
    }
  }

  if (!Object.keys(errors).length) {
    const finalFile = (field) => (field in set ? set[field] : existing?.[field]) || null;
    const variantFields = VARIANT_KEYS.map((k) => `image_${k}`);
    const legacy =
      existing && existing.image && variantFields.every((f) => !existing[f]) && variantFields.every((f) => !set[f]);

    if (!finalFile("image")) {
      errors.image = "Please choose the XL image";
    }
    if (!legacy) {
      for (const field of ["image_md", "image_sm", "image_xs"]) {
        if (!finalFile(field)) {
          errors[field] = existing ? "Required. Please upload this image too" : "Please choose this image";
        }
      }
    }
  }

  if (Object.keys(errors).length) {
    await Promise.all(newFiles.map(deleteBannerImage));
    return { set: {}, oldFiles: [], newFiles: [], errors };
  }
  return { set, oldFiles, newFiles, errors };
}

// ---- Mutations -----------------------------------------------------------

// `images` = { image, image_lg?, image_md?, image_sm?, image_xs? } (file names).
export async function createBanner(values, images) {
  const c = await col();
  const last = await c.find({}, { projection: { sort_order: 1 } }).sort({ sort_order: -1 }).limit(1).toArray();
  const doc = {
    id: await nextBannerId(),
    ...(typeof images === "string" ? { image: images } : images),
    ...values,
    sort_order: (last[0]?.sort_order ?? 0) + 1,
    created_at: new Date(),
    updated_at: new Date(),
  };
  await c.insertOne(doc);
  return toBanner(doc);
}

export async function updateBanner(id, set) {
  const res = await (await col()).findOneAndUpdate(
    { id: { $eq: id } },
    { $set: { ...set, updated_at: new Date() } },
    { returnDocument: "before", projection: { _id: 0 } }
  );
  return res; // previous document or null
}

export async function removeBanner(id) {
  return (await col()).findOneAndDelete({ id: { $eq: id } }, { projection: { _id: 0 } });
}

// Swap position with the neighbour in the given direction ("up" | "down").
export async function moveBanner(id, direction) {
  const all = await getAllBanners();
  const i = all.findIndex((b) => b.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i === -1 || j < 0 || j >= all.length) return false;
  const c = await col();
  // Re-number everything so ties/gaps can never break ordering.
  const order = all.map((b) => b.id);
  [order[i], order[j]] = [order[j], order[i]];
  await c.bulkWrite(
    order.map((bid, idx) => ({
      updateOne: { filter: { id: bid }, update: { $set: { sort_order: idx + 1 } } },
    }))
  );
  return true;
}
