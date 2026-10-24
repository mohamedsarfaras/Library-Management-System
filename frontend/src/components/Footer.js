import { APP_NAME } from '../utils/constants';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer py-3 border-top" style={{ background: 'var(--color-surface)', marginTop: 'auto' }}>
      <div className="container-fluid px-4 d-flex flex-wrap justify-content-between align-items-center">
        <span className="text-muted-sm">
          &copy; {year} {APP_NAME}. All rights reserved.
        </span>
        <div className="d-flex gap-4 mt-2 mt-md-0">
          <a href="#privacy" className="text-muted-sm text-decoration-none hover-text-primary">Privacy Policy</a>
          <a href="#terms" className="text-muted-sm text-decoration-none hover-text-primary">Terms of Service</a>
          <a href="#support" className="text-muted-sm text-decoration-none hover-text-primary">Support</a>
        </div>
      </div>
    </footer>
  );
}