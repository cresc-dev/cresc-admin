import { Layout } from 'antd';
import { Outlet, useLocation } from 'react-router-dom';
import { useUserInfo } from '@/utils/hooks';
import { useIsMobile } from '@/utils/responsive';
import Footer from './footer';
import TopNavigation from './top-navigation';

const MainLayout = () => {
  const { user } = useUserInfo();
  const location = useLocation();
  const isMobile = useIsMobile();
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
    <Layout>
      <Layout>
        <Layout.Header
          style={{
            ...style.header,
            paddingInline: isMobile ? 12 : 24,
          }}
        >
          <TopNavigation
            isMobile={isMobile}
            showAuthenticatedChrome={showAuthenticatedChrome}
          />
        </Layout.Header>
        <Layout.Content id="main-body" style={style.body}>
          <div className="flex-1">
            <Outlet />
          </div>
          <Footer />
        </Layout.Content>
      </Layout>
    </Layout>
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
  body: {
    overflow: 'auto',
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    paddingBottom: 0,
  },
};
