import { ConfigProvider, Layout } from 'antd';
import { Outlet, useLocation } from 'react-router-dom';
import { getThemeConfig } from '@/theme';
import { useUserInfo } from '@/utils/hooks';
import { useIsMobile } from '@/utils/responsive';
import Footer from './footer';
import TopNavigation from './top-navigation';

// The login page is drawn in fixed light colors, so it stays light in dark mode
const loginTheme = { ...getThemeConfig(false), inherit: false };

const MainLayout = () => {
  const { user } = useUserInfo();
  const location = useLocation();
  const isMobile = useIsMobile();
  const isLoginPage = location.pathname === '/login';
  const usesPublicChrome = [
    '/activate',
    '/change-email',
    '/inactivated',
    '/login',
    '/oauth-callback',
    '/register',
    '/reset-password',
    '/revert-email',
  ].some(
    (path) =>
      location.pathname === path || location.pathname.startsWith(`${path}/`),
  );
  const showAuthenticatedChrome = Boolean(user) && !usesPublicChrome;

  return (
    <ConfigProvider theme={isLoginPage ? loginTheme : undefined}>
      <Layout>
        <Layout className={isLoginPage ? 'login-layout' : undefined}>
          <Layout.Header
            className={isLoginPage ? 'login-layout-header' : undefined}
            style={{
              ...style.header,
              ...(isLoginPage ? style.loginHeader : null),
              paddingInline: isMobile ? 12 : 24,
            }}
          >
            <TopNavigation
              isMobile={isMobile}
              showAuthenticatedChrome={showAuthenticatedChrome}
            />
          </Layout.Header>
          <Layout.Content
            id="main-body"
            className={isLoginPage ? 'login-layout-body' : undefined}
            style={style.body}
          >
            <div className="flex-1">
              <Outlet />
            </div>
            <Footer />
          </Layout.Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
};

export default MainLayout;

const style: Style = {
  header: {
    background: 'var(--ant-color-bg-container)',
    minHeight: 56,
    height: 'auto',
    lineHeight: 'normal',
    display: 'flex',
    alignItems: 'center',
    borderBottom: '1px solid var(--ant-color-border-secondary)',
    boxShadow: 'none',
    zIndex: 10,
  },
  loginHeader: {
    background: 'transparent',
    boxShadow: 'none',
  },
  body: {
    overflow: 'auto',
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    paddingBottom: 0,
  },
};
