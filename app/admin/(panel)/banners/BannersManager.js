"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // keep in sync with lib/banners.js

const TEXT_FIELDS = [
  { name: "eyebrow", label: "Eyebrow text", placeholder: "Coming Soon" },
  { name: "title", label: "Title", placeholder: "Sea-facing 3 & 4 BHK residences" },
  { name: "text", label: "Description", multiline: true },
  { name: "button_text", label: "Button text", placeholder: "Discover What's Coming" },
  { name: "button_link", label: "Button link", placeholder: "#overview" },
  { name: "alt", label: "Image alt text (for SEO / accessibility)" },
];

// Image slots. XL, MD, SM and XS are required; LG is optional (it uses the XL image when empty).
const IMAGE_SLOTS = [
  { key: "xl", field: "image", label: "Banner image XL", range: "screens wider than 1350px", hint: "1920 x 1080", required: true },
  { key: "lg", field: "image_lg", label: "Banner image LG", range: "1024px to 1350px", hint: "1350 x 900", required: false },
  { key: "md", field: "image_md", label: "Banner image MD", range: "600px to 1023px", hint: "1024 x 800", required: true },
  { key: "sm", field: "image_sm", label: "Banner image SM", range: "412px to 599px", hint: "600 x 900", required: true },
  { key: "xs", field: "image_xs", label: "Banner image XS", range: "below 412px", hint: "412 x 800", required: true },
];

function ImageField({ id, slot, legacy, current, file, removed, error, onFile, onRemoved }) {
  // Older single-image banners: only XL is needed until a size is added.
  const mustHave = slot.required && !(legacy && slot.key !== "xl");
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview || (removed ? null : current);
  const shownError = localError || error;

  // Shared by the file chooser and drag & drop. Returns true when accepted.
  function accept(f) {
    if (!f) return false;
    if (!ACCEPTED_TYPES.includes(f.type)) {
      setLocalError("Only JPG, PNG or WebP images are allowed");
      return false;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      setLocalError("Image must be 4 MB or smaller");
      return false;
    }
    setLocalError("");
    onFile(f);
    onRemoved(false);
    return true;
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer?.files?.[0];
    if (!f) return;
    if (accept(f) && inputRef.current) {
      // Keep the native input in sync so it shows the dropped file name.
      const dt = new DataTransfer();
      dt.items.add(f);
      inputRef.current.files = dt.files;
    }
  }

  return (
    <div className={`admin-image-card${mustHave ? " admin-image-card--main" : ""}${shownError ? " has-error" : ""}`}>
      <div className="admin-image-card__head">
        <div>
          <strong className="admin-image-card__size">{slot.key.toUpperCase()}</strong>
          <span className="admin-image-card__range">{slot.range}</span>
        </div>
        <span className={`admin-pill${mustHave ? " admin-pill--req" : ""}`}>
          {mustHave ? "Required" : "Optional"}
        </span>
      </div>

      <div
        className={`admin-image-card__preview admin-dropzone${dragging ? " is-dragging" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={`${slot.label}: click to choose a file or drop an image here`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
        }}
        onDrop={handleDrop}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt={`${slot.label} preview`} />
        ) : (
          <span>
            {slot.required ? (legacy && slot.key !== "xl" ? "Uses the XL image" : "No image") : removed ? "Will be removed" : "Uses the XL image"}
          </span>
        )}
        <span className="admin-dropzone__hint">{dragging ? "Drop to upload" : "Drag & drop or click"}</span>
      </div>

      <label className="admin-image-card__label" htmlFor={id}>
        {slot.label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0] || null;
          if (!f) {
            setLocalError("");
            onFile(null);
          } else if (!accept(f)) {
            e.target.value = "";
          }
        }}
      />
      <span className="admin-field__help">
        Recommended {slot.hint}
        {slot.required && current ? ". Leave empty to keep current." : ""}
      </span>
      {shownError ? <span className="admin-field__error">{shownError}</span> : null}

      {!slot.required && current && !file ? (
        <label className="admin-check admin-check--remove">
          <input type="checkbox" checked={removed} onChange={(e) => onRemoved(e.target.checked)} />
          Remove image
        </label>
      ) : null}
    </div>
  );
}

function BannerForm({ banner, defaults, baseImage, onDone, onCancel, onToast }) {
  const isEdit = Boolean(banner);
  // `defaults` (add form while the built-in banner is showing) pre-fills the
  // text so the new banner starts from what the website shows now.
  // `baseImage` is the built-in image: when editing the default banner it is the
  // XL image unless a new one is chosen, and the other sizes are optional.
  const start = banner ?? defaults;
  const [values, setValues] = useState({
    eyebrow: start?.eyebrow ?? "",
    title: start?.title ?? "",
    text: start?.text ?? "",
    button_text: start?.button_text ?? "",
    button_link: start?.button_link ?? "",
    alt: start?.alt ?? "",
    active: banner?.active ?? true,
  });
  const [files, setFiles] = useState({}); // field name -> File
  const [removed, setRemoved] = useState({}); // field name -> true
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  function set(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  }

  // Images already uploaded in this form: field -> { file, filename }.
  // A retry after an error does not upload the same file again.
  const uploadedRef = useRef({});

  // Uploads one image (own request, so each stays under the host's body limit).
  async function uploadOne(file) {
    const fd = new FormData();
    fd.set("file", file);
    const res = await fetch("/api/admin/banners/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data.error ||
          (res.status === 413 ? "Image is too large. Use an image of 4 MB or less" : `Upload failed (error ${res.status})`)
      );
    }
    return data.filename;
  }

  // Removes uploaded images that did not end up on a banner.
  function discardUploads(keep = []) {
    const names = Object.values(uploadedRef.current)
      .map((u) => u.filename)
      .filter((n) => !keep.includes(n));
    uploadedRef.current = {};
    if (!names.length) return;
    fetch("/api/admin/banners/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files: names }),
    }).catch(() => {});
  }

  async function submit(e) {
    e.preventDefault();
    if (!isEdit) {
      const missing = {};
      const anyVariant = ["image_lg", "image_md", "image_sm", "image_xs"].some((f) => files[f]);
      for (const slot of IMAGE_SLOTS) {
        if (!slot.required || files[slot.field]) continue;
        if (baseImage && (slot.key === "xl" || !anyVariant)) continue; // built-in image is enough
        missing[slot.field] = "Please choose this image";
      }
      if (Object.keys(missing).length) {
        setErrors(missing);
        onToast(
          baseImage ? "Please add the MD, SM and XS images as well" : "Please add the XL, MD, SM and XS images",
          false
        );
        return;
      }
    }
    setBusy(true);
    setErrors({});
    try {
      // 1. Upload the new / changed images one by one.
      const images = {};
      for (const slot of IMAGE_SLOTS) {
        const file = files[slot.field];
        if (!file) continue;
        let uploaded = uploadedRef.current[slot.field];
        if (!uploaded || uploaded.file !== file) {
          setStatus(`Uploading ${slot.key.toUpperCase()} image...`);
          try {
            uploaded = { file, filename: await uploadOne(file) };
          } catch (err) {
            setErrors({ [slot.field]: err.message });
            onToast(`${slot.key.toUpperCase()} image: ${err.message}`, false);
            return;
          }
          uploadedRef.current[slot.field] = uploaded;
        }
        images[slot.field] = uploaded.filename;
      }

      if (baseImage && !images.image) images.image = baseImage;

      // 2. Save the banner (small JSON request).
      setStatus("Saving...");
      const res = await fetch(isEdit ? `/api/admin/banners/${banner.id}` : "/api/admin/banners", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          images,
          remove_image_lg: Boolean(removed.image_lg) && !files.image_lg,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.errors || {});
        onToast(data.error || `Could not save the banner (error ${res.status})`, false);
        return;
      }
      discardUploads(Object.values(images)); // drops images replaced before saving
      onToast(isEdit ? "Banner updated" : "Banner added", true);
      onDone();
    } catch {
      onToast("Network error. Please try again.", false);
    } finally {
      setBusy(false);
      setStatus("");
    }
  }

  function cancel() {
    discardUploads();
    onCancel?.();
  }

  const idSuffix = banner?.id ?? "new";
  // Older banner with one image only (no LG/MD/SM/XS yet).
  const legacy =
    Boolean(baseImage) || (Boolean(banner) && ["lg", "md", "sm", "xs"].every((k) => !banner.variants?.[k]));

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      <section className="admin-section" aria-labelledby={`banner-images-${banner?.id ?? "new"}`}>
        <h3 className="admin-section__title" id={`banner-images-${banner?.id ?? "new"}`}>
          Banner images
        </h3>
        <p className="admin-field__help admin-image-intro">
          {legacy
            ? "This banner has a single image that is used on every screen size. To load a smaller image on smaller screens (better SEO / PageSpeed), upload MD, SM and XS (LG is optional). "
            : "Upload one image per screen size for faster loading (SEO / PageSpeed). XL, MD, SM and XS are required. LG is optional; without it 1024-1350px screens use the XL image. "}
          JPG, PNG or WebP, up to 4 MB each.
        </p>
      <div className="admin-image-grid">
        {IMAGE_SLOTS.map((slot) => (
          <ImageField
            key={slot.key}
            id={`banner-${slot.field}-${idSuffix}`}
            slot={slot}
            legacy={legacy}
            current={banner?.variants?.[slot.key] ?? (slot.key === "xl" ? baseImage : null)}
            file={files[slot.field] || null}
            removed={Boolean(removed[slot.field])}
            error={errors[slot.field]}
            onFile={(f) => {
              setFiles((x) => ({ ...x, [slot.field]: f }));
              setErrors((x) => ({ ...x, [slot.field]: undefined }));
            }}
            onRemoved={(v) => setRemoved((x) => ({ ...x, [slot.field]: v }))}
          />
        ))}
      </div>
      </section>

      <section className="admin-section">
        <h3 className="admin-section__title">Banner content</h3>
      <div className="admin-settings-grid admin-banner-grid">
        {TEXT_FIELDS.map((f) => (
          <div className={`admin-field${f.multiline ? " admin-field--wide" : ""}`} key={f.name}>
            <label htmlFor={`banner-${f.name}-${banner?.id ?? "new"}`}>{f.label}</label>
            {f.multiline ? (
              <textarea
                id={`banner-${f.name}-${banner?.id ?? "new"}`}
                rows={3}
                value={values[f.name]}
                onChange={(e) => set(f.name, e.target.value)}
              />
            ) : (
              <input
                id={`banner-${f.name}-${banner?.id ?? "new"}`}
                type="text"
                placeholder={f.placeholder}
                value={values[f.name]}
                onChange={(e) => set(f.name, e.target.value)}
              />
            )}
            {errors[f.name] ? <span className="admin-field__error">{errors[f.name]}</span> : null}
          </div>
        ))}
      </div>

      </section>

      <label className="admin-check">
        <input
          type="checkbox"
          checked={values.active}
          onChange={(e) => set("active", e.target.checked)}
        />
        Active (show on website)
      </label>

      <div className="admin-banner-actions">
        <button className="admin-btn" type="submit" disabled={busy}>
          {busy ? status || "Saving..." : isEdit ? "Save changes" : "Add banner"}
        </button>
        {onCancel ? (
          <button className="admin-btn admin-btn--ghost" type="button" onClick={cancel} disabled={busy}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

// Shown when no banner is active: this is what the website displays.
function DefaultBannerCard({ banner, editing, onEdit, onCancelEdit, onSaved, onToast }) {
  if (editing) {
    return (
      <div className="admin-card admin-banner-card">
        <h2>Edit default banner</h2>
        <p className="admin-field__help">
          Saving turns the default banner into your own banner. You can change the text and add images for every
          screen size.
        </p>
        <BannerForm
          defaults={banner}
          baseImage={banner.image_url}
          onToast={onToast}
          onCancel={onCancelEdit}
          onDone={onSaved}
        />
      </div>
    );
  }

  return (
    <div className="admin-card admin-banner-card">
      <div className="admin-banner-row admin-banner-row--default admin-banner-row--with-actions">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="admin-banner-thumb" src={banner.image_url} alt={banner.alt || "Default banner"} />
        <div className="admin-banner-info">
          <span className="admin-badge admin-badge--on">Default &middot; shown on website</span>
          <h3>{banner.title}</h3>
          {banner.eyebrow ? <p className="admin-field__help">{banner.eyebrow}</p> : null}
          {banner.text ? <p>{banner.text}</p> : null}
          <p className="admin-field__help">Images: one image used on every screen size</p>
          {banner.button_text ? (
            <p className="admin-field__help">
              Button: {banner.button_text} &rarr; {banner.button_link}
            </p>
          ) : null}
          <p className="admin-field__help">
            This built-in banner is displayed because no banner is active. Edit it, or add and activate your own
            banner below and it replaces this one.
          </p>
        </div>
        <div className="admin-banner-buttons">
          <button className="admin-btn admin-btn--ghost" type="button" onClick={onEdit}>
            Edit
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BannersManager({ initialBanners, defaultBanner }) {
  const router = useRouter();
  const [toast, setToast] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [editingDefault, setEditingDefault] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const banners = initialBanners;
  const activeCount = banners.filter((b) => b.active).length;

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  function showToast(message, ok) {
    setToast({ message, ok });
  }

  async function call(id, init, okMessage) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/banners/${id}`, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Something went wrong", false);
        return false;
      }
      if (okMessage) showToast(okMessage, true);
      router.refresh();
      return true;
    } catch {
      showToast("Network error. Please try again.", false);
      return false;
    } finally {
      setBusyId(null);
    }
  }

  const patch = (id, body, msg) =>
    call(id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, msg);

  function remove(banner) {
    if (!window.confirm("Delete this banner permanently? This also removes its image.")) return;
    call(banner.id, { method: "DELETE" }, "Banner deleted");
  }

  return (
    <>
      {toast ? (
        <div className={`admin-toast${toast.ok ? " admin-toast--ok" : ""}`} role="status">
          {toast.message}
        </div>
      ) : null}

      <div className="admin-card admin-banner-note">
        <p>
          {activeCount === 0
            ? "No active banner. The default banner is shown on the website."
            : activeCount === 1
              ? "1 active banner is shown on the website."
              : `${activeCount} active banners are shown on the website as a slider.`}
        </p>
        {!adding && banners.length > 0 ? (
          <button className="admin-btn" type="button" onClick={() => { setAdding(true); setEditingId(null); }}>
            + Add banner
          </button>
        ) : null}
      </div>

      {activeCount === 0 && defaultBanner ? (
        <DefaultBannerCard
          banner={defaultBanner}
          editing={editingDefault}
          onEdit={() => {
            setEditingDefault(true);
            setAdding(false);
            setEditingId(null);
          }}
          onCancelEdit={() => setEditingDefault(false)}
          onToast={showToast}
          onSaved={() => {
            setEditingDefault(false);
            router.refresh();
          }}
        />
      ) : null}

      {banners.map((banner, index) => (
        <div className="admin-card admin-banner-card" key={banner.id}>
          {editingId === banner.id ? (
            <>
              <h2>Edit banner</h2>
              <BannerForm
                banner={banner}
                onToast={showToast}
                onCancel={() => setEditingId(null)}
                onDone={() => {
                  setEditingId(null);
                  router.refresh();
                }}
              />
            </>
          ) : (
            <div className="admin-banner-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="admin-banner-thumb" src={banner.image_url} alt={banner.alt || "Banner"} />
              <div className="admin-banner-info">
                <span className={`admin-badge${banner.active ? " admin-badge--on" : ""}`}>
                  {banner.active ? "Active" : "Inactive"}
                </span>
                <h3>{banner.title || "(no title)"}</h3>
                {banner.eyebrow ? <p className="admin-field__help">{banner.eyebrow}</p> : null}
                {banner.text ? <p>{banner.text}</p> : null}
                <p className="admin-field__help">
                  Images:{" "}
                  {["xl", "lg", "md", "sm", "xs"]
                    .filter((k) => banner.variants?.[k])
                    .map((k) => k.toUpperCase())
                    .join(", ")}
                </p>
                {banner.button_text ? (
                  <p className="admin-field__help">
                    Button: {banner.button_text} &rarr; {banner.button_link}
                  </p>
                ) : null}
              </div>
              <div className="admin-banner-buttons">
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  disabled={busyId === banner.id}
                  onClick={() => patch(banner.id, { active: !banner.active }, banner.active ? "Banner deactivated" : "Banner activated")}
                >
                  {banner.active ? "Deactivate" : "Activate"}
                </button>
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  disabled={busyId === banner.id}
                  onClick={() => { setEditingId(banner.id); setAdding(false); }}
                >
                  Edit
                </button>
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  aria-label="Move up"
                  disabled={busyId === banner.id || index === 0}
                  onClick={() => patch(banner.id, { move: "up" })}
                >
                  &uarr;
                </button>
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  aria-label="Move down"
                  disabled={busyId === banner.id || index === banners.length - 1}
                  onClick={() => patch(banner.id, { move: "down" })}
                >
                  &darr;
                </button>
                <button
                  className="admin-btn admin-btn--danger"
                  type="button"
                  disabled={busyId === banner.id}
                  onClick={() => remove(banner)}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      ))}

      {(adding || banners.length === 0) && !editingDefault ? (
        <div className="admin-card admin-banner-card">
          <h2>Add banner</h2>
          <BannerForm
            defaults={activeCount === 0 ? defaultBanner : undefined}
            onToast={showToast}
            onCancel={banners.length ? () => setAdding(false) : undefined}
            onDone={() => {
              setAdding(false);
              router.refresh();
            }}
          />
        </div>
      ) : null}
    </>
  );
}
