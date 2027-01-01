/** Only a proper https link from the settings. */
const link = (value?: string) => (value?.startsWith("https://") ? value : null);

/** Where to support Curio and find its code, when that is set. */
export const supportLinks = () => ({ support: link(process.env.SUPPORT_URL), source: link(process.env.SOURCE_URL) });
