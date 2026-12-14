import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={`${styles.footer} scallop-t`}>
      <div className={styles.container}>
        <div className={styles.social}>
          {/* TODO: Add actual social links */}
          <a href="#" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
            </svg>
          </a>
          <a href="#" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
            </svg>
          </a>
        </div>

        <div className={styles.warning} role="note">
          <p>
            For use only by persons 21 years of age and older. Keep out of reach of children and pets.
            If someone accidentally consumes cannabis, contact the Poison Center. Consume responsibly.
          </p>
          <p>There may be health risks associated with consumption of this product.</p>
        </div>

        <p className={styles.legal}>
          Peculiar Pastries products are manufactured and distributed by High Moon Food Group LLC.
          <br />
          New York State Adult-Use Cannabis Processor License OCM-PROC-24-000193
        </p>

        <p className={styles.legal}>
          Concerned about your cannabis use? Call the New York State HOPEline at 1-877-846-7369,
          text HOPENY to 467369, or visit{' '}
          <a href="https://oasas.ny.gov/hopeline" target="_blank" rel="noopener noreferrer" className={styles.inlineLink}>
            oasas.ny.gov/hopeline
          </a>.
        </p>

        <p className={styles.disclaimer}>
          This site is for educational purposes only. No cannabis products are sold on this website.
          Purchases must be made at a licensed NYS dispensary.
        </p>

        <p className={styles.copyright}>
          &copy; {new Date().getFullYear()} Peculiar Pastries. All rights reserved. | Site by <a href="https://orbatron.org" target="_blank" className={styles.siteLink}>orbatron</a>
        </p>
      </div>
    </footer>
  );
}
