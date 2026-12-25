import type { ConfigProviderProps, ThemeConfig } from 'antd';
import { theme as antdTheme } from 'antd';

/**
 * Visual rules for the whole site. antd components read the tokens; Tailwind reads
 * the CSS variables antd emits (--ant-color-*) through the @theme mapping in
 * index.css, so both share these values.
 *
 * - Structure comes from hairlines and whitespace, not shadows or colour blocks.
 * - Blue is only for primary actions, selection and "released"; the rest is neutral.
 * - Hierarchy comes from size and shades of gray, rarely from bold.
 */

// White text on #4483ed falls short of 4.5:1, so light mode uses a darker step of the same hue
const BRAND_ON_LIGHT = '#2f6fe0';
const BRAND_ON_DARK = '#4483ed';

const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei UI', 'Noto Sans SC', sans-serif";
const FONT_FAMILY_CODE =
  "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace";

const lightToken: ThemeConfig['token'] = {
  colorPrimary: BRAND_ON_LIGHT,
  colorInfo: BRAND_ON_LIGHT,
  colorLink: BRAND_ON_LIGHT,
  colorTextBase: '#0b0f19',
  colorBgLayout: '#f7f8fa',
  colorBorder: '#dce0e6',
  colorBorderSecondary: '#e9ebef',
};

const darkToken: ThemeConfig['token'] = {
  colorPrimary: BRAND_ON_DARK,
  colorInfo: BRAND_ON_DARK,
  colorLink: '#7aa7f5',
  colorTextBase: '#f3f5f9',
  colorBgBase: '#0c0d10',
  // darkAlgorithm lightens in HSL and turns a slightly blue base bluer at each step, so set every layer
  colorBgLayout: '#0c0d10',
  colorBgContainer: '#141519',
  colorBgElevated: '#1c1e23',
  colorBorder: '#33363d',
  colorBorderSecondary: '#25272d',
};

const selectedRowBg = (percent: number) =>
  `color-mix(in srgb, var(--ant-color-primary) ${percent}%, var(--ant-color-bg-container))`;

export const getThemeConfig = (isDark: boolean): ThemeConfig => ({
  // CSS variable mode: antd emits --ant-color-primary etc. for Tailwind to reuse.
  cssVar: {},
  algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    ...(isDark ? darkToken : lightToken),
    fontFamily: FONT_FAMILY,
    fontFamilyCode: FONT_FAMILY_CODE,
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,
    controlHeight: 34,
    controlHeightLG: 42,
    controlHeightSM: 26,
  },
  components: {
    Button: {
      defaultShadow: 'none',
      primaryShadow: 'none',
      dangerShadow: 'none',
    },
    Card: {
      headerFontSize: 15,
      headerFontSizeSM: 15,
      headerHeightSM: 48,
      headerPaddingSM: 16,
      bodyPaddingSM: 16,
      fontWeightStrong: 500,
    },
    Menu: {
      activeBarHeight: 0,
      horizontalItemBorderRadius: 8,
      horizontalItemHoverBg: 'var(--ant-color-fill-tertiary)',
      horizontalItemSelectedBg: 'var(--ant-color-fill-secondary)',
      horizontalItemSelectedColor: 'var(--ant-color-text)',
      horizontalItemHoverColor: 'var(--ant-color-text)',
      itemColor: 'var(--ant-color-text-secondary)',
    },
    Table: {
      // Must be opaque: sticky headers and fixed columns cover scrolling content
      headerBg: 'var(--ant-color-bg-container)',
      headerColor: 'var(--ant-color-text-tertiary)',
      headerSplitColor: 'transparent',
      fontWeightStrong: 500,
      rowHoverBg: 'var(--ant-color-fill-quaternary)',
      rowSelectedBg: selectedRowBg(8),
      rowSelectedHoverBg: selectedRowBg(12),
    },
  },
});

/** Component defaults shared by pages and static calls such as message and Modal.confirm. */
export const componentDefaults: Pick<ConfigProviderProps, 'button'> = {
  // No space inserted between the two characters of short Chinese button labels
  button: { autoInsertSpace: false },
};
