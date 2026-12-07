// HomePage.jsx — Landing page with clean, formal styling
import { Link } from 'react-router-dom';
import LazyFooter from '../components/LazyFooter';
import LazyImage from '../components/LazyImage';
import LazySection from '../components/LazySection';

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <h1>Give What You Can. <span>Change a Life.</span></h1>
            <p>Connecting donors with verified NGOs across Chandigarh Tricity & Punjab.</p>
            <div className="hero-actions">
              <Link to="/donate" className="btn btn-primary btn-lg">
                <svg viewBox="0 0 24 24" width="20" height="20"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                Donate Now
              </Link>
              <Link to="/volunteer" className="btn btn-secondary btn-lg">
                <svg viewBox="0 0 24 24" width="20" height="20"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Become a Volunteer
              </Link>
            </div>
            <div className="hero-trust">
              <div className="hero-trust-item">
                <svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <span>All Organisations Verified</span>
              </div>
              <div className="hero-trust-item">
                <svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>Chandigarh Tricity & Punjab</span>
              </div>
              <div className="hero-trust-item">
                <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>End-to-End Tracking</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>How It <span className="gradient-text">Works</span></h2>

          </div>
          <div className="steps-flow">
            <div className="step-item">
              <div className="step-number">1</div>
              <h3>Choose What to Donate</h3>
              <p>Select food, clothes, books, or medicines.</p>
            </div>
            <div className="step-item">
              <div className="step-number">2</div>
              <h3>Select a Verified Organisation</h3>
              <p>Pick a nearby verified NGO or shelter home.</p>
            </div>
            <div className="step-item">
              <div className="step-number">3</div>
              <h3>Track Your Impact</h3>
              <p>Track your donation from pickup to delivery.</p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can Donate */}
      <section className="section section-categories">
        <div className="container">
          <div className="section-header">
            <h2>What You Can <span className="gradient-text-accent">Donate</span></h2>

          </div>
          <div className="categories-grid">
            {[
              { icon: <svg viewBox="0 0 24 24"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>, label: 'Food', desc: 'Cooked meals, grains, pulses, packaged food' },
              { icon: <svg viewBox="0 0 24 24"><path d="M20.38 3.46L16 2 12 5.5 8 2l-4.38 1.46a2 2 0 0 0-1.34 1.88v15.34A2 2 0 0 0 4.26 22h15.48a2 2 0 0 0 1.98-1.32V5.34a2 2 0 0 0-1.34-1.88z"/></svg>, label: 'Clothes', desc: 'Garments, blankets, shoes, uniforms' },
              { icon: <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>, label: 'Books', desc: 'Textbooks, notebooks, stationery' },
              { icon: <svg viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>, label: 'Medicines', desc: 'OTC medicines, first-aid, medical supplies' },
              { icon: <svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>, label: 'Other Essentials', desc: 'Hygiene kits, bedding, utensils' },
            ].map(({ icon, label, desc }) => (
              <Link to="/donate" className="category-card" key={label}>
                <div className="category-icon">{icon}</div>
                <h3>{label}</h3>
                <p>{desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Impact Stats */}
      <section className="section impact-section">
        <div className="container">
          <div className="section-header">
            <h2>The Impact <span className="impact-heading-accent">So Far</span></h2>
            <p>Verified community contributions reaching families and shelters across Chandigarh Tricity &amp; Punjab.</p>
          </div>
          <div className="impact-stats">
            {[
              {
                val: '2,800+',
                label: 'Donations Delivered',
                sub: 'Food, clothes, books & aid',
                icon: (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                  </svg>
                )
              },
              {
                val: '12',
                label: 'Verified Organisations',
                sub: 'Audited NGOs & shelter homes',
                icon: (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                )
              },
              {
                val: '1,400+',
                label: 'Active Volunteers',
                sub: 'Serving weekly local drives',
                icon: (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                )
              },
              {
                val: 'Tricity & Punjab',
                isText: true,
                label: 'Region Covered',
                sub: 'Chandigarh, Mohali & Panchkula',
                icon: (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                )
              }
            ].map(({ val, isText, label, sub, icon }) => (
              <div className="stat-item" key={label}>
                <div className="stat-icon">{icon}</div>
                <div className={`stat-number${isText ? ' stat-number--text' : ''}`}>{val}</div>
                <div className="stat-label">{label}</div>
                <div className="stat-sub">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Photo Collage */}
      <LazySection minHeight={496} rootMargin="250px">
        <section className="homepage-collage-section">
          <div className="container">
            <div className="section-header">
              <h2>See Real <span className="gradient-text">Impact</span> in Action</h2>

            </div>
            <div className="homepage-collage-grid">
              {[
                { src: '/images/hero_food.jpg',      alt: 'Community Food Bank Drive',   title: 'Community Food Drives',       sub: 'Distributing fresh meals & groceries' },
                { src: '/images/hero_clothes.jpg',   alt: 'Winter Clothes Collection',   title: 'Warmth Collection',           sub: 'Winter coats & clothing drives' },
                { src: '/images/hero_books.jpg',     alt: 'Books and Education Donation',title: 'Educational Kits',            sub: 'Books & stationery for orphanages' },
                { src: '/images/hero_volunteer.jpg', alt: 'Elder Care Volunteering',     title: 'Elder Care Companionship',    sub: 'Volunteers serving senior homes' },
              ].map(({ src, alt, title, sub }) => (
                <div className="collage-card" key={title}>
                  <LazyImage src={src} alt={alt} />
                  <div className="collage-overlay">
                    <div className="collage-title">{title}</div>
                    <div className="collage-sub">{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </LazySection>

      {/* CTA */}
      <LazySection minHeight={260} rootMargin="250px">
        <section className="section cta-section text-center">
          <div className="container">
            <div className="section-header">
              <h2>Ready to Make a <span className="gradient-text">Difference</span>?</h2>

            </div>
            <div className="hero-actions">
              <Link to="/donate" className="btn btn-primary btn-lg">
                <svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
                Start Donating
              </Link>
              <Link to="/volunteer" className="btn btn-secondary btn-lg">
                <svg viewBox="0 0 24 24" width="20" height="20"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                Join as Volunteer
              </Link>
            </div>
          </div>
        </section>
      </LazySection>

      <LazyFooter />
    </>
  );
}
