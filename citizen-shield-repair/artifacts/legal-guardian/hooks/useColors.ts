import colors from "@/constants/colors";

type Palette = typeof colors.light;
type ColorSchemeMap = {
  light: Palette;
  dark?: Palette;
};

/**
 * Returns the design tokens for the current color scheme.
 *
 * The returned object contains all color tokens for the active palette
 * plus scheme-independent values like `radius`.
 *
 * Citizen Shield intentionally uses a dark, low-glare palette by default.
 * It keeps the in-stop experience calm and consistent across mobile browsers,
 * native preview builds, and device appearance settings.
 */
export function useColors() {
  const schemeColors = colors as ColorSchemeMap & { radius: number };
  const palette = schemeColors.dark ?? schemeColors.light;
  return { ...palette, radius: colors.radius };
}
