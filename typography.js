export const typographyPages = {
  global: "Seluruh website",
  home: "Beranda",
  teams: "Tim",
  blog: "Blog dan detail artikel",
  admin: "Login dan panel admin",
};

export const fontChoices = {
  manrope: { label: "Manrope", stack: '"Manrope", system-ui, sans-serif' },
  system: { label: "System Sans", stack: "system-ui, sans-serif" },
  serif: { label: "Georgia", stack: 'Georgia, "Times New Roman", serif' },
  mono: { label: "DM Mono", stack: '"DM Mono", ui-monospace, monospace' },
};

export const typographyFields = {
  bodyFont: { label: "Font isi dan tombol", defaultValue: "manrope", variable: "--sans" },
  headingFont: { label: "Font judul", defaultValue: "manrope", variable: "--heading-family" },
  labelFont: { label: "Font label dan metadata", defaultValue: "mono", variable: "--mono" },
  bodyScale: { label: "Ukuran isi dan tombol", defaultValue: "100", variable: "--body-scale" },
  headingScale: { label: "Ukuran judul", defaultValue: "100", variable: "--heading-scale" },
  labelScale: { label: "Ukuran label dan metadata", defaultValue: "100", variable: "--label-scale" },
};

export const sizeChoices = ["90", "100", "108", "115"];

export function typographyOptions(field) {
  return field.endsWith("Font")
    ? Object.entries(fontChoices).map(([value, { label }]) => [value, label])
    : sizeChoices.map((value) => [value, `${value}%`]);
}

export function validTypographyValue(field, value) {
  if (!Object.hasOwn(typographyFields, field) || typeof value !== "string") return false;
  return field.endsWith("Font") ? Object.hasOwn(fontChoices, value) : sizeChoices.includes(value);
}

export function applyTypography(element, config, page) {
  for (const [field, { variable, defaultValue }] of Object.entries(typographyFields)) {
    const local = config?.[page]?.[field];
    const global = config?.global?.[field];
    const value = validTypographyValue(field, local) ? local
      : validTypographyValue(field, global) ? global : defaultValue;
    element.style.setProperty(variable, field.endsWith("Font") ? fontChoices[value].stack : Number(value) / 100);
  }
}
