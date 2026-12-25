import '@ant-design/v5-patch-for-react-19';
import { StyleProvider } from '@ant-design/cssinjs';
import { ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import i18n from './i18n';
import { switchLanguage } from './i18n/catalogs';
// import { DndProvider } from "react-dnd";
// import { HTML5Backend } from "react-dnd-html5-backend";
import './index.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useLayoutEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from './router';
import { componentDefaults, getThemeConfig } from './theme';
import { queryClient } from './utils/queryClient';
import { retireLegacyPwaState } from './utils/service-worker-retirement';
import { ThemeModeProvider, useThemeMode } from './utils/theme-mode';

const antdLocales: Record<string, typeof enUS> = {
  en: enUS,
  'zh-CN': zhCN,
};

window.addEventListener('load', () => {
  void retireLegacyPwaState();
});

const root = document.getElementById('main');
if (root) {
  // The catalog downloads in parallel with the page code. If it still fails
  // after a retry, render anyway rather than leave a blank page
  void switchLanguage(i18n.language)
    .catch((error) => console.error('Failed to load translations', error))
    .then(() => createRoot(root).render(<App />));
}

function AntdProvider({
  children,
  locale,
  theme,
}: {
  children: ReactNode;
  locale: typeof enUS;
  theme: ReturnType<typeof getThemeConfig>;
}) {
  return (
    // layer: antd styles go into @layer antd (below Tailwind utilities in the
    // order declared in index.css); otherwise cssinjs' unlayered styles would
    // override utility classes like mb-4
    <StyleProvider layer>
      <ConfigProvider locale={locale} theme={theme} {...componentDefaults}>
        {children}
      </ConfigProvider>
    </StyleProvider>
  );
}

function ThemedApp() {
  const { i18n } = useTranslation();
  const { isDark } = useThemeMode();
  const antdLocale = antdLocales[i18n.language] ?? enUS;
  const theme = useMemo(() => getThemeConfig(isDark), [isDark]);

  // Static calls such as message and Modal.confirm render outside the app tree
  // and miss the provider below; without this they fall back to antd's default
  // theme (white dialogs in dark mode)
  useLayoutEffect(() => {
    ConfigProvider.config({
      holderRender: (children) => (
        <AntdProvider locale={antdLocale} theme={theme}>
          {children}
        </AntdProvider>
      ),
    });
  }, [antdLocale, theme]);

  return (
    <AntdProvider locale={antdLocale} theme={theme}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AntdProvider>
  );
}

function App() {
  return (
    <ThemeModeProvider>
      <ThemedApp />
    </ThemeModeProvider>
  );
}
